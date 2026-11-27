import { expertBookingConfig, expertBookingTimes, expertBookingWeekdays } from '@/features/consultation/constants/expertBooking';
import type { ConsultationMinutes, ConsultationMode } from '@/features/consultation/constants/consultation';
import type { ConsultationCategory, ConsultationExpert } from '@/features/consultation/services/expertConsultationService';

export interface ExpertBookingDay { value: string; day: string; weekday: string; month: string; label: string; }
export interface ExpertBookingDraft { date: string; time: string; mode: ConsultationMode; minutes: ConsultationMinutes; name: string; }
export interface ExpertBookingQuote { rate: number; subtotal: number; fee: number; total: number; }
export interface ExpertBookingSelection { expert: ConsultationExpert; category?: ConsultationCategory; draft: ExpertBookingDraft; quote: ExpertBookingQuote; }

// UI-only calculations. No API, authentication, payment SDK or storage operations.
const dayMs = 86400000;
const offsetMs = expertBookingConfig.utcOffsetHours * 3600000;
function pad(value: number): string { return String(value).padStart(2, '0'); }
export function createExpertBookingDraft(): ExpertBookingDraft { return { date: '', time: '', mode: 'video', minutes: 20, name: '' }; }
export function getExpertBookingDays(now = Date.now()): ExpertBookingDay[] {
  const local = new Date(now + offsetMs);
  const start = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  return Array.from({ length: expertBookingConfig.dayCount }, (_, index) => {
    const day = new Date(start + index * dayMs);
    const weekday = expertBookingWeekdays[day.getUTCDay()];
    const value = `${day.getUTCFullYear()}-${pad(day.getUTCMonth() + 1)}-${pad(day.getUTCDate())}`;
    return { value, day: pad(day.getUTCDate()), weekday, month: `${day.getUTCMonth() + 1}월`, label: `${day.getUTCFullYear()}년 ${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일 (${weekday})` };
  });
}
export function formatExpertBookingDate(value: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return '날짜를 선택해 주세요';
  return `${date.getUTCFullYear()}년 ${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일 (${expertBookingWeekdays[date.getUTCDay()]})`;
}
export function getExpertBookingQuote(expert: ConsultationExpert | undefined, category: ConsultationCategory | undefined, draft: ExpertBookingDraft): ExpertBookingQuote | null {
  if (!expert || !['chat', 'video'].includes(draft.mode) || ![10, 20, 30, 50].includes(draft.minutes)) return null;
  const rate = draft.mode === 'chat' ? expert.chat_rate_override_krw ?? category?.chat_rate_krw : expert.video_rate_override_krw ?? category?.video_rate_krw;
  if (typeof rate !== 'number' || !Number.isSafeInteger(rate) || rate < 0 || !Number.isSafeInteger(rate * draft.minutes)) return null;
  return { rate, subtotal: rate * draft.minutes, fee: 0, total: rate * draft.minutes };
}
export function isExpertBookingTimeValid(draft: ExpertBookingDraft, now = Date.now()): boolean {
  if (!getExpertBookingDays(now).some(day => day.value === draft.date) || !expertBookingTimes.includes(draft.time)) return false;
  const start = Date.parse(`${draft.date}T${draft.time}:00+09:00`);
  return Number.isFinite(start) && start > now;
}
export function formatExpertBookingTime(draft: ExpertBookingDraft): string {
  if (!expertBookingTimes.includes(draft.time)) return '시간을 선택해 주세요';
  const [hours, minutes] = draft.time.split(':').map(Number);
  const end = hours * 60 + minutes + draft.minutes;
  return `${draft.time}–${pad(Math.floor(end / 60))}:${pad(end % 60)} · 한국 시간`;
}
