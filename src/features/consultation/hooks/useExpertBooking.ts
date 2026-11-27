import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useExpertBookingPreview } from '@/features/consultation/hooks/useExpertBookingPreview';
import { expertBookingConfig, expertBookingTimes } from '@/features/consultation/constants/expertBooking';
import type { ConsultationMinutes, ConsultationMode } from '@/features/consultation/constants/consultation';
import { createExpertBookingDraft, formatExpertBookingDate, formatExpertBookingTime, getExpertBookingDays, getExpertBookingQuote, isExpertBookingTimeValid } from '@/features/consultation/services/expertBookingPreviewService';
import type { ConsultationCategory, ConsultationExpert } from '@/features/consultation/services/expertConsultationService';

export function useExpertBooking(expert?: ConsultationExpert, category?: ConsultationCategory) {
  const preview = useExpertBookingPreview();
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  useEffect(() => { setPage(0); setError(''); }, [expert?.id]);
  const draft = useMemo(() => expert ? preview.drafts[expert.id] ?? createExpertBookingDraft() : createExpertBookingDraft(), [preview.drafts, expert?.id]);
  const days = useMemo(() => getExpertBookingDays(now), [now]);
  const visibleDays = days.slice(page * expertBookingConfig.daysPerPage, (page + 1) * expertBookingConfig.daysPerPage);
  const quote = useMemo(() => getExpertBookingQuote(expert, category, draft), [expert, category, draft]);
  const timeOptions = useMemo(() => expertBookingTimes.map(time => ({ value: time, disabled: !draft.date || !isExpertBookingTimeValid({ ...draft, time }, now) })), [draft, now]);
  const setDate = useCallback((date: string) => { if (expert) { preview.updateDraft(expert.id, { date, time: '' }); setError(''); } }, [expert, preview.updateDraft]);
  const setTime = useCallback((time: string) => { if (expert && isExpertBookingTimeValid({ ...draft, time })) { preview.updateDraft(expert.id, { time }); setError(''); } }, [expert, draft, preview.updateDraft]);
  const setMode = useCallback((mode: ConsultationMode) => { if (expert) preview.updateDraft(expert.id, { mode }); }, [expert, preview.updateDraft]);
  const setMinutes = useCallback((value: string) => { const minutes = Number(value); if (expert && [10, 20, 30, 50].includes(minutes)) preview.updateDraft(expert.id, { minutes: minutes as ConsultationMinutes }); }, [expert, preview.updateDraft]);
  const previousPage = useCallback(() => setPage(value => Math.max(0, value - 1)), []);
  const nextPage = useCallback(() => setPage(value => Math.min(Math.ceil(expertBookingConfig.dayCount / expertBookingConfig.daysPerPage) - 1, value + 1)), []);
  const review = useCallback(() => {
    if (!expert || !preview.selectExpert(expert, category, draft)) { setError('미래 날짜·시간과 요금을 확인한 뒤 다시 선택해 주세요.'); return; }
    setError(''); router.push({ pathname: '/expert-booking-confirm', params: { id: expert.id } });
  }, [expert, category, draft, preview.selectExpert, router]);
  return { draft, visibleDays, timeOptions, quote, error, page, canNext: (page + 1) * expertBookingConfig.daysPerPage < days.length, canPrevious: page > 0, dateLabel: formatExpertBookingDate(draft.date), timeLabel: formatExpertBookingTime(draft), rangeLabel: visibleDays.length ? `${visibleDays[0].month} ${visibleDays[0].day}일 – ${visibleDays[visibleDays.length - 1].month} ${visibleDays[visibleDays.length - 1].day}일` : '', canReview: Boolean(quote && isExpertBookingTimeValid(draft, now)), setDate, setTime, setMode, setMinutes, previousPage, nextPage, review };
}
export type ExpertBookingView = ReturnType<typeof useExpertBooking>;
