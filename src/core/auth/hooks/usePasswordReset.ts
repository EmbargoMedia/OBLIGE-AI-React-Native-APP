import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { requestPasswordReset, updateRecoveredPassword } from '@/core/auth/services/authService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function usePasswordReset(overlay = false) {
  const auth = useAuth(); const router = useRouter();
  const [email, setEmail] = useState(auth.user?.email ?? '');
  const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [cooldown, setCooldown] = useState(0); const [completed, setCompleted] = useState(false);
  const lock = useRef(false); const mounted = useRef(true); const currentId = useRef(auth.user?.id); currentId.current = auth.user?.id;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { setPassword(''); setConfirmation(''); setError(''); setNotice(''); setCompleted(false); }, [auth.user?.id, auth.recoveryRequired]);
  useEffect(() => { if (!cooldown) return; const timer = setTimeout(() => setCooldown(value => Math.max(0, value - 1)), 1000); return () => clearTimeout(timer); }, [cooldown]);
  const requestLink = useCallback(async () => {
    if (lock.current || cooldown > 0) return;
    setError(''); setNotice('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('인증 메일을 받을 이메일 주소를 입력해 주세요.'); return; }
    lock.current = true; setBusy(true);
    try { await requestPasswordReset(email); if (mounted.current) { setCooldown(60); setNotice('등록된 이메일인 경우 비밀번호 재설정 메일이 발송됩니다. 이 앱에서 요청한 새 링크를 같은 기기에서 열어 주세요.'); } }
    catch (reason) { if (mounted.current) setError(getErrorMessage(reason)); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, [email, cooldown]);
  const save = useCallback(async () => {
    if (lock.current) return;
    setError(''); setNotice('');
    if (!auth.recoveryRequired || !auth.user) { setError('새 재설정 메일의 인증 링크를 먼저 열어 주세요.'); return; }
    if (!password || password !== confirmation) { setError('새 비밀번호와 확인 값이 일치하는지 확인해 주세요.'); return; }
    const id = auth.user.id; lock.current = true; setBusy(true);
    try { await updateRecoveredPassword(password); if (mounted.current && currentId.current === id) { setPassword(''); setConfirmation(''); setCompleted(true); setNotice('비밀번호가 변경되었습니다. 다음 로그인부터 새 비밀번호를 사용하세요.'); } }
    catch (reason) { if (mounted.current && currentId.current === id) setError(getErrorMessage(reason)); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, [auth.recoveryRequired, auth.user, password, confirmation]);
  const close = useCallback(() => {
    if (lock.current) return;
    setPassword(''); setConfirmation(''); auth.finishPasswordRecovery();
    if (!overlay) { if (router.canGoBack()) router.back(); else router.replace('/(tabs)'); }
  }, [auth.finishPasswordRecovery, router, overlay]);
  return { recovery: auth.recoveryRequired, email, setEmail, password, setPassword, confirmation, setConfirmation, busy, error, notice, cooldown, completed, requestLink, save, close };
}
