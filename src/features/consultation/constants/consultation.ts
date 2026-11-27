import type { ProfessionalRole } from '@/features/community/constants/community';
export type ConsultationMode = 'chat' | 'video';
export type ConsultationPaymentMethod = 'prepaid' | 'pass' | 'metered';
export type ConsultationMinutes = 10 | 20 | 30 | 50;
export const consultationMinutes: { value: string; label: string }[] = [10, 20, 30, 50].map(minutes => ({ value: String(minutes), label: `${minutes}분` }));
export const consultationPaymentMethods: { value: ConsultationPaymentMethod; label: string; description: string }[] = [
  { value: 'prepaid', label: '선불 충전', description: '충전 잔액에서 상담 이용료를 차감하는 방식입니다. 충전·차감은 Stripe 결제 연동 단계에서 제공됩니다.' },
  { value: 'pass', label: '시간 상담권', description: '10분 · 20분 · 30분 · 50분 중 상담 시간을 선택합니다. 상담권 구매·사용은 결제 연동 후 가능합니다.' },
  { value: 'metered', label: '분당 과금', description: '상담 종료 시 서버가 확인한 실제 이용 시간으로 정산하는 방식입니다. 시간 측정·정산은 유료 상담 연동 단계에서 제공됩니다.' },
];
// Licensed stock portraits for fictional test profiles, never verified provider photos.
export const doctorSamplePhotos = [
  'https://images.pexels.com/photos/5722163/pexels-photo-5722163.jpeg?auto=compress&cs=tinysrgb&w=800',
  'https://images.pexels.com/photos/37407191/pexels-photo-37407191.jpeg?auto=compress&cs=tinysrgb&w=800',
];
export const consultationDefaults = { payment_method: 'prepaid' as ConsultationPaymentMethod, preferred_minutes: 20 as ConsultationMinutes, confirm_extension: true as const };
export const consultationPhaseNotice = '채팅 상담·화상상담 요청 화면을 미리 볼 수 있습니다. 메시지와 요청은 전송되지 않으며 실제 통화·과금은 발생하지 않습니다. Stripe 결제와 실제 전문가 연결은 추후 연동됩니다.';
export function isConsultationCategory(value: string | undefined): value is ProfessionalRole {
  return ['doctor', 'audiologist', 'speech_therapist', 'psychologist', 'music_therapist', 'art_therapist'].includes(value ?? '');
}
export function consultationModeLabel(mode: ConsultationMode): string { return mode === 'chat' ? '채팅 상담' : '화상상담'; }
export function formatConsultationPrice(amount: number): string { return `${Math.max(0, Math.round(amount)).toLocaleString('ko-KR')}원`; }
