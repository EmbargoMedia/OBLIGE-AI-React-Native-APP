import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { isLocalDataClearing, registerLocalDataDrain } from '@/core/storage/localDataLifecycleService';
import type { SavedCarePlace } from '@/features/care/constants/careFavorites';
import type { CarePlace } from '@/features/care/constants/careLounge';
import { loadCareFavorites, makeCareFavorite, persistCareFavorites, resolveSavedCarePlace } from '@/features/care/services/careFavoritesService';

export function useCareFavoritesState() {
  const { localDataVersion } = useAuth();
  const cleanupVersion = useRef(localDataVersion);
  const [records, setRecords] = useState<SavedCarePlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const readyRef = useRef(false);
  const recordsRef = useRef<SavedCarePlace[]>([]);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback((action: () => Promise<void>): Promise<boolean> => {
    if (isLocalDataClearing()) return Promise.resolve(false);
    if (mounted.current) setPending(count => count + 1);
    const job = queue.current.then(async () => {
      if (mounted.current) setError('');
      try { await action(); return true; }
      catch (reason) {
        if (mounted.current) setError(reason instanceof Error ? reason.message : '기기 즐겨찾기를 저장하지 못했습니다. 다시 시도해 주세요.');
        return false;
      } finally { if (mounted.current) setPending(count => Math.max(0, count - 1)); }
    });
    queue.current = job;
    return job;
  }, []);
  const reload = useCallback(async () => {
    if (mounted.current) setLoading(true);
    await enqueue(async () => {
      const next = await loadCareFavorites();
      recordsRef.current = next;
      readyRef.current = true;
      if (mounted.current) { setRecords(next); setReady(true); }
    });
    if (mounted.current) setLoading(false);
  }, [enqueue]);
  useEffect(() => { mounted.current = true; void reload(); return () => { mounted.current = false; }; }, [reload]);
  useEffect(() => registerLocalDataDrain(async () => { await queue.current; }), []);
  useEffect(() => {
    if (cleanupVersion.current === localDataVersion) return;
    cleanupVersion.current = localDataVersion; recordsRef.current = []; readyRef.current = false;
    setRecords([]); setReady(false); void reload();
  }, [localDataVersion, reload]);
  const toggle = useCallback(async (place: CarePlace): Promise<boolean> => {
    if (!readyRef.current) return false;
    return enqueue(async () => {
      const current = recordsRef.current;
      const next = current.some(item => item.placeId === place.id)
        ? current.filter(item => item.placeId !== place.id)
        : [makeCareFavorite(place), ...current];
      // Commit to the shared state only after storage succeeds. Failed writes retain the previous list.
      await persistCareFavorites(next);
      recordsRef.current = next;
      if (mounted.current) setRecords(next);
    });
  }, [enqueue]);
  const savedIds = useMemo(() => records.map(record => record.placeId), [records]);
  const places = useMemo(() => records.flatMap(record => { const place = resolveSavedCarePlace(record); return place ? [place] : []; }), [records]);
  return { records, savedIds, places, loading, ready, busy: pending > 0, error, reload, toggle };
}
export type CareFavoritesValue = ReturnType<typeof useCareFavoritesState>;
