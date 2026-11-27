import { expertBookingConfig } from '@/features/consultation/constants/expertBooking';
import { createExpertBookingDraft, formatExpertBookingDate, formatExpertBookingTime, getExpertBookingDays, getExpertBookingQuote, isExpertBookingTimeValid } from '@/features/consultation/services/expertBookingPreviewService';
import type { ConsultationCategory, ConsultationExpert } from '@/features/consultation/services/expertConsultationService';
import type { ProfessionalRole } from '@/features/community/constants/community';
function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
// Pure checks only; no API, Stripe SDK, storage, real bookings or user creation.
export function runExpertBookingPreviewChecks(): boolean {
  const now = Date.parse('2026-11-19T00:30:00Z'); // 09:30 in Seoul
  const days = getExpertBookingDays(now);
  check(days.length === expertBookingConfig.dayCount && new Set(days.map(day => day.value)).size === days.length, 'Offer 28 unique local date choices.');
  check(days[0].value === '2026-11-19' && days[0].weekday === '목', 'Date labels must use Korean time and weekdays.');
  check(getExpertBookingDays(Date.parse('2026-11-19T16:00:00Z'))[0].value === '2026-11-20', 'Advance at Seoul midnight rather than device midnight.');
  check(getExpertBookingDays(Date.parse('2026-12-31T16:00:00Z'))[0].value === '2027-01-01', 'Handle year boundaries.');
  check(formatExpertBookingDate('2026-02-30') === '날짜를 선택해 주세요', 'Reject impossible dates.');
  const draft = { ...createExpertBookingDraft(), date: '2026-11-19', time: '10:00' };
  check(isExpertBookingTimeValid(draft, now), 'Future same-day slots are allowed.');
  check(!isExpertBookingTimeValid({ ...draft, time: '09:00' }, now), 'Past same-day slots cannot be selected.');
  check(!isExpertBookingTimeValid({ ...draft, date: '2026-11-18' }, now), 'Past dates cannot continue.');
  check(!isExpertBookingTimeValid({ ...draft, time: '10:30' }, now), 'Only displayed sample slots are accepted.');
  check(!isExpertBookingTimeValid(createExpertBookingDraft(), now), 'Require explicit date and time choices.');
  check(formatExpertBookingTime({ ...draft, minutes: 50 }) === '10:00–10:50 · 한국 시간', 'Show correct end time.');
  const roles: ProfessionalRole[] = ['doctor', 'audiologist', 'speech_therapist', 'psychologist', 'music_therapist', 'art_therapist'];
  for (const role of roles) {
    const expert: ConsultationExpert = { id: `preview-${role}`, slug: role, category_code: role, member_id: null, display_name: '테스트용 프로필', avatar_url: null, specialty: '', experience_years: 0, career_details: '', qualifications: '', introduction: '', rating: null, rating_count: 0, chat_rate_override_krw: null, video_rate_override_krw: null, availability: 'offline', is_test: true, verified_at: null };
    const category: ConsultationCategory = { code: role, name: role, chat_rate_krw: 1000, video_rate_krw: 2000, sort_order: 0, is_active: true };
    check(getExpertBookingQuote(expert, category, draft)?.total === 40000, 'All six expert fields support the same booking UI.');
    check(getExpertBookingQuote(expert, category, { ...draft, mode: 'chat', minutes: 10 })?.total === 10000, 'Mode and duration change the estimate.');
    check(getExpertBookingQuote({ ...expert, video_rate_override_krw: 3000 }, category, draft)?.total === 60000, 'Honor the existing expert rate override.');
    check(getExpertBookingQuote(expert, undefined, draft) === null, 'Do not invent missing rates.');
    check(getExpertBookingQuote({ ...expert, video_rate_override_krw: -1 }, category, draft) === null, 'Reject negative prices.');
    check(getExpertBookingQuote({ ...expert, video_rate_override_krw: Number.NaN }, category, draft) === null, 'Reject invalid numeric prices.');
    check(getExpertBookingQuote(expert, category, draft)?.fee === 0, 'Do not invent an administration fee.');
  }
  return true;
}
