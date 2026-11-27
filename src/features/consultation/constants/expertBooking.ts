import type { ConsultationMode } from '@/features/consultation/constants/consultation';

export const expertBookingConfig = { dayCount: 28, daysPerPage: 7, timezone: 'Asia/Seoul', utcOffsetHours: 9 };
export const expertBookingTimes = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];
export const expertBookingModes: { value: ConsultationMode; label: string }[] = [{ value: 'chat', label: '채팅 상담' }, { value: 'video', label: '화상상담' }];
export const expertBookingDurations = [{ value: '10', label: '10분' }, { value: '20', label: '20분' }, { value: '30', label: '30분' }, { value: '50', label: '50분' }];
export const expertBookingNotice = '예약·Stripe 결제 UI 미리보기입니다. 일정은 예시이며 실제 예약, 결제, 전문가 알림은 발생하지 않습니다.';
export const expertBookingWeekdays = ['일', '월', '화', '수', '목', '금', '토'];
