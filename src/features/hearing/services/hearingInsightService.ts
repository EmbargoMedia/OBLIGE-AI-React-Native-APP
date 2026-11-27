import type { HearingResult } from '@/features/hearing/constants/hearingTest';
import { getHearingRecordMetrics } from '@/features/hearing/services/hearingRecordMetricService';
import { getHearingEarSummaries } from '@/features/hearing/services/hearingSoundRecordService';
export interface HearingInsight { id: string; title: string; detail: string; }
// Descriptive arithmetic only: no conversion of app stages to dB HL or diagnostic scores.
export function getHearingInsights(result: HearingResult) {
  const metrics = getHearingRecordMetrics(result);
  const infant = result.profile.participant === 'infant';
  const insights: HearingInsight[] = [];
  if (infant) {
    insights.push({ id: 'record', title: metrics.combined.percentage === 100 ? '문진과 소리 기록을 모두 마쳤어요' : '아직 기록하지 않은 항목이 있어요', detail: `문진 ${metrics.survey.count}/${metrics.survey.total} · 보호자 관찰 ${metrics.sound.count}/${metrics.sound.total}. 완료 여부만 집계하며 건강 점수로 합산하지 않습니다.` });
    insights.push({ id: 'observation', title: '아이의 반응을 관찰 그대로', detail: `관찰 ${metrics.observed}개 · 미관찰 ${metrics.notObserved}개 · 판단 어려움 ${metrics.uncertain}개. 반응 유무로 청력의 정상·이상을 판단하지 않습니다.` });
  } else {
    const ears = getHearingEarSummaries(result.tones);
    const later = ears.flatMap(ear => ear.records.filter(record => record.firstHeardLevel !== null && record.firstHeardLevel > 40).map(record => `${ear.label} ${record.frequencyLabel} (${record.firstHeardLevel}단계)`));
    const missing = ears.flatMap(ear => ear.records.filter(record => record.notHeard).map(record => `${ear.label} ${record.frequencyLabel}`));
    insights.push({ id: 'survey', title: '일상에서 느낀 듣기 경험', detail: `문진 ${metrics.survey.count}/${metrics.survey.total}문항을 기록했습니다. 듣기·대화 불편을 직접 묻는 ${metrics.difficultyQuestionTotal}개 문항 중 ${metrics.difficultyCount}개에 가끔 또는 예/항상으로 답했습니다. 기기 경험·질환 이력·긍정 방향이 다른 문항을 섞어 건강 점수로 합산하지 않습니다.` });
    insights.push({ id: 'listening', title: '귀별·음역대별 소리 반응', detail: `${metrics.heard?.count ?? 0}/${metrics.sound.count}개 완료 항목에서 들림 응답이 있었습니다. ${ears.map(ear => `${ear.label} ${ear.heard}/${ear.completed}`).join(' · ')}.\n${later.length > 0 ? `추가 재생에서 들림: ${later.join(', ')}.` : '기록된 들림 응답 중 추가 재생 단계에서 처음 들린 항목은 없습니다.'}\n${missing.length > 0 ? `4단계 모두 미들림: ${missing.join(', ')}.` : '4단계 모두 미들림으로 완료된 항목은 없습니다.'}\n재생 단계는 실제 청력역치가 아니며 귀별 난청 등급·정상 여부를 판정하지 않습니다.` });
  }
  const concern = metrics.difficultyCount > 0 || metrics.laterStageCount > 0 || metrics.notHeardCount > 0;
  insights.push({ id: 'follow', title: infant ? '발달과 일상 반응을 함께 살펴보세요' : concern ? '문진과 소리, 함께 확인할 부분' : '기록을 일상 경험과 함께 살펴보세요', detail: infant ? metrics.reasons.join('\n') : `문진의 듣기 불편 ${metrics.difficultyCount}개 · 추가 재생에서 들림 ${metrics.laterStageCount}개 · 4단계 모두 미들림 ${metrics.notHeardCount}개. 서로 다른 응답 건수이며 점수로 더하지 않습니다.\n${metrics.difficultyCount > 0 ? '소리가 들렸어도 대화 불편 응답은 별도로 전문기관에 전달해 주세요.' : '문진에서 불편을 선택하지 않았어도 소리 기록만으로 정상 청력을 확인할 수 없습니다.'}\n${concern ? '출력·주변 소음 영향이 있을 수 있습니다. 불편이 있거나 기록이 걱정되면 문진과 소리 기록을 가지고 이비인후과·청각 전문기관에 상담하세요.' : '일상에서 불편이 있거나 기록이 걱정되면 전문기관에 상담하세요.'}` });
  return { recordScore: metrics.combined.percentage, recorded: metrics.combined.count, total: metrics.combined.total, insights, followUp: metrics.followUp };
}
