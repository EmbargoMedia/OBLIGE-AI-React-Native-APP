import { ENT_WELLNESS_DISCLAIMER_EN, ENT_WELLNESS_DISCLAIMER_KO } from '@/shared/constants/medicalDisclaimer';
export type ParticipantType = 'infant' | 'teen' | 'adult';
export type HearingStage = 'consent' | 'profile' | 'devices' | 'survey' | 'sound' | 'result';
export type Ear = 'right' | 'left';
export type ToneOutput = Ear | 'both';
export type InfantSoundReaction = 'observed' | 'not_observed' | 'uncertain';
export interface InfantSoundResponse { frequency: number; reaction: InfantSoundReaction; }
export const infantReactionLabels: Record<InfantSoundReaction, string> = { observed: '반응을 관찰했어요', not_observed: '반응을 관찰하지 못했어요', uncertain: '판단하기 어려워요' };
export const infantSoundNotice = '영유아 소리 단계는 보호자가 관찰한 반응을 기록하는 배포 전 기능입니다. 검증된 영유아 청력 선별검사가 아니며 무반응으로 난청을 판단하거나 반응으로 정상 청력을 판단할 수 없습니다. 귀별 청력·역치·위험 등급을 산정하지 않습니다.';
export interface HearingProfile { participant: ParticipantType | ''; name: string; sex: string; year: string; month: string; day: string; email: string; education: string; economy: string; guardianName: string; guardianConfirmed: boolean; }
export interface HearingConsents { purpose: boolean; minimum: boolean; research: boolean; }
export interface HearingDevices { usage: string; intention: string; timing: string; factors: string[]; other: string; target: string; budget: string; }
export interface ToneResponse { ear: Ear; frequency: number; level: number; heard: boolean; }
export interface HearingResult { completedAt: string; profile: HearingProfile; consents: HearingConsents; devices: HearingDevices; answers: Record<string, string>; tones: ToneResponse[]; infantSounds?: InfantSoundResponse[]; }
export const hearingStages: { value: HearingStage; label: string }[] = [{ value: 'consent', label: '동의' }, { value: 'profile', label: '기본정보' }, { value: 'devices', label: '기기 이용' }, { value: 'survey', label: '연령별 설문' }, { value: 'sound', label: '소리 반응' }, { value: 'result', label: '결과' }];
export const participantOptions = [{ value: 'infant', label: '영유아 · 생후 4~71개월' }, { value: 'teen', label: '청소년 · 만 13~18세' }, { value: 'adult', label: '성인·고령자 · 만 19세 이상' }];
export const hearingFrequencies = [500, 1000, 2000, 3000, 4000, 5000, 8000];
export const hearingLevels = [40, 50, 60, 70];
// Relative digital gains paired with bundled assets/audio/*.wav files (matching web reference 40/50/60/70).
export const toneAmplitudes = [0.05, 0.1, 0.18, 0.28];
export const hearingDisclaimer = `${ENT_WELLNESS_DISCLAIMER_KO} ${ENT_WELLNESS_DISCLAIMER_EN} 이 결과는 사용자 응답 기록이며 보정된 순음청력검사나 임상 진단이 아닙니다. 40·50·60·70은 앱의 재생 설정 번호이며 실제 소리 크기나 임상 청력 기준이 아닙니다. 기기·헤드폰·주변 소음·설정에 따라 결과가 달라질 수 있습니다.`;
export const hearingPurposes = [
  '사용자별 청력 설문 결과 관리', '연령 및 인구통계학적 특성에 따른 결과 분석', '청력 문제와 생활환경 간의 상관관계 분석', '보청기 및 청각 보조기기 구매 의향 조사', '향후 개인 맞춤형 청각 건강 정보 제공', '연구 및 서비스 품질 개선을 위한 통계 분석(별도 동의 필요)',
];
export const hearingConsentItems = [
  { key: 'purpose' as const, label: '[필수] 개인정보 수집 및 이용 목적에 동의합니다.' },
  { key: 'minimum' as const, label: '[필수] 청력 및 인지 선별검사 수행에 필요한 최소한의 개인정보 수집에 동의합니다.' },
  { key: 'research' as const, label: '[선택] 비식별 통계정보의 연구 및 서비스 품질 개선 활용에 동의합니다.' },
];
export const educationOptions = ['미취학', '초등학교 재학·졸업', '중학교 재학·졸업', '고등학교 재학·졸업', '전문대학 재학·졸업', '대학교 재학·졸업', '대학원 이상', '기타'];
export const deviceUsageOptions = ['보청기를 사용하고 있습니다.', '소리 증폭기를 사용하고 있습니다.', '보청기와 소리 증폭기를 모두 사용하고 있습니다.', '과거에 사용했으나 현재는 사용하지 않습니다.', '사용 경험이 없습니다.', '잘 모르겠습니다.'];
export const purchaseIntentionOptions = ['구매할 의향이 있습니다.', '구매 전 제품과 가격을 비교하고 싶습니다.', '전문가 상담 후 결정하고 싶습니다.', '현재 구매 계획이 없습니다.', '이미 보청기를 사용하고 있습니다.', '잘 모르겠습니다.', '응답하고 싶지 않습니다.'];
export const purchaseTimingOptions = ['가능한 한 빠른 시일 내', '1~3개월 이내', '3~6개월 이내', '6개월 이후', '아직 결정하지 않았습니다.'];
export const purchaseFactorOptions = ['가격', '음질 및 말소리 명료도', '착용감 및 무게', '디자인 및 외관', '눈에 잘 띄지 않는 형태', '스마트폰 연결 기능', '배터리 수명 및 충전 편의성', '소음 감소 기능', '사용 편의성', '전문가 추천', '사후관리 및 품질보증', '기타', '아직 고려해 본 적이 없습니다.'];
export const purchaseBudgetOptions = ['30만 원 미만', '30만 원 이상~60만 원 미만', '60만 원 이상~100만 원 미만', '100만 원 이상~200만 원 미만', '200만 원 이상', '응답하고 싶지 않습니다.'];
export interface HearingQuestion { id: string; text: string; reverse?: boolean; domain?: string; options?: readonly string[]; note?: string; }
export const hearingResultRoutes = { infant: '/hearing-result-infant', teen: '/hearing-result-teen', adult: '/hearing-result-adult' } as const;
export const hearingResultTitles = { infant: '영유아 · 문진·소리 관찰 통합 결과', teen: '청소년 · 문진·소리 통합 결과', adult: '성인·고령자 · 문진·소리 통합 결과' } as const;
export const infantQuestions: HearingQuestion[] = [
  { id: 'infant-1', text: '아기가 큰 소리에 반응하여 잠에서 깨거나 놀라거나 표정이 변하나요?' },
  { id: 'infant-2', text: '익숙한 목소리를 들으면 아기가 조용해지거나 반응하나요?' },
  { id: 'infant-3', text: '아기가 쿠잉, 옹알이, 높은 음성 등 다양한 소리를 내나요?' },
  { id: 'infant-4', text: '신생아 청력 선별검사를 받았나요?' },
  { id: 'infant-5', text: '출생 후 5일 이상 신생아 집중치료실(NICU)에 입원한 적이 있나요?' },
];
export const teenQuestions: HearingQuestion[] = [
  { id: 'teen-1', text: '전화 통화 중 상대방의 말을 듣거나 이해하는 데 어려움이 있나요?' },
  { id: 'teen-2', text: '두 명 이상의 사람이 동시에 이야기하면 대화를 따라가기 어렵나요?' },
  { id: 'teen-3', text: '가족이나 주변 사람들이 TV, 스마트폰 등의 볼륨이 너무 크다고 말한 적이 있나요?' },
  { id: 'teen-4', text: '다른 사람의 말을 이해하기 위해 더 집중하거나 긴장해야 하나요?' },
  { id: 'teen-5', text: '주변이 시끄러우면 다른 사람의 말을 듣거나 이해하기 어렵나요?' },
  { id: 'teen-6', text: '다른 사람에게 말한 내용을 반복해 달라고 자주 요청하나요?' },
  { id: 'teen-7', text: '다른 사람들이 중얼거리거나 명확하게 말하지 않는다고 느끼나요?' },
  { id: 'teen-8', text: '상대방의 말을 잘못 이해하여 엉뚱한 대답을 한 적이 있나요?' },
  { id: 'teen-9', text: '여성이나 어린이의 목소리를 듣거나 이해하기 어렵나요?' },
  { id: 'teen-10', text: '상대방의 말을 잘못 이해하여 의사소통 문제가 생긴 적이 있나요?' },
  { id: 'teen-11', text: '수업 중 옆자리에 앉은 사람이 조용히 말하는 소리를 들을 수 있나요?', reverse: true },
  { id: 'teen-12', text: '교실 뒤쪽에 앉아도 선생님의 말을 잘 들을 수 있나요?', reverse: true },
  { id: 'teen-13', text: '시끄러운 장소에서도 친구들과의 대화를 이해할 수 있나요?', reverse: true },
];
export const adultDomains = ['사회적·정서적 영향 · 1~6', '청력 저하의 일상생활 영향 · 7~13', '청력 저하에 대한 인식과 대처 · 14~18', '타인의 이해와 의사소통 · 19~23', '보청기 사용 경험 및 인식 · 24~30', '양쪽 귀의 청력 차이 · 31~34', '주파수별 청력 및 귀 질환 이력 · 35~39', '보청기 필요성 인식 · 40~41'];
export const hearingSharePlatforms = [{ value: 'kakao', label: '카카오톡', icon: 'message-circle' }, { value: 'naver', label: '네이버 · 복사 후 열기', icon: 'book-open' }, { value: 'whatsapp', label: 'WhatsApp · 왓츠앱', icon: 'send' }, { value: 'wechat', label: 'WeChat · 위챗', icon: 'message-square' }, { value: 'copy', label: '결과 내용 복사', icon: 'copy' }] as const;
export type HearingSharePlatform = typeof hearingSharePlatforms[number]['value'];
