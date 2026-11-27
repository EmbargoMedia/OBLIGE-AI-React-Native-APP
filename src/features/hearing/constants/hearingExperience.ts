import type { HearingStage } from '@/features/hearing/constants/hearingTest';
// Private wellness suite: quiet matte layers, white editorial type and one task per page.
export const hearingStageRoutes: Record<Exclude<HearingStage, 'result'>, '/hearing-test' | '/hearing-profile' | '/hearing-devices' | '/hearing-questionnaire' | '/hearing-sound-test'> = {
  consent: '/hearing-test', profile: '/hearing-profile', devices: '/hearing-devices', survey: '/hearing-questionnaire', sound: '/hearing-sound-test',
};
export type HearingResultSection = 'summary' | 'details' | 'delivery';
export const hearingRecordScoreNotice = '기록 점수는 문진과 소리 항목의 완료 정도입니다. 100점도 정상 청력이나 낮은 위험을 의미하지 않으며 WHO 청력 점수·의료적 진단이 아닙니다.';
export const hearingRecordScoreFormula = '기록 점수 = (유효 문진 응답 + 완료한 소리 항목) ÷ 전체 문진·소리 항목 × 100, 정수 반올림. 답변의 좋고 나쁨이나 기기 재생 단계에 가중치를 주지 않습니다.';
export const hearingWhoNotice = 'WHO의 청력 손실 분류는 표준 교정된 청력검사와 더 잘 듣는 귀의 500·1,000·2,000·4,000Hz 평균 청력역치 등을 기준으로 합니다. 현재 앱의 문진과 재생 설정 응답으로 이 기준을 산출할 수 없습니다. 아래 기록 점수는 WHO 기준 점수나 WHO가 승인한 검사가 아닙니다.';
export const hearingWhoSource = 'WHO, World report on hearing (2021). 청력 관리·전문검사 안내를 위한 참고 자료이며 앱의 점수 알고리즘 출처가 아닙니다.';
export const hearingWhoUrl = 'https://www.who.int/publications/i/item/9789240020481';
export const hearingEmailSetupNotice = '이메일 결과 발송은 회원의 별도 발송 동의와 이메일 인증 완료 시 Supabase Edge Function(SMTP)을 통해 인증된 본인 계정 이메일로만 발송됩니다. 미동의 상태이거나 제3자 이메일로는 발송하지 않습니다.';
