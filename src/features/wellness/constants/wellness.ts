import { happinessScoreNotice } from '@/features/wellness/constants/wellnessScore';
// Soul: Oblige members privately connect listening and daily habits, feeling calm, informed and in control.
// Context: a personal wellness journal. Hooks: separate screening evidence and editable daily goals.
// Material: matte layered Stage. Signatures: black-purple gradients, hotel photography, champagne hairlines.
export const wellnessConsentVersion = '2026-11-17-health-records-v1';
export const wellnessStorageNotice = '선택한 문진·소리 응답, 걸음 수와 수면시간을 본인 계정의 비공개 Supabase 건강 기록에 저장합니다. 이름·생년월일·이메일·구매 의향은 검사 기록에 포함하지 않습니다. 앱 종료 후에도 유지되며 각 기록을 직접 삭제할 수 있습니다. 동의를 철회해도 기존 기록은 자동 삭제되지 않습니다. 연구·외부 전송·이메일 발송에는 사용하지 않습니다.';
export const wellnessScoreNotice = `검사 완료율은 건강 점수가 아닙니다. ${happinessScoreNotice}`;
export const cognitionSetupNotice = '시계 그리기·단어 회상·4개 패턴 문제·시각적 지연 기억을 서로 구분하여 기록합니다. 비표준 디지털 활동으로, Mini-Cog 합계와 인지 위험도는 산정하지 않습니다. 시계는 전문가 검토 전이며 패턴·시각 기억은 Mini-Cog에 합산하지 않습니다.';
export const basicFeatures = [
  '청력 기본 선별검사 · 월 4회, 주 1회', '인지기능 선별검사 · 월 4회, 주 1회',
  'Mini-Cog 결과 및 개별 점수 확인 · 표준 점수 준비 중', '시계 그리기 및 패턴 매칭 결과', '기본 청각 건강 결과 · 기본 행복건강점수',
  '걸음 수 기록 및 기본 통계', '건강 앱 수면 기록 연동', 'AI 웰빙 사운드 · 기본 콘텐츠',
  '오디오북 컬렉션 · 읽기 및 내 서재', '커뮤니티 이용 · 검사 결과 기본 요약',
];
export const premiumFeatures = [
  '무료 기능 전체 포함', '청력·인지 상세 분석 및 추세 비교', '건강점수 상세 대시보드 · 과거 검사 전체 기록',
  '청각·인지 복합 분석 · 건강 리포트 PDF', '걸음 수 및 수면 상세 통계', '수면 알람·집중 모드 고급 설정',
  'AI 웰빙 사운드 전체 컬렉션', '프리미엄 음악·독서 컬렉션', '기본 기기 라이브러리 포함 · 독서 고급 기능 준비 중',
  '월간 건강 리포트 · 맞춤형 재검사 알림', '전문가 무료상담 · 월 1회', '이메일 건강 리포트 수신',
];
export const membershipRolloutNotice = '상품 구성 안내 · Premium 판매 준비 중. 결제·구독 권한·무료 상담 제공은 아직 연결되지 않았습니다. 시계·단어 회상·패턴·시각 기억은 비표준 디지털 활동 기록으로 이용할 수 있으며, 청력·인지 응답으로 자체 참고 점수를 표시하며, 표준 Mini-Cog 합계·임상 점수·프리미엄 독서·알람·자동 이메일은 준비 중입니다. 오디오북 컬렉션의 읽기·PDF 내보내기와 내 서재는 지금 이용할 수 있습니다. 배포 전 청력검사 횟수 제한은 기존대로 해제되어 있고 기존 PDF 기능은 유지됩니다.';
