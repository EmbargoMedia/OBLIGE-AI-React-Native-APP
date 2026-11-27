import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import {
  prepareWithdrawal,
  sendWithdrawalCode,
  reauthenticateWithdrawal,
  deleteAccountOnServer,
  getWithdrawalRevocationWarnings,
  AccountSecurityError,
  type WithdrawalEligibility,
  type WithdrawalProof,
  type DeleteAccountRevocationPayload,
} from '@/core/security/services/accountSecurityService';
import { getProviderTokens } from '@/core/auth/services/oauthTokenStorage';
import {
  clearWebReauthState,
  launchOAuthReauthChallenge,
  OAUTH_REDIRECT_URL,
  prepareOAuthReauthChallenge,
  readWebReauthState,
  requestAppleCredentialForWithdrawal,
  type OAuthReauthChallenge,
} from '@/core/auth/services/socialOAuthService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
type WithdrawalStage = 'notice' | 'reauth' | 'confirm' | 'deleting' | 'done';
type WithdrawalMethod = 'password' | 'google' | 'apple' | 'email_code';
export function useAccountWithdrawal() {
  const auth = useAuth(); const router = useRouter();
  const params = useLocalSearchParams<{ reauth_code?: string; reauth_provider?: string }>();
  const [stage, setStage] = useState<WithdrawalStage>('notice');
  const [eligibility, setEligibility] = useState<WithdrawalEligibility | null>(null);
  const [appleNativeAvailable, setAppleNativeAvailable] = useState(false);
  const [method, setMethod] = useState<WithdrawalMethod>('google');
  const [password, setPassword] = useState(''); const [code, setCode] = useState(''); const [challenge, setChallenge] = useState('');
  const [proof, setProof] = useState<WithdrawalProof | null>(null);
  const [confirmation, setConfirmation] = useState(''); const [understood, setUnderstood] = useState(false); const [deleteLocal, setDeleteLocal] = useState(false);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const [revocationNotices, setRevocationNotices] = useState<string[]>([]);
  const [cooldown, setCooldown] = useState(0); const [now, setNow] = useState(Date.now());
  const lock = useRef(false); const mounted = useRef(true); const revision = useRef(0); const stageRef = useRef(stage); stageRef.current = stage;
  const currentId = useRef(auth.user?.id); currentId.current = auth.user?.id;
  const deletedId = useRef<string | null>(null);
  const appleAuthCodeRef = useRef<{ code: string; capturedAt: number } | null>(null);
  const oauthChallengeRef = useRef<OAuthReauthChallenge | null>(null);
  const processedRedirectCodeRef = useRef<string | null>(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; ++revision.current; }; }, []);
  useEffect(() => {
    if (stageRef.current === 'deleting' || stageRef.current === 'done') return;
    ++revision.current; appleAuthCodeRef.current = null; oauthChallengeRef.current = null; setStage('notice'); setEligibility(null); setAppleNativeAvailable(false); setPassword(''); setCode(''); setChallenge(''); setProof(null); setConfirmation(''); setError(''); setNotice(''); setRevocationNotices([]); setBusy(false); lock.current = false;
  }, [auth.user?.id]);
  useEffect(() => {
    if (stage !== 'reauth') return;
    const targetProvider =
      method === 'google'
        ? 'google'
        : method === 'apple' && !(Platform.OS === 'ios' && appleNativeAvailable)
          ? 'apple'
          : null;
    if (!targetProvider) {
      oauthChallengeRef.current = null;
      return;
    }
    let active = true;
    void prepareOAuthReauthChallenge(targetProvider).then(prepared => {
      if (active) oauthChallengeRef.current = prepared;
    });
    return () => { active = false; };
  }, [stage, method, appleNativeAvailable]);
  useEffect(() => {
    if (!cooldown && stage !== 'confirm') return;
    const timer = setInterval(() => { setNow(Date.now()); setCooldown(value => Math.max(0, value - 1)); }, 1000);
    return () => clearInterval(timer);
  }, [cooldown > 0, stage]);
  const execute = useCallback(async (operation: (isCurrent: () => boolean, id: string) => Promise<void>) => {
    const id = currentId.current;
    if (lock.current || !id) return;
    lock.current = true; const version = ++revision.current; setBusy(true); setError(''); setNotice('');
    const isCurrent = () => mounted.current && version === revision.current && currentId.current === id;
    try { await operation(isCurrent, id); }
    catch (reason) {
      if (mounted.current && version === revision.current) {
        setError(getErrorMessage(reason));
        if (reason instanceof AccountSecurityError && reason.code === 'reauth_required') { setProof(null); setPassword(''); setCode(''); setStage('reauth'); }
        else if (stageRef.current === 'deleting') setStage('confirm');
      }
    } finally { if (version === revision.current) { lock.current = false; if (mounted.current) setBusy(false); } }
  }, []);
  const begin = useCallback(() => execute(async isCurrent => {
    const [result, nativeApple] = await Promise.all([
      prepareWithdrawal(),
      Platform.OS === 'ios' ? AppleAuthentication.isAvailableAsync().catch(() => false) : Promise.resolve(false),
    ]);
    if (isCurrent()) {
      setEligibility(result);
      setAppleNativeAvailable(nativeApple);
      appleAuthCodeRef.current = null;
      const activeProvider = typeof auth.user?.app_metadata?.provider === 'string'
        ? auth.user.app_metadata.provider
        : undefined;
      const defaultMethod: WithdrawalMethod =
        activeProvider === 'google' && result.googleLinked
          ? 'google'
          : activeProvider === 'apple' && result.appleLinked
            ? 'apple'
            : result.googleLinked
              ? 'google'
              : result.appleLinked
                ? 'apple'
                : result.passwordAvailable
                  ? 'password'
                  : 'email_code';
      setMethod(defaultMethod);
      setStage('reauth');
    }
  }), [execute, auth.user?.app_metadata?.provider]);
  const sendCode = useCallback(() => execute(async isCurrent => {
    if (cooldown > 0) return;
    const redirectTo = Platform.OS === 'web' && typeof window !== 'undefined' ? `${window.location.origin}/auth` : OAUTH_REDIRECT_URL;
    const result = await sendWithdrawalCode(redirectTo);
    if (isCurrent()) { setChallenge(result.challenge); setCode(''); setCooldown(60); setNotice('인증 메일을 보냈습니다. 메일의 숫자 코드를 입력해 주세요. 코드는 10분 이내에 확인해 주세요.'); }
  }), [execute, cooldown]);
  const changeMethod = useCallback((next: WithdrawalMethod) => {
    if (lock.current) return;
    setMethod(next); setPassword(''); setCode(''); setProof(null); setError(''); setNotice('');
  }, []);
  const verify = useCallback(() => execute(async isCurrent => {
    let result: WithdrawalProof;
    if (method === 'apple' && Platform.OS === 'ios' && appleNativeAvailable) {
      const credential = await requestAppleCredentialForWithdrawal();
      if (!credential.ok) throw new AccountSecurityError(credential.message, credential.code);
      result = await reauthenticateWithdrawal({
        method: 'apple',
        identityToken: credential.identityToken,
        nonce: credential.nonce,
      });
      if (isCurrent() && credential.authorizationCode) {
        appleAuthCodeRef.current = { code: credential.authorizationCode, capturedAt: Date.now() };
      }
    } else if (method === 'google' || method === 'apple') {
      const oauthProvider = method;
      const prepared =
        oauthChallengeRef.current?.provider === oauthProvider
          ? oauthChallengeRef.current
          : await prepareOAuthReauthChallenge(oauthProvider);
      oauthChallengeRef.current = null;
      if (!prepared) {
        throw new AccountSecurityError('소셜 계정 본인 확인 연결을 시작하지 못했습니다. 다시 시도해 주세요.', 'reauth_failed');
      }
      const oauthResult = await launchOAuthReauthChallenge(prepared);
      // Pre-prepare the next PKCE challenge in background so retry taps open synchronously without popup blockers.
      void prepareOAuthReauthChallenge(oauthProvider).then(next => {
        if (mounted.current && stageRef.current === 'reauth') oauthChallengeRef.current = next;
      });
      if (!oauthResult.ok) {
        if (oauthResult.code === 'redirecting') return;
        throw new AccountSecurityError(oauthResult.message, oauthResult.code);
      }
      result = await reauthenticateWithdrawal({
        method: 'oauth_pkce',
        provider: oauthResult.provider,
        authCode: oauthResult.authCode,
        codeVerifier: oauthResult.codeVerifier,
      });
    } else {
      result = await reauthenticateWithdrawal({
        method,
        ...(method === 'password' ? { password } : { code: code.trim(), challenge }),
      });
    }
    if (isCurrent()) { setProof(result); setPassword(''); setCode(''); setNow(Date.now()); setStage('confirm'); setConfirmation(''); }
  }), [execute, method, appleNativeAvailable, password, code, challenge]);
  useEffect(() => {
    const authCode = typeof params.reauth_code === 'string' ? params.reauth_code : '';
    if (!authCode || processedRedirectCodeRef.current === authCode || !auth.user?.id) return;
    const savedWebReauth = readWebReauthState();
    clearWebReauthState();
    if (!savedWebReauth) return;
    processedRedirectCodeRef.current = authCode;
    void execute(async isCurrent => {
      const elig = await prepareWithdrawal();
      if (isCurrent()) {
        setEligibility(elig);
        setMethod(savedWebReauth.provider);
        setStage('reauth');
      }
      const verifiedProof = await reauthenticateWithdrawal({
        method: 'oauth_pkce',
        provider: savedWebReauth.provider,
        authCode,
        codeVerifier: savedWebReauth.codeVerifier,
      });
      if (isCurrent()) {
        setProof(verifiedProof);
        setNow(Date.now());
        setStage('confirm');
        setConfirmation('');
        router.replace('/account-withdrawal');
      }
    });
  }, [params.reauth_code, auth.user?.id, execute, router]);
  const submit = useCallback(() => execute(async (_isCurrent, id) => {
    if (!proof || !understood || confirmation !== '회원 탈퇴' || proof.expiresAt * 1000 <= Date.now()) {
      throw new AccountSecurityError('삭제 안내와 최종 확인 문구를 확인하고 다시 재인증해 주세요.', 'reauth_required');
    }
    const storedTokens = await getProviderTokens(id).catch(() => null);
    let appleAuthorizationCode =
      appleAuthCodeRef.current && Date.now() - appleAuthCodeRef.current.capturedAt < 240_000
        ? appleAuthCodeRef.current.code
        : undefined;
    if (!appleAuthorizationCode && !storedTokens?.appleToken && eligibility?.appleLinked && Platform.OS === 'ios' && appleNativeAvailable) {
      const freshApple = await requestAppleCredentialForWithdrawal();
      if (!freshApple.ok) {
        if (freshApple.code === 'cancelled') {
          throw new AccountSecurityError('Apple 연결 해제를 위해 Apple 인증을 완료해 주세요.', 'apple_revocation_cancelled');
        }
        if (freshApple.code === 'failed') {
          throw new AccountSecurityError(freshApple.message, 'apple_revocation_failed');
        }
      } else if (freshApple.authorizationCode) {
        appleAuthorizationCode = freshApple.authorizationCode;
      }
    }
    setStage('deleting'); stageRef.current = 'deleting';
    const revocationPayload: DeleteAccountRevocationPayload = {
      ...(appleAuthorizationCode ? { appleAuthorizationCode, appleFlow: 'ios_native' as const } : {}),
      ...(!appleAuthorizationCode && storedTokens?.appleToken ? { appleToken: storedTokens.appleToken, appleFlow: storedTokens.appleFlow } : {}),
      ...(storedTokens?.googleToken ? { googleToken: storedTokens.googleToken } : {}),
    };
    const serverResult = await deleteAccountOnServer(proof.proof, confirmation, id, revocationPayload);
    appleAuthCodeRef.current = null;
    deletedId.current = id;
    const revNotices = getWithdrawalRevocationWarnings(serverResult.revocation, {
      appleLinked: eligibility?.appleLinked,
      googleLinked: eligibility?.googleLinked,
    });
    // Server deletion and local cleanup are separate outcomes. Never repeat a successful delete.
    let localWarnings: string[];
    try { localWarnings = await auth.completeWithdrawal(id, deleteLocal); }
    catch { localWarnings = ['서버 계정은 삭제되었지만 기기 정리가 완료되지 않았습니다. 기기 정리를 다시 시도해 주세요.']; }
    if (mounted.current) { setWarnings(localWarnings); setRevocationNotices(revNotices); setProof(null); setChallenge(''); setConfirmation(''); setStage('done'); stageRef.current = 'done'; }
  }), [execute, proof, understood, confirmation, eligibility?.appleLinked, eligibility?.googleLinked, appleNativeAvailable, auth.completeWithdrawal, deleteLocal]);
  const restart = useCallback(() => { if (!lock.current) { appleAuthCodeRef.current = null; setProof(null); setPassword(''); setCode(''); setError(''); setStage('reauth'); } }, []);
  const retryCleanup = useCallback(async () => {
    if (lock.current || !deletedId.current) return;
    lock.current = true; setBusy(true);
    try { const result = await auth.completeWithdrawal(deletedId.current, deleteLocal); if (mounted.current) setWarnings(result); }
    catch (reason) { if (mounted.current) setWarnings([getErrorMessage(reason)]); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, [auth.completeWithdrawal, deleteLocal]);
  const continueAsGuest = useCallback(() => { if (!lock.current) router.replace('/(tabs)'); }, [router]);
  const openLogin = useCallback(() => router.push({ pathname: '/membership', params: { mode: 'login' } }), [router]);
  return { stage, connected: Boolean(auth.user), loading: auth.loading, eligibility, appleNativeAvailable, method, changeMethod, password, setPassword, code, setCode, challenge, confirmation, setConfirmation, understood, setUnderstood, deleteLocal, setDeleteLocal, busy, error, notice, warnings, revocationNotices, cooldown, expiresIn: proof ? Math.max(0, Math.ceil((proof.expiresAt * 1000 - now) / 1000)) : 0, begin, sendCode, verify, submit, restart, retryCleanup, continueAsGuest, openLogin };
}
