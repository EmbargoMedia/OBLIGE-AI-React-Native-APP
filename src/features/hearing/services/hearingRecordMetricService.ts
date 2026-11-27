import { hearingFrequencies, hearingLevels, type HearingResult } from '@/features/hearing/constants/hearingTest';
import { getHearingQuestions, hasHearingAnswer } from '@/features/hearing/services/hearingTestService';
import { getHearingEarSummaries } from '@/features/hearing/services/hearingSoundRecordService';
import { getInfantSoundRows } from '@/features/hearing/services/hearingInfantSoundService';

export interface HearingRecordMetric { id: string; label: string; count: number; total: number; percentage: number | null; detail: string; }
export interface HearingRecordMetrics {
  combined: HearingRecordMetric;
  survey: HearingRecordMetric;
  sound: HearingRecordMetric;
  heard: HearingRecordMetric | null;
  ears: HearingRecordMetric[];
  status: string;
  reasons: string[];
  followUp: string;
  observed: number;
  notObserved: number;
  uncertain: number;
  difficultyCount: number;
  difficultyQuestionTotal: number;
  laterStageCount: number;
  notHeardCount: number;
}
function metric(id: string, label: string, count: number, total: number, detail: string): HearingRecordMetric {
  return { id, label, count, total, percentage: total > 0 ? Math.round(Math.min(total, Math.max(0, count)) / total * 100) : null, detail };
}
export function getHearingRecordMetrics(result: HearingResult): HearingRecordMetrics {
  const isInfant = result.profile.participant === 'infant';
  const questions = getHearingQuestions(result.profile.participant);
  const answered = questions.filter(question => hasHearingAnswer(result.profile.participant, question, result.answers)).length;
  const ears = getHearingEarSummaries(result.tones);
  const infantRows = getInfantSoundRows(result.infantSounds ?? []);
  const completed = isInfant ? infantRows.filter(row => row.completed).length : ears.reduce((sum, ear) => sum + ear.completed, 0);
  const soundTotal = hearingFrequencies.length * (isInfant ? 1 : 2);
  const records = ears.flatMap(ear => ear.records);
  const heardCount = records.filter(record => record.heard).length;
  const laterStageCount = records.filter(record => record.heard && record.firstHeardLevel !== null && record.firstHeardLevel > hearingLevels[0]).length;
  const notHeardCount = records.filter(record => record.notHeard).length;
  const concernIds = result.profile.participant === 'teen'
    ? Array.from({ length: 10 }, (_, index) => `teen-${index + 1}`)
    : result.profile.participant === 'adult'
      ? [1, 6, 7, 9, 10, 11, 12, 13, 14, 16, 19, 20, 21, 32, 33, 35, 36, 40].map(number => `adult-${number}`)
      : [];
  // Explicitly described listening difficulties only; never sum attitudes, NICU history or device experience.
  const difficultyCount = questions.filter(question => concernIds.includes(question.id)
    && hasHearingAnswer(result.profile.participant, question, result.answers)
    && ['예', '가끔 그렇다', '항상 그렇다'].includes(result.answers[question.id])).length;
  const observed = infantRows.filter(row => row.reaction === 'observed').length;
  const notObserved = infantRows.filter(row => row.reaction === 'not_observed').length;
  const uncertain = infantRows.filter(row => row.reaction === 'uncertain').length;
  const reasons: string[] = [];
  const incomplete = answered !== questions.length || completed !== soundTotal || questions.length === 0;
  if (incomplete) reasons.push(`미완료 기록: 문진 ${questions.length - answered}문항 · 소리 ${soundTotal - completed}항목. 미실시를 무반응으로 처리하지 않습니다.`);
  if (isInfant) {
    reasons.push(`보호자 실제 기록: 관찰 ${observed}개 · 미관찰 ${notObserved}개 · 판단 어려움 ${uncertain}개. 이 건수로 정상·난청 또는 위험도를 판정하지 않습니다.`);
  } else {
    if (notHeardCount > 0) reasons.push(`${notHeardCount}개 귀·주파수 항목에서 4단계 모두 ‘들을 수 없어요’로 응답했습니다.`);
    if (laterStageCount > 0) reasons.push(`${laterStageCount}개 귀·주파수 항목에서 50·60·70단계 중 처음 ‘들려요’로 응답했습니다. 보정된 역치가 아닙니다.`);
    if (difficultyCount > 0) reasons.push(`듣기·대화 불편을 묻는 ${difficultyCount}개 문항에 ‘가끔’ 또는 ‘예/항상’으로 응답했습니다. 문진 임상 점수는 산정하지 않습니다.`);
    if (notHeardCount === 0 && laterStageCount === 0 && difficultyCount === 0) reasons.push('기록한 응답을 확인하세요. 모든 소리에 들림 응답을 해도 정상 청력이나 낮은 임상 위험을 확인한 것은 아닙니다.');
  }
  const responseConcern = notHeardCount > 0 || laterStageCount > 0 || difficultyCount > 0;
  const status = isInfant ? '보호자 관찰 기록 · 청력 판정 없음' : incomplete ? '응답 기록 미완료' : responseConcern ? '추가 확인 안내 · 응답 기반' : '응답 기록 완료 · 청력 판정 없음';
  const followUp = isInfant
    ? '소리·목소리 반응이나 언어 발달이 걱정되면 반응 관찰 여부와 관계없이 소아청력 전문기관에 상담하세요. 신생아 선별검사 이력과 문진·관찰 기록을 전달하고, 반응을 얻으려고 음량을 높이거나 반복 재생하지 마세요.'
    : responseConcern
      ? '들리지 않음·추가 재생 단계의 들림 응답은 기기 설정이나 주변 소음의 영향일 수 있습니다. L·R/모노 설정과 연결·낮은 고정 음량을 확인하세요. 무반응 때문에 음량을 높이지 마세요. 듣기·대화 불편이 있거나 기록이 걱정되면 이비인후과·청각 전문기관의 보정된 청력검사를 권고합니다. 갑작스러운 청력 저하, 심한 어지럼 또는 귀 통증은 앱 테스트를 반복하지 말고 신속히 진료를 받으세요.'
      : '이 기록만으로 정상 여부를 판단할 수 없습니다. 일상 대화에 불편이 있거나 기록이 걱정되면 이비인후과·청각 전문기관에 상담하세요. 갑작스러운 청력 저하, 심한 어지럼 또는 귀 통증은 테스트를 반복하지 말고 신속히 진료를 받으세요.';
  return {
    combined: metric('combined', '통합 기록 완료율', answered + completed, questions.length + soundTotal, '문진 응답 수 + 완료한 소리 항목 수 / 전체 문진·소리 항목 수. 건강·인지 점수 아님.'),
    survey: metric('survey', '문진 응답 완료율', answered, questions.length, '실제 유효한 응답 건수. 응답 내용에 점수·가중치를 부여하지 않습니다.'),
    sound: metric('sound', isInfant ? '보호자 소리 관찰 완료율' : '소리 항목 완료율', completed, soundTotal, isInfant ? '관찰·미관찰·판단 어려움 모두 실제 기록한 항목으로 집계합니다.' : '들림 응답 또는 4단계 모두 미들림 응답 시 항목 완료. 청력 점수 아님.'),
    heard: isInfant ? null : metric('heard', '들림 응답 비율', heardCount, completed, '완료한 귀·주파수 항목 중 들려요 응답이 있는 항목의 비율. 미완료 항목 제외 · 청력 점수 아님.'),
    ears: isInfant ? [] : ears.map(ear => metric(ear.id, `${ear.label} · 들림 응답 비율`, ear.heard, ear.completed, `${ear.completed}/${ear.total}개 항목 완료 · 4단계 모두 미들림 ${ear.notHeard}개. 표준 교정 미적용 · 귀별 청취 기준 미산정.`)),
    status, reasons, followUp, observed, notObserved, uncertain,
    difficultyCount, difficultyQuestionTotal: questions.filter(question => concernIds.includes(question.id)).length,
    laterStageCount, notHeardCount,
  };
}
