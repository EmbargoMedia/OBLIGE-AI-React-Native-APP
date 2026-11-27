import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getEmailVerificationState } from '@/core/security/services/accountSecurityService';
import { resendSignupVerification } from '@/core/auth/services/authService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useAccountManagement() {
  const auth = useAuth(); const router = useRouter();
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [cooldown, setCooldown] = useState(0); const lock = useRef(false); const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { if (!cooldown) return; const timer = setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000); return () => clearTimeout(timer); }, [cooldown]);
  const resend = useCallback(async () => {
    if (lock.current || cooldown > 0 || !auth.user?.email) return;
    lock.current = true; setBusy(true); setError(''); setNotice('');
    try { await resendSignupVerification(auth.user.email); if (mounted.current) { setCooldown(60); setNotice('인증 메일을 요청했습니다. 이메일 확인 후 다시 로그인해 주세요.'); } }
    catch (reason) { if (mounted.current) setError(getErrorMessage(reason)); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, [auth.user?.email, cooldown]);
  const openWithdrawal = useCallback(() => router.push('/account-withdrawal'), [router]);
  const openPasswordReset = useCallback(() => router.push('/password-reset'), [router]);
  const openLogin = useCallback(() => router.push({ pathname: '/membership', params: { mode: 'login' } }), [router]);
  return { ...auth, verification: getEmailVerificationState(auth.user), providers: auth.user?.identities?.map(item => item.provider).join(' · ') || '이메일', busy, error, notice, cooldown, resend, openWithdrawal, openPasswordReset, openLogin };
}
