import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import type { HearingResult } from '@/features/hearing/constants/hearingTest';
import type { HearingReportVariant } from '@/features/hearing/constants/hearingSummaryReport';
import type { useHearingEmailVerification } from '@/features/hearing/hooks/useHearingEmailVerification';
import {
  canSendHearingReportEmail,
  createHearingEmailIdempotencyKey,
  sendHearingReportEmail,
} from '@/features/hearing/services/hearingEmailService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';

export function useHearingReportEmail(
  result: HearingResult,
  verification: ReturnType<typeof useHearingEmailVerification>,
) {
  const { user } = useAuth();
  const [variant, setVariant] = useState<HearingReportVariant>('summary');
  const [emailConsent, setEmailConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sentVariants, setSentVariants] = useState<Partial<Record<HearingReportVariant, boolean>>>({});
  const [sentRecipient, setSentRecipient] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const revision = useRef(0);
  const busyRef = useRef(false);

  useEffect(() => {
    ++revision.current;
    busyRef.current = false;
    setBusy(false);
    setEmailConsent(false);
    setCooldown(0);
    setSentVariants({});
    setSentRecipient('');
    setError('');
    setNotice('');
    return () => {
      ++revision.current;
    };
  }, [result, user?.id]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const selectVariant = useCallback((nextVariant: HearingReportVariant) => {
    if (busyRef.current) return;
    setVariant(nextVariant);
    setError('');
  }, []);

  const toggleConsent = useCallback(() => {
    if (busyRef.current) return;
    setEmailConsent((prev) => !prev);
    setError('');
  }, []);

  const alreadySent = Boolean(sentVariants[variant]);
  const canSend = canSendHearingReportEmail({
    signedIn: verification.signedIn,
    verified: verification.verified,
    matchesAccount: verification.matchesAccount,
    emailConsent,
    busy,
    alreadySent,
    cooldown,
  });

  const send = useCallback(async () => {
    if (busyRef.current || cooldown > 0 || sentVariants[variant]) return;
    if (!user || !verification.signedIn) {
      setError('로그인한 회원만 인증된 본인 계정 이메일로 결과를 받을 수 있습니다.');
      return;
    }
    if (!verification.matchesAccount) {
      setError('참여자 이메일이 로그인 계정의 이메일과 일치할 때만 발송할 수 있습니다.');
      return;
    }
    if (!verification.verified) {
      setError('계정 이메일 인증을 완료한 뒤 결과 메일을 발송해 주세요.');
      return;
    }
    if (!emailConsent) {
      setError('이메일 발송에 대한 별도 동의를 먼저 선택해 주세요.');
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    const operation = revision.current;
    const idempotencyKey = createHearingEmailIdempotencyKey(result, variant);

    try {
      const receipt = await sendHearingReportEmail(user.id, result, variant, emailConsent, idempotencyKey);
      if (operation === revision.current) {
        setSentVariants((prev) => ({ ...prev, [variant]: true }));
        setSentRecipient(receipt.recipient);
        setCooldown(60);
        setNotice(
          `${receipt.recipient} 주소로 ${variant === 'summary' ? '한 페이지 요약' : '상세 기록'} 이메일을 발송했습니다.`,
        );
      }
    } catch (reason) {
      if (operation === revision.current) {
        setError(getErrorMessage(reason));
      }
    } finally {
      if (operation === revision.current) {
        busyRef.current = false;
        setBusy(false);
      }
    }
  }, [
    user,
    result,
    variant,
    emailConsent,
    cooldown,
    sentVariants,
    verification.signedIn,
    verification.matchesAccount,
    verification.verified,
  ]);

  return {
    variant,
    selectVariant,
    emailConsent,
    toggleConsent,
    busy,
    cooldown,
    alreadySent,
    sentRecipient,
    canSend,
    error,
    notice,
    send,
  };
}
