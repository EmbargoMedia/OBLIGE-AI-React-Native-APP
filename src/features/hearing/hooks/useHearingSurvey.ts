import { useCallback, useMemo, useState } from 'react';
import { getHearingQuestionOptions, hasHearingAnswer } from '@/features/hearing/services/hearingTestService';
import type { HearingProfile, HearingQuestion } from '@/features/hearing/constants/hearingTest';
export function useHearingSurvey(participant: HearingProfile['participant'], questions: HearingQuestion[], questionIndex: number, answers: Record<string, string>) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const toggleDetails = useCallback(() => setDetailsOpen(previous => !previous), []);
  const view = useMemo(() => {
    const question = questions[questionIndex];
    const answered = questions.filter(item => hasHearingAnswer(participant, item, answers)).length;
    return { question, answered, percentage: Math.round(answered / Math.max(1, questions.length) * 100), options: question ? getHearingQuestionOptions(participant, question) : [], currentAnswered: question ? hasHearingAnswer(participant, question, answers) : false };
  }, [participant, questions, questionIndex, answers]);
  return { ...view, detailsOpen, toggleDetails };
}
