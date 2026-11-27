import { useMemo } from 'react';
import { participantOptions, hearingResultTitles, type HearingResult } from '@/features/hearing/constants/hearingTest';
import { getHearingQuestions, getParticipantAge } from '@/features/hearing/services/hearingTestService';
import { evaluateHearingRecord } from '@/features/hearing/services/hearingEvaluationService';
import { getHearingInsights } from '@/features/hearing/services/hearingInsightService';
export function useHearingResult(result: HearingResult) {
  return useMemo(() => ({
    ...evaluateHearingRecord(result),
    ...getHearingInsights(result),
    title: result.profile.participant ? hearingResultTitles[result.profile.participant] : '청력테스트 결과',
    age: getParticipantAge(result.profile, new Date(result.completedAt)),
    participantLabel: participantOptions.find(item => item.value === result.profile.participant)?.label || '',
    completedAt: new Date(result.completedAt).toLocaleString('ko-KR'),
    surveyRows: getHearingQuestions(result.profile.participant).map((question, index) => ({ id: question.id, title: `${index + 1}. ${question.text}`, response: result.answers[question.id] || '미응답', reverse: Boolean(question.reverse), domain: question.domain, note: question.note })),
  }), [result]);
}
