import { hearingFrequencies, hearingLevels, type Ear, type HearingResult, type ParticipantType, type ToneResponse } from '@/features/hearing/constants/hearingTest';
import { hearingSummaryClinicalNotice, hearingSummaryScoreNotice } from '@/features/hearing/constants/hearingSummaryReport';
import { createHearingDevices, createHearingProfile, getHearingQuestions, getHearingQuestionOptions } from '@/features/hearing/services/hearingTestService';
import { getHearingRecordMetrics } from '@/features/hearing/services/hearingRecordMetricService';
import { buildHearingSummaryReportHtml, getHearingSummaryReportData } from '@/features/hearing/services/hearingSummaryReportService';
// Explicit pure regression checks; not a claim of device print testing or clinical validation.
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
function fixture(participant: ParticipantType, tones: ToneResponse[] = []): HearingResult {
  return {
    completedAt: '2026-11-17T00:00:00Z',
    profile: { ...createHearingProfile('private-report@example.com'), participant, name: 'PrivateName<&>', year: '1982', month: '12', day: '09' },
    consents: { purpose: true, minimum: true, research: false }, devices: createHearingDevices(),
    answers: Object.fromEntries(getHearingQuestions(participant).map(question => [question.id, getHearingQuestionOptions(participant, question)[0]])), tones,
  };
}
function tonesAt(level: number | null): ToneResponse[] {
  const ears: Ear[] = ['right', 'left'];
  return ears.flatMap(ear => hearingFrequencies.flatMap(frequency => hearingLevels.filter(stage => level === null || stage <= level).map(stage => ({ ear, frequency, level: stage, heard: stage === level }))));
}
export function runHearingSummaryReportChecks(): boolean {
  const adult = fixture('adult', tonesAt(40));
  const metrics = getHearingRecordMetrics(adult);
  const summary = getHearingSummaryReportData(adult);
  check(summary.recordScore === metrics.combined.percentage && summary.recordScore === 100, 'Summary and detailed record completion must agree.');
  check(summary.metrics.length === 3 && summary.insights.length === 3, 'One-page content must be bounded to three metrics and three concise insights.');
  check(summary.metrics[1].value === '100%' && summary.metrics[1].detail.includes('14/14'), 'Heard response proportion must use completed ear-frequency items.');
  const html = buildHearingSummaryReportHtml(adult);
  check(html.includes('@page{size:A4 portrait;margin:12mm}') && html.includes('요약 기록 · 1 / 1'), 'Provide an A4 portrait summary without detail appendices.');
  check((html.match(/class="insight"/g) ?? []).length === 3, 'Render the three bounded insights.');
  check(html.includes(hearingSummaryClinicalNotice) && html.includes(hearingSummaryScoreNotice), 'Keep non-diagnostic and completion-only notices directly in the PDF.');
  check(html.includes('갑작스러운 청력 저하') && html.includes('신속히 진료'), 'Maintain urgent symptom guidance independently of record scores.');
  check(!html.includes(adult.profile.email) && !html.includes('PrivateName') && !html.includes('1982-12-09'), 'Summary PDFs must omit identifiers.');
  check(!html.includes('연령별 문진 · 개별 응답') && !html.includes('부록 · 성인 참고 기준'), 'Keep detailed response tables and clinical design appendices in the separate detailed PDF.');
  const allUnheard = getHearingSummaryReportData(fixture('adult', tonesAt(null)));
  check(allUnheard.recordScore === 100 && allUnheard.metrics[1].value === '0%', 'All-unheard completion must remain 100 record points and 0% heard, never a healthy classification.');
  check(allUnheard.insights[1].detail.includes('4단계 모두 미들림 14개'), 'Summarize the actual all-unheard item count.');
  const changed = getHearingSummaryReportData({ ...adult, answers: { ...adult.answers, 'adult-1': '항상 그렇다', 'adult-24': '해당 없음 · 보청기 착용 경험 없음' } });
  check(changed.metrics[2].value === '1 / 18문항' && changed.recordScore === 100, 'The explicit difficulty subset must not change completion into a health score.');
  const partial = getHearingSummaryReportData(fixture('adult', [{ ear: 'right', frequency: 500, level: 40, heard: false }]));
  check(partial.metrics[1].value === '미산정' && partial.metrics[1].detail.includes('0/0'), 'Incomplete sequences must not become a fabricated 0% heard result.');
  const invalidAnswers = getHearingSummaryReportData({ ...adult, answers: {} });
  check(invalidAnswers.recordScore === Math.round(14 / 55 * 100), 'Missing questionnaires must remain unperformed.');
  const duplicate = getHearingSummaryReportData({ ...adult, tones: [...adult.tones, ...adult.tones] });
  check(duplicate.metrics[1].detail === summary.metrics[1].detail && duplicate.recordScore === summary.recordScore, 'Duplicates must not inflate summary metrics.');
  const teen = getHearingSummaryReportData(fixture('teen', tonesAt(60)));
  check(teen.metrics[2].value === '0 / 10문항' && teen.insights[1].detail.includes('追加') === false && teen.insights[1].detail.includes('추가 재생에서 처음 들림 14개'), 'Teen counts and later-stage responses must remain descriptive.');
  const infant = fixture('infant');
  infant.infantSounds = hearingFrequencies.map(frequency => ({ frequency, reaction: 'uncertain' as const }));
  const infantData = getHearingSummaryReportData(infant);
  check(infantData.recordScore === 100 && infantData.metrics[1].value === '0개 관찰' && infantData.metrics[1].detail.includes('판단 어려움 7개'), 'Infant uncertainty must stay uncertainty.');
  check(infantData.metrics[1].detail.includes('들림 비율 미산정') && infantData.metrics[2].detail.includes('불편 문진 지표 미적용'), 'Do not apply adult heard ratios or difficulty indicators to infants.');
  check(buildHearingSummaryReportHtml(infant).includes('소아청력 전문기관'), 'Maintain age-appropriate follow-up.');
  const largePrivateText = buildHearingSummaryReportHtml({ ...adult, profile: { ...adult.profile, name: '<script>private</script>'.repeat(5000) }, answers: { ...adult.answers, unexpected: '<img src=x onerror=alert(1)>'.repeat(5000) } });
  check(largePrivateText.length === html.length && !largePrivateText.includes('<script>'), 'Private free text must not expand or enter the bounded one-page output.');
  return true;
}
