import { participantOptions, type HearingResult } from '@/features/hearing/constants/hearingTest';
import { theme } from '@/shared/theme/theme';
import { hearingSummaryScoreNotice, hearingSummaryClinicalNotice, hearingSummaryPrivacyNotice } from '@/features/hearing/constants/hearingSummaryReport';
import { getHearingRecordMetrics } from '@/features/hearing/services/hearingRecordMetricService';

export interface HearingSummaryInsight { title: string; detail: string; }
export interface HearingSummaryMetric { label: string; value: string; detail: string; }
export interface HearingSummaryReportData {
  participant: string; completedAt: string; recordScore: number | null;
  metrics: HearingSummaryMetric[]; insights: HearingSummaryInsight[]; followUp: string;
}
function escapeSummary(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
// Same validated record arithmetic as the detailed report. Bounded editorial summaries,
// never participant text, raw answer tables, calibrated thresholds or inferred diagnoses.
export function getHearingSummaryReportData(result: HearingResult): HearingSummaryReportData {
  const metrics = getHearingRecordMetrics(result);
  const infant = result.profile.participant === 'infant';
  const date = new Date(result.completedAt);
  const metricsCards: HearingSummaryMetric[] = [
    { label: '문진 + 소리 기록 점수', value: metrics.combined.percentage === null ? '미산정' : `${metrics.combined.percentage} / 100점`, detail: `${metrics.combined.count}/${metrics.combined.total}개 항목 완료 · 건강 점수 아님` },
    infant
      ? { label: '보호자 소리 관찰', value: `${metrics.observed}개 관찰`, detail: `미관찰 ${metrics.notObserved}개 · 판단 어려움 ${metrics.uncertain}개 / 전체 ${metrics.sound.total}개 · 들림 비율 미산정` }
      : { label: '소리 들림 응답 비율', value: metrics.heard?.percentage === null || metrics.heard?.percentage === undefined ? '미산정' : `${metrics.heard.percentage}%`, detail: `${metrics.heard?.count ?? 0}/${metrics.sound.count}개 완료 항목 · 미완료 항목 제외` },
    infant
      ? { label: '보호자 문진 응답', value: `${metrics.survey.count} / ${metrics.survey.total}문항`, detail: '불편 문진 지표 미적용 · 관찰·검사 이력 기록' }
      : { label: '문진 불편 응답', value: `${metrics.difficultyCount} / ${metrics.difficultyQuestionTotal}문항`, detail: '듣기·대화 불편 문항 중 가끔 또는 예/항상 · 임상 채점 아님' },
  ];
  const insights: HearingSummaryInsight[] = [
    { title: metrics.combined.percentage === 100 ? '문진과 소리 기록 완료' : '미완료 기록을 구분하세요', detail: `문진 ${metrics.survey.count}/${metrics.survey.total}문항 · ${infant ? '보호자 관찰' : '소리'} ${metrics.sound.count}/${metrics.sound.total}항목. 미응답·미실시는 무반응으로 간주하지 않습니다.` },
    infant
      ? { title: '아이의 반응은 관찰 그대로', detail: `관찰 ${metrics.observed}개 · 미관찰 ${metrics.notObserved}개 · 판단 어려움 ${metrics.uncertain}개. 좌우 귀를 구분하지 않으며 반응 유무로 정상·난청을 판단하지 않습니다.` }
      : { title: '양쪽 귀의 실제 들림 응답', detail: `${metrics.ears.map(ear => `${ear.label}: ${ear.count}/${ear.total}개 완료 항목에서 들림`).join(' · ')}. 추가 재생에서 처음 들림 ${metrics.laterStageCount}개 · 4단계 모두 미들림 ${metrics.notHeardCount}개. 재생 설정은 청력역치가 아닙니다.` },
    infant
      ? { title: '발달과 일상 반응을 함께 살펴보세요', detail: '소리·목소리 반응이나 언어 발달이 걱정되면 관찰 여부와 관계없이 소아청력 전문기관에 상담하세요. 반응을 얻으려고 음량을 높이거나 반복 재생하지 마세요.' }
      : { title: '문진과 소리, 함께 확인할 부분', detail: `문진 불편 ${metrics.difficultyCount}개와 소리 응답은 서로 다른 기록입니다. 소리가 들려도 대화 불편은 별도로 상담 시 전달하세요. 기기·헤드폰·주변 소음에 영향을 받으며, 모두 들려도 정상 청력을 확인한 것은 아닙니다.` },
  ];
  const followUp = infant
    ? '문진·관찰 기록과 신생아 선별검사 이력을 전문기관에 전달하세요. 이 요약은 영유아 청력 선별검사나 발달 진단을 대신하지 않습니다.'
    : '듣기·대화 불편이 있거나 기록이 걱정되면 이비인후과·청각 전문기관의 보정된 청력검사를 받으세요. 갑작스러운 청력 저하·심한 어지럼·귀 통증은 앱 테스트를 반복하지 말고 신속히 진료받으세요.';
  return {
    participant: participantOptions.find(item => item.value === result.profile.participant)?.label ?? '참여자 유형 미선택',
    completedAt: Number.isNaN(date.getTime()) ? '일시 확인 필요' : date.toLocaleString('ko-KR'),
    recordScore: metrics.combined.percentage, metrics: metricsCards, insights, followUp,
  };
}
export function buildHearingSummaryReportHtml(result: HearingResult): string {
  const data = getHearingSummaryReportData(result);
  const cards = data.metrics.map(item => `<td><div class="label">${escapeSummary(item.label)}</div><div class="value">${escapeSummary(item.value)}</div><p>${escapeSummary(item.detail)}</p></td>`).join('');
  const insights = data.insights.map((item, index) => `<section class="insight"><h3>${index + 1}. ${escapeSummary(item.title)}</h3><p>${escapeSummary(item.detail)}</p></section>`).join('');
  // Fixed-size content: three metrics, three concise insights and safety notices only.
  // A4 portrait; no remote assets, personal free text, clipping or detail appendices.
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OBLIGE · 한 페이지 청력 기록 요약</title><style>
  @page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:${theme.colors.white};color:${theme.colors.ink};font-family:Arial,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;font-size:10pt;line-height:1.55;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .page{width:100%;max-width:186mm;margin:0 auto}header{border-bottom:2px solid ${theme.colors.reportHeading};padding-bottom:3mm}.brand{font-size:9pt;letter-spacing:2px;color:${theme.colors.reportHeading};font-weight:700}h1{font-size:21pt;line-height:1.25;margin:2mm 0;color:${theme.colors.reportHeading}}.meta{font-size:9pt;margin:0;color:${theme.colors.reportHeading}}h2{font-size:12pt;line-height:1.4;margin:4mm 0 2mm;color:${theme.colors.reportHeading}}h3{font-size:10.5pt;line-height:1.4;margin:0 0 1mm;color:${theme.colors.reportHeading}}p{margin:0;overflow-wrap:anywhere;word-break:normal}.metrics{width:100%;table-layout:fixed;border-collapse:collapse;margin:4mm 0 2mm}.metrics td{vertical-align:top;border:1px solid ${theme.colors.reportRule};padding:3mm}.label{font-size:9pt;font-weight:700}.value{font-size:19pt;font-weight:700;line-height:1.4;margin:1mm 0;color:${theme.colors.reportHeading}}.metrics p{font-size:8.5pt}.explanation{font-size:9pt}.insight{padding:2mm 0;border-bottom:1px solid ${theme.colors.reportRule};break-inside:avoid;page-break-inside:avoid}.safety{border:1px solid ${theme.colors.reportRule};padding:3mm;margin-top:3mm;font-size:9pt;break-inside:avoid;page-break-inside:avoid}.safety strong{color:${theme.colors.reportHeading}}footer{border-top:1px solid ${theme.colors.reportRule};margin-top:3mm;padding-top:2mm;font-size:8pt;line-height:1.5;color:${theme.colors.reportHeading}}.page-number{text-align:right;margin-top:1mm}
  @media screen{body{padding:12mm}}
  </style></head><body><main class="page" data-report="hearing-summary">
  <header><div class="brand">OBLIGE · PRIVATE WELLNESS</div><h1>청력 기록 · 한 페이지 요약</h1><p class="meta">${escapeSummary(data.participant)} · ${escapeSummary(data.completedAt)}</p></header>
  <table class="metrics" aria-label="비진단 응답 기록 지표"><tr>${cards}</tr></table>
  <p class="explanation">${escapeSummary(hearingSummaryScoreNotice)}</p>
  <h2>핵심 인사이트 · 실제 응답 기반</h2>${insights}
  <h2>다음 확인 안내</h2><p>${escapeSummary(data.followUp)}</p>
  <aside class="safety"><strong>${escapeSummary(hearingSummaryClinicalNotice)}</strong></aside>
  <footer><p>${escapeSummary(hearingSummaryPrivacyNotice)}</p><p class="page-number">요약 기록 · 1 / 1</p></footer>
  </main></body></html>`;
}
