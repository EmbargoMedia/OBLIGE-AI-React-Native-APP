import React, { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getWalletSummary, getWalletEntries, getTimePasses, getPayments, emptyWalletSummary, type WalletSummary, type WalletEntry, type ConsultationTimePass, type ConsultationPayment } from '@/features/consultation/services/consultationBillingService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export type BillingCollection = 'entries' | 'passes' | 'payments';
interface BillingData { userId: string | null; summary: WalletSummary; entries: WalletEntry[]; passes: ConsultationTimePass[]; payments: ConsultationPayment[]; offsets: Record<BillingCollection, number | null>; }
interface BillingValue extends BillingData { loading: boolean; refreshing: boolean; error: string; moreBusy: BillingCollection | null; refresh: () => Promise<void>; loadMore: (kind: BillingCollection) => Promise<void>; }
const emptyData: BillingData = { userId: null, summary: emptyWalletSummary, entries: [], passes: [], payments: [], offsets: { entries: null, passes: null, payments: null } };
export const ConsultationBillingContext = createContext<BillingValue | undefined>(undefined);
export function ConsultationBillingProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const id = user?.id ?? null;
  const [data, setData] = useState<BillingData>(emptyData);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [moreBusy, setMoreBusy] = useState<BillingCollection | null>(null);
  const currentId = useRef(id); currentId.current = id;
  const state = useRef(data); state.current = data;
  const version = useRef(0);
  const mounted = useRef(true);
  const refreshJob = useRef<{ id: string; version: number; promise: Promise<void> } | null>(null);
  const moreLock = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; version.current += 1; }; }, []);
  const refresh = useCallback(async () => {
    if (!id) return;
    if (refreshJob.current?.id === id) return refreshJob.current.promise;
    const requestVersion = ++version.current;
    setError(''); setRefreshing(true); setLoading(state.current.userId !== id);
    const job = (async () => {
      try {
        const [summary, entries, passes, payments] = await Promise.all([getWalletSummary(), getWalletEntries(id), getTimePasses(id), getPayments(id)]);
        if (mounted.current && currentId.current === id && requestVersion === version.current) setData({ userId: id, summary, entries: entries.items, passes: passes.items, payments: payments.items, offsets: { entries: entries.nextOffset, passes: passes.nextOffset, payments: payments.nextOffset } });
      } catch (reason) { if (mounted.current && currentId.current === id && requestVersion === version.current) setError(getErrorMessage(reason)); }
      finally {
        if (mounted.current && currentId.current === id && requestVersion === version.current) { setLoading(false); setRefreshing(false); }
        if (refreshJob.current?.version === requestVersion) refreshJob.current = null;
      }
    })();
    refreshJob.current = { id, version: requestVersion, promise: job };
    return job;
  }, [id]);
  useEffect(() => {
    // Do not invalidate an initial request already started by a focused child page.
    if (id) { void refresh(); return; }
    version.current += 1; refreshJob.current = null;
    setData(emptyData); setError(''); setLoading(false); setRefreshing(false); setMoreBusy(null);
  }, [id, refresh]);
  useEffect(() => { const sub = AppState.addEventListener('change', next => { if (next === 'active') void refresh(); }); return () => sub.remove(); }, [refresh]);
  const loadMore = useCallback(async (kind: BillingCollection) => {
    const offset = state.current.offsets[kind];
    if (!id || state.current.userId !== id || offset === null || moreLock.current || refreshJob.current) return;
    const requestVersion = version.current;
    moreLock.current = true; setMoreBusy(kind); setError('');
    try {
      const page = kind === 'entries' ? await getWalletEntries(id, offset) : kind === 'passes' ? await getTimePasses(id, offset) : await getPayments(id, offset);
      if (mounted.current && currentId.current === id && requestVersion === version.current) setData(previous => {
        const all = [...previous[kind], ...page.items];
        const unique = Array.from(new Map(all.map(item => [item.id, item])).values());
        return { ...previous, [kind]: unique, offsets: { ...previous.offsets, [kind]: page.nextOffset } } as BillingData;
      });
    } catch (reason) { if (mounted.current && currentId.current === id && requestVersion === version.current) setError(getErrorMessage(reason)); }
    finally { moreLock.current = false; if (mounted.current && currentId.current === id) setMoreBusy(null); }
  }, [id]);
  const visible = data.userId === id ? data : emptyData;
  return <ConsultationBillingContext.Provider value={{ ...visible, loading: authLoading || loading || Boolean(id && data.userId !== id && !error), refreshing, error, moreBusy, refresh, loadMore }}>{children}</ConsultationBillingContext.Provider>;
}
