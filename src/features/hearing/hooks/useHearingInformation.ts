import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { useHearingTest } from '@/features/hearing/hooks/useHearingTest';
import { openHearingWhoReference } from '@/features/hearing/services/hearingReferenceService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { hearingStageRoutes } from '@/features/hearing/constants/hearingExperience';
import { hearingResultRoutes } from '@/features/hearing/constants/hearingTest';
export function useHearingInformation() {
  const router = useRouter();
  const test = useHearingTest();
  const [error, setError] = useState('');
  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else if (test.stage === 'result' && test.result?.profile.participant) router.replace(hearingResultRoutes[test.result.profile.participant]);
    else router.replace(test.stage === 'result' ? '/hearing-test' : hearingStageRoutes[test.stage]);
  }, [router, test.stage, test.result]);
  const openWho = useCallback(async () => { setError(''); try { await openHearingWhoReference(); } catch (reason) { setError(getErrorMessage(reason)); } }, []);
  return { participant: test.profile.participant, questionCount: test.questions.length, close, openWho, error };
}
