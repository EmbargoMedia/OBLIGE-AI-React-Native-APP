import { useMemo } from 'react';
import { formatHearingUsageDate } from '@/features/hearing/services/hearingUsageService';
import type { useHearingUsageState } from '@/features/hearing/hooks/useHearingUsageState';
export function useHearingUsageView(usage: ReturnType<typeof useHearingUsageState>) {
  return useMemo(() => ({
    countLabel: `이번 달 · ${usage.status?.monthCount ?? 0}회 이용`,
    nextWeekLabel: usage.status ? formatHearingUsageDate(usage.status.nextWeekAt) : '',
    nextMonthLabel: usage.status ? formatHearingUsageDate(usage.status.nextMonthAt) : '',
    title: usage.status?.requiresMembership ? '한 달에 4회째부터 멤버 서비스' : '이번 주 청력테스트 이용 완료',
  }), [usage.status]);
}
