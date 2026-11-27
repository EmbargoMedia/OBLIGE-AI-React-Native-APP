import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useHearingTest } from '@/features/hearing/hooks/useHearingTest';
import { useHearingEmailVerification } from '@/features/hearing/hooks/useHearingEmailVerification';
import { buildHearingReportHtml, shareHearingResult } from '@/features/hearing/services/hearingResultService';
import { exportHearingReport } from '@/features/hearing/services/hearingReportFileService';
import { buildHearingSummaryReportHtml } from '@/features/hearing/services/hearingSummaryReportService';
import type { HearingReportVariant } from '@/features/hearing/constants/hearingSummaryReport';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { canExportLocalHearingPdf } from '@/core/privacy/services/uiAccessService';
import { hearingResultRoutes, type HearingSharePlatform, type ParticipantType, type HearingStage } from '@/features/hearing/constants/hearingTest';
import { hearingStageRoutes, type HearingResultSection } from '@/features/hearing/constants/hearingExperience';
export function useHearingTestScreen(resultParticipant?: ParticipantType, soundPage = false, stagePage: Exclude<HearingStage, 'result'> = 'consent', resultSection?: HearingResultSection) {
  const test = useHearingTest(); const verification = useHearingEmailVerification(test.profile.email); const router = useRouter(); const { user } = useAuth();
  const [shareOpen, setShareOpen] = useState(false); const [resetOpen, setResetOpen] = useState(false); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const operationRef = useRef(0); const busyRef = useRef(false);
  useEffect(() => { ++operationRef.current; busyRef.current = false; setBusy(false); setShareOpen(false); setResetOpen(false); setNotice(''); setError(''); return () => { ++operationRef.current; }; }, [user?.id]);
  useFocusEffect(useCallback(() => () => { test.stop(); }, [test.stop]));
  // Only the focused screen may redirect; retained screens must not undo a transition.
  useFocusEffect(useCallback(() => {
    if (test.usage.loading) return;
    const isResultPage = Boolean(resultParticipant || resultSection);
    if (test.stage === 'result' && test.result?.profile.participant) {
      if (!isResultPage || (resultParticipant && resultParticipant !== test.result.profile.participant)) router.replace(hearingResultRoutes[test.result.profile.participant]);
    } else if (test.stage !== 'result') {
      const expected = soundPage ? 'sound' : stagePage;
      if (isResultPage || expected !== test.stage) router.replace(hearingStageRoutes[test.stage]);
    } else router.replace('/hearing-test');
  }, [resultParticipant, soundPage, stagePage, resultSection, test.stage, test.result, test.usage.loading, router]));
  const share = useCallback(async (platform: HearingSharePlatform) => {
    if (!test.result || busyRef.current) return;
    busyRef.current = true; setBusy(true); setError(''); const operation = operationRef.current;
    try { const message = await shareHearingResult(test.result, platform); if (operation === operationRef.current) setNotice(message); }
    catch (reason) { if (operation === operationRef.current) setError(getErrorMessage(reason)); }
    finally { if (operation === operationRef.current) { busyRef.current = false; setBusy(false); } }
  }, [test.result]);
  const savePdf = useCallback(async (variant: HearingReportVariant = 'detailed') => {
    if (!test.result || busyRef.current) return;
    if (!canExportLocalHearingPdf(verification.verified)) { setError('현재 계정의 이메일을 인증한 후 PDF를 저장해 주세요.'); return; }
    busyRef.current = true; setBusy(true); setError(''); setNotice(''); const operation = operationRef.current;
    try {
      const html = variant === 'summary' ? buildHearingSummaryReportHtml(test.result) : buildHearingReportHtml(test.result);
      const message = await exportHearingReport(html, variant);
      if (operation === operationRef.current) setNotice(message);
    }
    catch (reason) { if (operation === operationRef.current) setError(getErrorMessage(reason)); }
    finally { if (operation === operationRef.current) { busyRef.current = false; setBusy(false); } }
  }, [test.result, verification.verified]);
  const openDetails = useCallback(() => router.push('/hearing-result-details'), [router]);
  const openDelivery = useCallback(() => router.push('/hearing-result-share'), [router]);
  const openGuide = useCallback(() => router.push('/hearing-guide'), [router]);
  const openConsentDetails = useCallback(() => router.push('/hearing-consent-details'), [router]);
  const openMembership = useCallback(() => router.push({ pathname: '/membership', params: { feature: '청력테스트', next: 'hearing-test' } }), [router]);
  const close = useCallback(() => { if (test.usage.busy) return; test.stop(); if (router.canGoBack()) router.back(); else router.replace('/(tabs)'); }, [test.stop, test.usage.busy, router]);
  const confirmReset = useCallback(() => { ++operationRef.current; busyRef.current = false; test.reset(); setResetOpen(false); setShareOpen(false); setBusy(false); setNotice(''); setError(''); }, [test.reset]);
  return { test, usage: test.usage, verification, shareOpen, setShareOpen, resetOpen, setResetOpen, busy, notice, error, share, savePdf, openDetails, openDelivery, openGuide, openConsentDetails, openMembership, close, confirmReset };
}
