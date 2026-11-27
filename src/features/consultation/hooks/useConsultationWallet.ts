import { useCallback, useMemo, useState } from 'react';
import { useBillingNavigation } from '@/features/consultation/hooks/useBillingNavigation';
import type { ConsultationTimePass, WalletEntry } from '@/features/consultation/services/consultationBillingService';
export type WalletListItem = { kind: 'pass'; value: ConsultationTimePass } | { kind: 'entry'; value: WalletEntry };
export function useConsultationWallet() {
  const billing = useBillingNavigation(true);
  const [tab, setTab] = useState<'passes' | 'entries'>('passes');
  const items = useMemo<WalletListItem[]>(() => tab === 'passes' ? billing.passes.map(value => ({ kind: 'pass', value })) : billing.entries.map(value => ({ kind: 'entry', value })), [tab, billing.passes, billing.entries]);
  const loadMore = useCallback(() => billing.loadMore(tab), [billing.loadMore, tab]);
  return { ...billing, items, tab, setTab, loadMore, hasMore: billing.offsets[tab] !== null, loadingMore: billing.moreBusy === tab };
}
