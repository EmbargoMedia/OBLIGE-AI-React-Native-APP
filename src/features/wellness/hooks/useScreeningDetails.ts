import { useMemo } from 'react';
import type { ScreeningRecord } from '@/features/wellness/services/wellnessService';
import { getScreeningDetailRows } from '@/features/wellness/services/screeningHistoryService';
export function useScreeningDetails(record: ScreeningRecord) { return useMemo(() => getScreeningDetailRows(record), [record]); }
