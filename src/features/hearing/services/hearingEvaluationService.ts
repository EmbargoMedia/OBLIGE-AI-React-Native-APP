import { hearingFrequencies, infantSoundNotice, type HearingResult } from '@/features/hearing/constants/hearingTest';
import { getInfantSoundRows } from '@/features/hearing/services/hearingInfantSoundService';
import { adultDomainDetails, adultValidationNotice } from '@/features/hearing/constants/hearingAdult';
import { getHearingQuestions, getToneRecordLabel, hasHearingAnswer } from '@/features/hearing/services/hearingTestService';
import { getHearingEarSummaries } from '@/features/hearing/services/hearingSoundRecordService';
import { getHearingRecordMetrics } from '@/features/hearing/services/hearingRecordMetricService';

export interface HearingDomainSummary { id: string; title: string; range: string; content: string; answered: number; total: number; values: string; }
function responseDistribution(values: string[]): string {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return counts.size > 0 ? Array.from(counts, ([value, count]) => `${value} ${count}건`).join(' · ') : '응답 없음';
}
export function evaluateHearingRecord(result: HearingResult) {
  const participant = result.profile.participant;
  const isInfant = participant === 'infant';
  const questions = getHearingQuestions(participant);
  const groups = participant === 'adult' ? adultDomainDetails : participant === 'teen' ? [
    { id: 'daily', title: '일상 의사소통 경험', start: 1, end: 10, content: '전화, 대화, 작은 말소리와 소음 속 이해에 대한 본인 응답' },
    { id: 'classroom', title: '교실·소음 환경에서의 청취', start: 11, end: 13, content: '청취가 가능하다는 방향의 질문입니다. 응답을 그대로 표시하며 역채점하지 않습니다.' },
  ] : isInfant ? [
    { id: 'sound', title: '소리에 대한 관찰', start: 1, end: 2, content: '큰 소리와 익숙한 목소리에 대한 보호자의 관찰' },
    { id: 'voice', title: '발성 경험', start: 3, end: 3, content: '쿠잉·옹알이 등 발성에 관한 보호자의 관찰' },
    { id: 'newborn', title: '신생아 선별검사 이력', start: 4, end: 4, content: '검사를 받았는지에 관한 진술이며 통과 여부는 판단하지 않습니다.' },
    { id: 'nicu', title: '출생 후 NICU 이력', start: 5, end: 5, content: '출생 후 5일 이상 입원 여부에 관한 보호자의 진술' },
  ] : [];
  const domains: HearingDomainSummary[] = groups.map(group => {
    const selected = questions.slice(group.start - 1, group.end);
    const values = selected.filter(question => hasHearingAnswer(participant, question, result.answers)).map(question => result.answers[question.id]);
    return { id: group.id, title: group.title, content: group.content, range: `${group.start}~${group.end}번`, answered: values.length, total: selected.length, values: responseDistribution(values) };
  });
  const metrics = getHearingRecordMetrics(result);
  const responseCount = metrics.survey.count;
  const completedTones = metrics.sound.count;
  const soundTotal = metrics.sound.total;
  const earSummaries = getHearingEarSummaries(result.tones);
  const infantSoundRows = getInfantSoundRows(result.infantSounds ?? []);
  const hasSound = isInfant ? infantSoundRows.some(item => item.completed) : earSummaries.some(ear => ear.records.some(record => record.stages.some(stage => stage.status !== 'notTested')));
  const rows = hearingFrequencies.map(frequency => ({ id: String(frequency), frequency: `${frequency.toLocaleString('ko-KR')}Hz`, right: getToneRecordLabel(result.tones, 'right', frequency), left: getToneRecordLabel(result.tones, 'left', frequency) }));
  const soundLabel = isInfant ? '보호자 소리 관찰' : '소리 반응';
  const summary = hasSound
    ? `문진 ${responseCount}/${questions.length}문항과 ${soundLabel} ${completedTones}/${soundTotal}개 항목을 함께 기록했습니다.`
    : `${isInfant ? '보호자 ' : ''}문진 ${responseCount}/${questions.length}문항을 기록했습니다. 이 기록의 ${soundLabel}은 미실시입니다.`;
  const interpretation = participant === 'adult' ? adultValidationNotice : '사용자 제공 설문 응답의 내용별 요약입니다. 원문·문항 번호·채점 기준 검증 전으로 임상 점수와 위험 등급을 산정하지 않습니다.';
  const combinedNote = isInfant
    ? `보호자 문진 5문항과 7개 주파수에 대한 반응 관찰·미관찰·판단 어려움 기록을 함께 제공합니다. 통합 기록 완료율은 기록한 항목 수만 집계합니다. 좌우 귀를 구분하지 않고 고정된 낮은 재생 설정을 사용하며 음량을 올리지 않습니다. ${infantSoundNotice}`
    : '연령별 문진의 응답 분포와 오른쪽·왼쪽 귀의 7개 주파수별 소리 반응을 함께 제공합니다. 통합 기록 완료율은 문진·소리 기록 건수의 비율이고 들림 응답 비율은 실제 응답 비율입니다. 둘 다 청력·인지 건강 점수가 아닙니다. 40·50·60·70단계의 실제 응답과 미실시를 구분하며 임상 청력역치·위험 등급은 산정하지 않습니다.';
  return {
    responseCount, questionCount: questions.length, domains, rows, earSummaries, hasSound, completedTones, soundTotal, isInfant, infantSoundRows, metrics,
    summary, interpretation, combinedNote, followUp: metrics.followUp,
  };
}
