import { hearingOutputExamples, hearingThresholdReferenceRows, hearingOutputExampleNotice, hearingThresholdSourceNotice, hearingClinicalPendingNotice } from '@/features/hearing/constants/hearingClinicalReference';
import { buildHearingClinicalReferenceHtml } from '@/features/hearing/services/hearingClinicalReferenceService';
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
export function runHearingClinicalReferenceChecks(): boolean {
  check(hearingOutputExamples.map(item => item.stage).join('/') === '40/50/60/70', 'Keep the four requested playback stages.');
  check(hearingOutputExamples.map(item => item.example).join('/') === '40 dB HL/50 dB HL/60 dB HL/70 dB HL', 'Keep calibrated-output design examples, not measured device output.');
  check(hearingOutputExampleNotice.includes('설계 예시') && hearingOutputExampleNotice.includes('측정·교정된 출력이 아닙니다'), 'Examples must never be presented as actual calibration.');
  check(hearingThresholdReferenceRows.map(item => item.range).join('/') === '0~25/26~40/41~55/56~70/71~90/91 이상', 'Retain all requested adult reference bands.');
  check(hearingThresholdSourceNotice.includes('slight 16~25') && hearingThresholdSourceNotice.includes('WHO 최신 분류와 동일하지 않습니다'), 'Disclose the simplified normal range and separation from WHO classifications.');
  const html = buildHearingClinicalReferenceHtml();
  check(hearingThresholdReferenceRows.every(item => html.includes(item.range) && html.includes(item.status)), 'The PDF appendix must include every adult reference band.');
  check(html.includes('개인 결과에 미적용') && html.includes('실제 측정 결과가 아닙니다') && html.includes('전문 청력검사'), 'Report tables must stay educational and distinguish real diagnostic testing.');
  check(hearingClinicalPendingNotice.includes('40단계에서 들려도 정상 범위 여부는 확인할 수 없습니다'), 'The lowest supported stage cannot establish normal hearing.');
  return true;
}
