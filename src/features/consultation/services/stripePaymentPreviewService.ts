import type { ConsultationCategory } from '@/features/consultation/services/expertConsultationService';
import type { ConsultationMinutes, ConsultationMode } from '@/features/consultation/constants/consultation';

export interface StripePaymentEstimate {
  categoryCode: ConsultationCategory['code'];
  categoryName: string;
  mode: ConsultationMode;
  minutes: ConsultationMinutes;
  rate: number;
  amount: number;
  currency: 'KRW';
}

// UI estimate only. No Stripe request, order, card storage or payment is created.
export function getStripePaymentEstimate(category: ConsultationCategory | undefined, mode: ConsultationMode, minutes: ConsultationMinutes): StripePaymentEstimate | null {
  if (!category || !category.is_active || ![10, 20, 30, 50].includes(minutes)) return null;
  const rate = mode === 'chat' ? category.chat_rate_krw : category.video_rate_krw;
  if (!Number.isSafeInteger(rate) || rate < 0 || !Number.isSafeInteger(rate * minutes)) return null;
  return { categoryCode: category.code, categoryName: category.name, mode, minutes, rate, amount: rate * minutes, currency: 'KRW' };
}
