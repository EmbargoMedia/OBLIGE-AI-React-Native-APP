// @ts-nocheck
// Server-side OAuth token revocation helpers (Deno Edge Runtime Web Crypto).
// Never log raw provider tokens, client secrets, or private keys.

const APPLE_AUTH_ENDPOINT = 'https://appleid.apple.com';
const APPLE_TOKEN_URL = `${APPLE_AUTH_ENDPOINT}/auth/token`;
const APPLE_REVOKE_URL = `${APPLE_AUTH_ENDPOINT}/auth/revoke`;
const GOOGLE_REVOKE_URL = 'https://oauth2.googleapis.com/revoke';

export type ProviderRevocationStatus =
  | 'revoked'
  | 'already_revoked'
  | 'no_token'
  | 'not_configured'
  | 'failed';

export interface RevocationSummary {
  apple?: ProviderRevocationStatus;
  google?: ProviderRevocationStatus;
}

const textEncoder = new TextEncoder();

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? textEncoder.encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToDerBytes(pem: string): Uint8Array {
  const normalized = pem
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function signAppleClientSecret(params: {
  teamId: string;
  keyId: string;
  privateKeyPem: string;
  clientId: string;
  nowSeconds?: number;
}): Promise<string> {
  const now = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'ES256', kid: params.keyId, typ: 'JWT' }));
  const payload = base64UrlEncode(
    JSON.stringify({
      iss: params.teamId,
      iat: now,
      exp: now + 300,
      aud: APPLE_AUTH_ENDPOINT,
      sub: params.clientId,
    }),
  );
  const signingInput = `${header}.${payload}`;
  const key = await crypto.subtle.importKey(
    'pkcs8',
    pemToDerBytes(params.privateKeyPem),
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  // Deno Web Crypto returns IEEE P1363 raw (r || s), which matches ES256 JWS directly.
  const signature = new Uint8Array(
    await crypto.subtle.sign(
      { name: 'ECDSA', hash: 'SHA-256' },
      key,
      textEncoder.encode(signingInput),
    ),
  );
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

export async function revokeAppleToken(input: {
  authorizationCode?: string;
  appleToken?: string;
  appleFlow?: 'oauth_web' | 'ios_native';
  appleBundleId?: string;
  appleServicesId?: string;
}): Promise<ProviderRevocationStatus> {
  const code = typeof input.authorizationCode === 'string' ? input.authorizationCode.trim() : '';
  const cachedToken = typeof input.appleToken === 'string' ? input.appleToken.trim() : '';

  if (!code && !cachedToken) {
    return 'no_token';
  }

  const teamId = (Deno.env.get('APPLE_TEAM_ID') ?? '').trim();
  const keyId = (Deno.env.get('APPLE_KEY_ID') ?? '').trim();
  const privateKey = (Deno.env.get('APPLE_PRIVATE_KEY') ?? '').trim();
  const prebuiltSecret = (Deno.env.get('APPLE_CLIENT_SECRET') ?? '').trim();

  const bundleId = (
    input.appleBundleId ||
    Deno.env.get('APPLE_BUNDLE_ID') ||
    'app.embargomedia.obligeai'
  ).trim();
  const servicesId = (
    input.appleServicesId ||
    Deno.env.get('APPLE_SERVICES_ID') ||
    'app.embargomedia.obligeai.service'
  ).trim();

  const clientId = code || input.appleFlow === 'ios_native' ? bundleId : servicesId;

  let clientSecret = '';
  if (teamId && keyId && privateKey) {
    try {
      clientSecret = await signAppleClientSecret({
        teamId,
        keyId,
        privateKeyPem: privateKey,
        clientId,
      });
    } catch {
      console.error('withdrawal: failed to sign Apple client secret');
      return 'failed';
    }
  } else if (prebuiltSecret) {
    clientSecret = prebuiltSecret;
  } else {
    return 'not_configured';
  }

  let tokenToRevoke = cachedToken;
  let tokenTypeHint: 'refresh_token' | 'access_token' = 'refresh_token';

  if (code) {
    try {
      const tokenRes = await fetch(APPLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          grant_type: 'authorization_code',
        }),
      });
      if (!tokenRes.ok) {
        console.error('withdrawal: Apple token exchange returned HTTP', tokenRes.status);
        return 'failed';
      }
      const tokenPayload = await tokenRes.json();
      if (typeof tokenPayload?.refresh_token === 'string' && tokenPayload.refresh_token) {
        tokenToRevoke = tokenPayload.refresh_token;
        tokenTypeHint = 'refresh_token';
      } else if (typeof tokenPayload?.access_token === 'string' && tokenPayload.access_token) {
        tokenToRevoke = tokenPayload.access_token;
        tokenTypeHint = 'access_token';
      } else {
        return 'failed';
      }
    } catch {
      console.error('withdrawal: Apple token exchange network failure');
      return 'failed';
    }
  }

  try {
    const revokeRes = await fetch(APPLE_REVOKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        token: tokenToRevoke,
        token_type_hint: tokenTypeHint,
      }),
    });
    if (revokeRes.ok) {
      return 'revoked';
    }
    console.error('withdrawal: Apple revoke endpoint returned HTTP', revokeRes.status);
    return 'failed';
  } catch {
    console.error('withdrawal: Apple revoke request failed');
    return 'failed';
  }
}

export async function revokeGoogleToken(rawToken?: string): Promise<ProviderRevocationStatus> {
  const token = typeof rawToken === 'string' ? rawToken.trim() : '';
  if (!token || token.length > 4096) {
    return 'no_token';
  }

  try {
    const response = await fetch(GOOGLE_REVOKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token }),
    });
    if (response.ok) {
      return 'revoked';
    }
    if (response.status === 400) {
      try {
        const body = await response.json();
        if (body?.error === 'invalid_token') {
          return 'already_revoked';
        }
      } catch {
        // Fall through to failed status
      }
    }
    console.error('withdrawal: Google revoke endpoint returned HTTP', response.status);
    return 'failed';
  } catch {
    console.error('withdrawal: Google revoke request failed');
    return 'failed';
  }
}
