import { useMemo } from 'react';
import type { ToneResponse } from '@/features/hearing/constants/hearingTest';
import { getHearingEarSummaries } from '@/features/hearing/services/hearingSoundRecordService';

export function useHearingSoundProgress(tones: ToneResponse[]) {
  return useMemo(() => {
    const ears = getHearingEarSummaries(tones);
    const completed = ears.reduce((count, ear) => count + ear.completed, 0);
    const total = ears.reduce((count, ear) => count + ear.total, 0);
    return { ears, completed, total, percentage: Math.round(completed / Math.max(1, total) * 100) };
  }, [tones]);
}
