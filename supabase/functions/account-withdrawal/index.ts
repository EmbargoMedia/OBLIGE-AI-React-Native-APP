// @ts-nocheck
// Server-only hard deletion. The service role key never reaches the app.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
import { revokeAppleToken, revokeGoogleToken, type RevocationSummary } from '../_shared/tokenRevocation.ts';
const url = Deno.env.get('SUPABASE_URL') ?? '';
const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const encoder = new TextEncoder();
const options = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
class RequestError extends Error { constructor(message: string, public status = 400, public code = 'request_failed') { super(message); } }
function encode(value: string): string { return btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function decode(value: string): string { const base = value.replace(/-/g, '+').replace(/_/g, '/'); return atob(base + '='.repeat((4 - base.length % 4) % 4)); }
async function hmacKey() { return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']); }
async function aesKey() {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(`${secret}:oauth-seal`));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}
async function sealToken(raw: string): Promise<string | null> {
  if (!raw) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(), encoder.encode(raw)));
  return `${encode(String.fromCharCode(...iv))}.${encode(String.fromCharCode(...cipher))}`;
}
async function unsealToken(sealed: unknown): Promise<string | null> {
  try {
    if (typeof sealed !== 'string') return null;
    const [ivPart, cipherPart] = sealed.split('.');
    if (!ivPart || !cipherPart) return null;
    const iv = Uint8Array.from(decode(ivPart), c => c.charCodeAt(0));
    const cipher = Uint8Array.from(decode(cipherPart), c => c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await aesKey(), cipher);
    return new TextDecoder().decode(plain);
  } catch { return null; }
}
async function issueProof(userId: string, sessionId: string, purpose: 'challenge' | 'delete', sealedOAuth?: { provider: string; token: string } | null) {
  const expiresAt = Math.floor(Date.now() / 1000) + (purpose === 'challenge' ? 600 : 300);
  const payload = encode(JSON.stringify({ userId, sessionId, purpose, expiresAt, nonce: crypto.randomUUID(), version: 1, ...(sealedOAuth ? { sealedOAuth } : {}) }));
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(), encoder.encode(payload)));
  return { token: `${payload}.${encode(String.fromCharCode(...bytes))}`, expiresAt };
}
async function checkProof(token: unknown, userId: string, sessionId: string, purpose: string): Promise<{ sealedOAuth?: { provider?: string; token?: string } }> {
  try {
    if (typeof token !== 'string' || token.length > 8192) throw new Error('invalid');
    const [payload, signature, extra] = token.split('.');
    if (!payload || !signature || extra) throw new Error('invalid');
    const valid = await crypto.subtle.verify('HMAC', await hmacKey(), Uint8Array.from(decode(signature), character => character.charCodeAt(0)), encoder.encode(payload));
    if (!valid) throw new Error('invalid');
    const proof = JSON.parse(decode(payload));
    if (proof.userId !== userId || proof.sessionId !== sessionId || proof.purpose !== purpose || proof.version !== 1 || proof.expiresAt <= Math.floor(Date.now() / 1000)) throw new Error('expired');
    return { sealedOAuth: proof.sealedOAuth };
  } catch { throw new RequestError('재인증 정보가 만료되었거나 일치하지 않습니다. 다시 인증해 주세요.', 403, 'reauth_required'); }
}
function sessionIdFromVerifiedJwt(jwt: string): string {
  // Called ONLY after Auth.getUser(jwt) succeeds; never use unverified claims.
  try { const claims = JSON.parse(decode(jwt.split('.')[1])); if (typeof claims.session_id === 'string') return claims.session_id; } catch { /* Reject malformed JWT. */ }
  throw new RequestError('인증 세션을 확인할 수 없습니다. 다시 로그인해 주세요.', 401, 'session_invalid');
}
async function assertAllowed(admin, userId: string) {
  const { error } = await admin.rpc('assert_account_withdrawal_allowed', { target_id: userId });
  if (error) {
    if (error.message.includes('withdrawal_requires_manual_review')) throw new RequestError('결제·지갑 이력, 활성 상담권 또는 전문가 등록이 있는 계정은 앱에서 탈퇴할 수 없습니다. 서비스 운영자에게 문의해 주세요.', 409, 'manual_review_required');
    console.error('withdrawal: eligibility check failed', error.code);
    throw new RequestError('탈퇴 가능 여부를 확인하지 못했습니다. 다시 시도해 주세요.', 500);
  }
}
async function removeUserStorage(admin, userId: string) {
  // Every current user upload uses a UUID root folder. Never delete whole buckets.
  const { data: buckets, error: bucketsError } = await admin.storage.listBuckets();
  if (bucketsError) throw bucketsError;
  for (const bucket of buckets ?? []) {
    const storage = admin.storage.from(bucket.id);
    const folders = [userId];
    let visited = 0;
    while (folders.length) {
      const folder = folders.pop();
      if (!(folder === userId || folder.startsWith(`${userId}/`)) || ++visited > 10000) throw new Error('storage_folder_limit');
      // Take a stable listing before removals so offsets never skip objects.
      const files: string[] = [];
      for (let offset = 0; ; offset += 100) {
        const { data, error } = await storage.list(folder, { limit: 100, offset, sortBy: { column: 'name', order: 'asc' } });
        if (error) throw error;
        for (const object of data ?? []) {
          const path = `${folder}/${object.name}`;
          if (object.id) files.push(path); else folders.push(path);
        }
        if ((data?.length ?? 0) < 100) break;
      }
      for (let index = 0; index < files.length; index += 100) {
        const { error } = await storage.remove(files.slice(index, index + 100));
        if (error) throw error;
      }
    }
  }
}
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: '허용되지 않은 요청입니다.' }, 405);
  try {
    if (!url || !anonKey || !secret) throw new RequestError('서버 연결 설정을 확인해 주세요.', 500);
    const jwt = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '') ?? '';
    if (!jwt) throw new RequestError('로그인 후 이용해 주세요.', 401);
    const verifier = createClient(url, anonKey, options);
    const { data: { user }, error: userError } = await verifier.auth.getUser(jwt);
    if (userError || !user) throw new RequestError('세션이 만료되었습니다. 다시 로그인해 주세요.', 401, 'session_invalid');
    const sessionId = sessionIdFromVerifiedJwt(jwt);
    if (!user.email || !user.email_confirmed_at) throw new RequestError('인증된 이메일이 있어야 탈퇴할 수 있습니다. 이메일 인증을 먼저 완료해 주세요.', 403);
    const body = await req.json();
    // Ignore client user IDs and email addresses. Identity always comes from JWT.
    const admin = createClient(url, secret, options);
    const providers = Array.from(new Set((user.identities ?? []).map(identity => identity.provider).filter(Boolean)));
    const passwordAvailable = providers.includes('email');
    const appleLinked = providers.includes('apple');
    const googleLinked = providers.includes('google');
    if (body.action === 'prepare') {
      await assertAllowed(admin, user.id);
      return json({ allowed: true, passwordAvailable, appleLinked, googleLinked, providers, email: user.email });
    }
    if (body.action === 'send_code') {
      await assertAllowed(admin, user.id);
      const rawRedirect = typeof body.emailRedirectTo === 'string' ? body.emailRedirectTo.trim() : '';
      const safeRedirect = /^https:\/\/[^\s]+$|^onspaceapp:\/\/auth$/i.test(rawRedirect) ? rawRedirect : undefined;
      const { error } = await verifier.auth.signInWithOtp({ email: user.email, options: { shouldCreateUser: false, ...(safeRedirect ? { emailRedirectTo: safeRedirect } : {}) } });
      if (error) throw new RequestError(`이메일 인증 요청: ${error.message}`, error.status === 429 ? 429 : 400);
      const proof = await issueProof(user.id, sessionId, 'challenge');
      return json({ challenge: proof.token, expiresAt: proof.expiresAt });
    }
    if (body.action === 'reauthenticate') {
      await assertAllowed(admin, user.id);
      const isolated = createClient(url, anonKey, options);
      let sealedOAuth: { provider: string; token: string } | null = null;
      let result;
      if (body.method === 'password') {
        if (!passwordAvailable || typeof body.password !== 'string' || !body.password || body.password.length > 1024) throw new RequestError('현재 계정의 비밀번호를 입력해 주세요.');
        result = await isolated.auth.signInWithPassword({ email: user.email, password: body.password });
      } else if (body.method === 'email_code') {
        await checkProof(body.challenge, user.id, sessionId, 'challenge');
        if (typeof body.code !== 'string' || !/^\d{6,10}$/.test(body.code)) throw new RequestError('이메일에 표시된 숫자 인증코드를 입력해 주세요.');
        result = await isolated.auth.verifyOtp({ email: user.email, token: body.code, type: 'email' });
      } else if (body.method === 'apple') {
        if (!appleLinked || typeof body.identityToken !== 'string' || !body.identityToken || body.identityToken.length > 8192 || typeof body.nonce !== 'string' || !body.nonce || body.nonce.length > 512) {
          throw new RequestError('Apple 본인 확인 정보를 확인할 수 없습니다.', 400);
        }
        result = await isolated.auth.signInWithIdToken({ provider: 'apple', token: body.identityToken, nonce: body.nonce });
      } else if (body.method === 'oauth_pkce') {
        const oauthProvider = body.provider === 'google' || body.provider === 'apple' ? body.provider : null;
        if (!oauthProvider || !providers.includes(oauthProvider)) {
          throw new RequestError('현재 계정에 연결된 Google 또는 Apple 인증 방법을 확인해 주세요.', 400);
        }
        if (typeof body.authCode !== 'string' || !body.authCode || body.authCode.length > 512 || typeof body.codeVerifier !== 'string' || body.codeVerifier.length < 20 || body.codeVerifier.length > 512) {
          throw new RequestError('소셜 계정 재인증 정보가 유효하지 않습니다. 다시 시도해 주세요.', 400);
        }
        const pkceRes = await fetch(`${url}/auth/v1/token?grant_type=pkce`, {
          method: 'POST',
          headers: { apikey: anonKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ auth_code: body.authCode, code_verifier: body.codeVerifier }),
        });
        const pkceData = await pkceRes.json().catch(() => null);
        if (pkceData?.access_token) {
          await fetch(`${url}/auth/v1/logout?scope=local`, {
            method: 'POST',
            headers: { apikey: anonKey, Authorization: `Bearer ${pkceData.access_token}` },
          }).catch(() => {});
        }
        if (!pkceRes.ok || pkceData?.user?.id !== user.id || !pkceData?.access_token) {
          throw new RequestError('현재 로그인된 계정과 일치하는 Google 또는 Apple 계정으로 다시 인증해 주세요.', 403, 'reauth_failed');
        }
        const rawProviderToken =
          (typeof pkceData.provider_refresh_token === 'string' && pkceData.provider_refresh_token) ||
          (typeof pkceData.provider_token === 'string' && pkceData.provider_token) ||
          '';
        if (rawProviderToken) {
          const encrypted = await sealToken(rawProviderToken);
          if (encrypted) sealedOAuth = { provider: oauthProvider, token: encrypted };
        }
        const proof = await issueProof(user.id, sessionId, 'delete', sealedOAuth);
        return json({ proof: proof.token, expiresAt: proof.expiresAt });
      } else throw new RequestError('인증 방법을 선택해 주세요.');
      if (result.error || result.data.user?.id !== user.id || !result.data.session) {
        // Also revoke a temporary session if an email changed during authentication.
        if (result.data.session) await isolated.auth.signOut({ scope: 'local' });
        throw new RequestError('재인증에 실패했습니다. 선택한 소셜 계정 또는 인증 정보를 확인해 주세요.', 403, 'reauth_failed');
      }
      // Do not replace the original app session; revoke the temporary session.
      const { error: revokeError } = await isolated.auth.signOut({ scope: 'local' });
      if (revokeError) throw new RequestError('재인증 세션 정리를 완료하지 못했습니다. 다시 시도해 주세요.', 500);
      const proof = await issueProof(user.id, sessionId, 'delete');
      return json({ proof: proof.token, expiresAt: proof.expiresAt });
    }
    if (body.action !== 'delete' || body.confirmation !== '회원 탈퇴') throw new RequestError('최종 탈퇴 확인이 필요합니다.');
    const verifiedProof = await checkProof(body.proof, user.id, sessionId, 'delete');
    const proofTokenPlain = verifiedProof.sealedOAuth?.token ? await unsealToken(verifiedProof.sealedOAuth.token) : null;
    console.log('withdrawal: beginning server deletion');
    const { error: lockError } = await admin.rpc('begin_account_withdrawal', { target_id: user.id });
    if (lockError) {
      if (lockError.message.includes('withdrawal_requires_manual_review')) throw new RequestError('결제·상담권·전문가 이력이 확인되어 탈퇴가 중단되었습니다. 서비스 운영자에게 문의해 주세요.', 409, 'manual_review_required');
      throw new RequestError('탈퇴 요청을 시작하지 못했습니다. 다시 시도해 주세요.', 500);
    }
    try {
      await removeUserStorage(admin, user.id);
      // Hard deletion cascades to profile, content, health records and Auth sessions.
      // The approved trigger retains only the email for one year and guards finance.
      const { error: deletionError } = await admin.auth.admin.deleteUser(user.id, false);
      if (deletionError) throw deletionError;
    } catch (failure) {
      // Keep the withdrawal lock: do not reopen writes after a partial storage cleanup.
      console.error('withdrawal: cleanup or Auth deletion failed', failure?.code ?? failure?.name ?? 'unknown');
      throw new RequestError('서버 삭제가 완료되지 않았습니다. 계정 데이터 변경은 보호를 위해 일시 중지됩니다. 다시 재인증 후 탈퇴를 재시도하거나 서비스 운영자에게 문의해 주세요.', 500, 'deletion_incomplete');
    }
    const revPayload = body.revocation && typeof body.revocation === 'object' ? (body.revocation as Record<string, unknown>) : {};
    const revocation: RevocationSummary = {};
    const revocationTasks: Promise<void>[] = [];
    const appleTokenToUse =
      (typeof revPayload.appleToken === 'string' && revPayload.appleToken) ||
      (verifiedProof.sealedOAuth?.provider === 'apple' && proofTokenPlain ? proofTokenPlain : undefined);
    const googleTokenToUse =
      (typeof revPayload.googleToken === 'string' && revPayload.googleToken) ||
      (verifiedProof.sealedOAuth?.provider === 'google' && proofTokenPlain ? proofTokenPlain : undefined);
    if (appleLinked) {
      revocationTasks.push(
        revokeAppleToken({
          authorizationCode: typeof revPayload.appleAuthorizationCode === 'string' ? revPayload.appleAuthorizationCode : undefined,
          appleToken: appleTokenToUse,
          appleFlow: revPayload.appleFlow === 'ios_native' || revPayload.appleFlow === 'oauth_web'
            ? revPayload.appleFlow
            : verifiedProof.sealedOAuth?.provider === 'apple'
              ? 'oauth_web'
              : undefined,
        }).then(status => { revocation.apple = status; }),
      );
    }
    if (googleLinked) {
      revocationTasks.push(
        revokeGoogleToken(googleTokenToUse)
          .then(status => { revocation.google = status; }),
      );
    }
    if (revocationTasks.length > 0) await Promise.all(revocationTasks);
    console.log('withdrawal: Auth hard deletion completed', revocation);
    return json({ deleted: true, userId: user.id, retained: 'email_one_year', revocation });
  } catch (failure) {
    if (failure instanceof RequestError) return json({ error: failure.message, code: failure.code }, failure.status);
    console.error('withdrawal: unexpected request error', failure?.name ?? 'unknown');
    return json({ error: '탈퇴 요청을 처리하지 못했습니다. 연결 상태를 확인하고 다시 시도해 주세요.', code: 'request_failed' }, 500);
  }
});
