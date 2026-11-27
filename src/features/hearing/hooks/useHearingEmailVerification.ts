import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { sendHearingEmailCode, verifyHearingEmailCode } from '@/features/hearing/services/hearingVerificationService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useHearingEmailVerification(email: string) {
  const { user } = useAuth();
  const [code, setCode] = useState(''); const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false); const [cooldown, setCooldown] = useState(0); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [verifiedEmail, setVerifiedEmail] = useState('');
  const revision = useRef(0); const busyRef = useRef(false);
  const matchesAccount = Boolean(user?.email && email.trim().toLowerCase() === user.email.toLowerCase());
  const verified = matchesAccount && (Boolean(user?.email_confirmed_at) || verifiedEmail === email.trim().toLowerCase());
  useEffect(() => { ++revision.current; busyRef.current = false; setBusy(false); setCode(''); setSent(false); setError(''); setNotice(''); setVerifiedEmail(''); setCooldown(0); return () => { ++revision.current; }; }, [email, user?.id]);
  useEffect(() => { if (cooldown <= 0) return; const timer = setTimeout(() => setCooldown(previous => Math.max(0, previous - 1)), 1000); return () => clearTimeout(timer); }, [cooldown]);
  const send = useCallback(async () => {
    if (busyRef.current || cooldown > 0) return;
    if (!user || !matchesAccount) { setError('현재 로그인 계정의 이메일만 인증할 수 있습니다. 보호자 응답은 보호자 계정 이메일을 입력해 주세요.'); return; }
    busyRef.current = true; setBusy(true); setError(''); setNotice(''); const operation = revision.current;
    try { await sendHearingEmailCode(email, user.id); if (operation === revision.current) { setSent(true); setCooldown(60); setNotice('인증 메일을 발송했습니다. 메일의 숫자 인증번호를 입력해 주세요. 번호가 없으면 Supabase 이메일 템플릿에 인증번호 표시 설정이 필요합니다.'); } }
    catch (reason) { if (operation === revision.current) setError(getErrorMessage(reason)); }
    finally { if (operation === revision.current) { busyRef.current = false; setBusy(false); } }
  }, [user, matchesAccount, cooldown, email]);
  const verify = useCallback(async () => {
    if (busyRef.current || !user || !matchesAccount || !sent) return;
    busyRef.current = true; setBusy(true); setError(''); const operation = revision.current;
    try { await verifyHearingEmailCode(email, code, user.id); if (operation === revision.current) { setVerifiedEmail(email.trim().toLowerCase()); setNotice('이메일 인증을 완료했습니다. 참고용 PDF를 저장할 수 있습니다.'); setCode(''); } }
    catch (reason) { if (operation === revision.current) setError(getErrorMessage(reason)); }
    finally { if (operation === revision.current) { busyRef.current = false; setBusy(false); } }
  }, [user, matchesAccount, sent, email, code]);
  return { code, setCode, sent, busy, cooldown, error, notice, verified, matchesAccount, signedIn: Boolean(user), accountEmail: user?.email ?? '', send, verify };
}
