// Educational reference only. Never map uncalibrated app responses into these bands.
export const hearingOutputExampleNotice = '교정 전에는 기기 단계와 dB HL을 연결할 수 없습니다. 아래 40→40, 50→50, 60→60, 70→70은 사용자 요청 설계 예시이며 이 기기에서 측정·교정된 출력이 아닙니다. 실제 출력은 기기·헤드폰·주파수·좌우 채널·고정 음량별로 검증해야 합니다.';
export const hearingOutputExamples = [
  { id: '40', stage: '40', example: '40 dB HL', reference: '경도 손실 구간' },
  { id: '50', stage: '50', example: '50 dB HL', reference: '중등도 손실 구간' },
  { id: '60', stage: '60', example: '60 dB HL', reference: '중등도~중고도 손실 구간' },
  { id: '70', stage: '70', example: '70 dB HL', reference: '중고도 손실 구간' },
];
export const hearingThresholdReferenceRows = [
  { id: 'normal', range: '0~25', status: '정상' },
  { id: 'mild', range: '26~40', status: '경도 난청' },
  { id: 'moderate', range: '41~55', status: '중등도 난청' },
  { id: 'moderatelySevere', range: '56~70', status: '중고도 난청' },
  { id: 'severe', range: '71~90', status: '고도 난청' },
  { id: 'profound', range: '91 이상', status: '심도 난청' },
];
export const hearingThresholdReferenceNotice = '사용자 요청 성인 청력 스크리닝 참고표입니다. 최종 진단은 전문 청력검사가 필요합니다. 현재 앱의 개인 기록·점수에는 이 구간을 적용하지 않으며 청소년·영유아의 판정 기준으로 사용하지 않습니다.';
export const hearingThresholdSourceNotice = '출처 비교: ASHA의 일반적인 분류(Clark, 1981)는 정상 -10~15, slight 16~25, 경도 26~40, 중등도 41~55, 중고도 56~70, 고도 71~90, 심도 91 이상으로 구분합니다. 위 0~25 정상은 사용자 제공 단순화이며 WHO 최신 분류와 동일하지 않습니다. 60 dB HL은 아래 표상 중고도 구간입니다. 재생 출력이 해당 값이라고 해서 개인 역치가 그 값이라는 뜻은 아닙니다.';
export const hearingThresholdSourceUrl = 'https://www.asha.org/siteassets/ais/ais-type-degree-and-configuration-of-hearing-loss.pdf';
export const hearingClinicalPendingNotice = '개인 청력 상태 · 판정 대기. 실측 교정값과 검증된 역치 측정·문진 채점 절차가 없어 dB HL, 임상 난청 등급 또는 통합 건강 점수를 산출하지 않습니다. 40단계에서 들려도 정상 범위 여부는 확인할 수 없습니다.';
