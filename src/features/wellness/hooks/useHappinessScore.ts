import { useMemo } from 'react';
import { useWellness } from '@/features/wellness/hooks/useWellness';
import { useHearingTest } from '@/features/hearing/hooks/useHearingTest';
import { useCognition } from '@/features/cognition/hooks/useCognition';
import { calculateHappinessScore, cognitionScoreEvidence, hearingScoreEvidence, latestScoreRecord } from '@/features/wellness/services/wellnessScoreService';
export function useHappinessScore() {
  const wellness = useWellness(); const hearingTest = useHearingTest(); const cognitionTest = useCognition();
  return useMemo(() => {
    const hearing = hearingScoreEvidence(hearingTest.result, latestScoreRecord(wellness.screenings, 'hearing'));
    const cognition = cognitionScoreEvidence(cognitionTest.result, latestScoreRecord(wellness.screenings, 'cognition'));
    const score = calculateHappinessScore(hearing, cognition);
    const statusText = score.state === 'ready' ? '청력 50% + 인지 50% · 자체 참고 지수'
      : score.state === 'infant' ? '영유아 관찰과 보호자 인지는 합산하지 않습니다'
      : score.state === 'incomplete' ? '두 검사의 유효한 완료 결과가 필요합니다'
      : score.hearing === null && score.cognition === null ? '청력테스트와 인지체크 완료 후 표시'
      : score.hearing === null ? '청력테스트 완료 후 통합 점수 표시' : '인지체크 완료 후 통합 점수 표시';
    return { score, hearing, cognition, statusText };
  }, [wellness.screenings, hearingTest.result, cognitionTest.result]);
}
