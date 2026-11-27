// User-supplied product UX bands only. No validated scoring algorithm or clinical cutoffs.
export const hearingScoreDesignRows = [
  { id: '90-100', range: '90~100', status: '정상', result: '양호' },
  { id: '80-89', range: '80~89', status: '정상 범위 내 변화', result: '양호' },
  { id: '60-79', range: '60~79', status: '경도 위험', result: '주의' },
  { id: '40-59', range: '40~59', status: '중등도 위험', result: '관리 필요' },
  { id: '20-39', range: '20~39', status: '고위험', result: '전문검사 권장' },
  { id: '0-19', range: '0~19', status: '매우 높은 위험', result: '전문검사 필요' },
] as const;
export const hearingScoreDesignNotice = '이 점수 구간과 상태 명칭은 사용자가 제시한 제품용 UX 설계안입니다. 실제 소리 크기나 임상 난청 등급과 직접 동일시할 수 없으며, 개인의 정상 여부나 위험도를 판정하지 않습니다.';
export const hearingScoreValidationNotice = '검증된 청력역치 및 검사 신뢰도 데이터를 이용해 점수화 알고리즘을 별도로 검증해야 합니다. 현재 개인 청력 점수와 해당 구간은 산정하지 않습니다. 기록 완료율·들림 응답 비율을 청력 점수로 바꾸거나 이 표에 적용하지 않습니다.';
export const hearingScorePendingLabel = '개인 청력 점수 · 산정 대기';
export const hearingScorePendingDetail = '점수화 알고리즘 검증 전 · 개인 스크리닝 상태 미분류. 아래 결과는 실제 문진·소리 응답 기록입니다.';
