import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { type HearingQuestion, type HearingProfile } from '@/features/hearing/constants/hearingTest';
import { useHearingSurvey } from '@/features/hearing/hooks/useHearingSurvey';
import { HearingChoices, HearingProgress, HearingButton } from '@/features/hearing/components/HearingTestUI';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
import { MedicalWellnessDisclaimer } from '@/shared/ui/MedicalWellnessDisclaimer';
interface HearingSurveyStepProps { participant: HearingProfile['participant']; questions: HearingQuestion[]; questionIndex: number; answers: Record<string, string>; onAnswer: (value: string) => void; onGuide: () => void; }
export const HearingSurveyStep = memo(function HearingSurveyStep({ participant, questions, questionIndex, answers, onAnswer, onGuide }: HearingSurveyStepProps) {
  const survey = useHearingSurvey(participant, questions, questionIndex, answers);
  const question = survey.question;
  if (!question) return null;
  return <View style={s.stack}>
    <View style={s.hero}><Text style={s.kicker}>04 / 06 · {participant === 'infant' ? 'CAREGIVER OBSERVATION' : 'YOUR DAILY LISTENING'}</Text><Text style={s.title}>{participant === 'infant' ? '아이의 평소 반응' : '평소, 어떻게 들으시나요?'}</Text><HearingProgress label="문진 응답" current={survey.answered} total={questions.length}/></View>
    <HearingImagePanel image="question">
      <Text style={s.kicker}>QUESTION {String(questionIndex + 1).padStart(2, '0')} / {questions.length}</Text>
      {question.domain ? <Text style={s.caption}>{question.domain}</Text> : null}
      <Text accessibilityRole="header" style={s.title}>{question.text}</Text>
      <HearingChoices label={participant === 'infant' ? '보호자가 실제 관찰한 경험을 선택하세요' : '나의 실제 경험을 선택하세요'} options={survey.options} value={answers[question.id] || ''} onChange={onAnswer}/>
      {question.reverse ? <Text style={s.caption}>긍정 방향이 다른 질문입니다. 선택한 응답 그대로 기록합니다.</Text> : null}
      {question.note ? <Text style={s.caption}>{question.note}</Text> : null}
    </HearingImagePanel>
    <MedicalWellnessDisclaimer compact/>
    <Text style={s.caption}>{questionIndex === questions.length - 1 ? '마지막 답변을 선택하면 소리 준비 페이지로 이동합니다. 소리는 자동 재생되지 않습니다.' : '모든 문항에 직접 응답합니다. 답변은 자동으로 채우지 않으며 임상 점수로 합산하지 않습니다.'}</Text>
    <HearingButton secondary label="문진 출처 · 검사 안내" icon="info" onPress={onGuide}/>
  </View>;
});
