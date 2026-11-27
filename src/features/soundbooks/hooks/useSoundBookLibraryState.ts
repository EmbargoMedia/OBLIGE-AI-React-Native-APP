import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type SavedSoundBook } from '@/features/soundbooks/constants/soundBooks';
import { findSoundBook, getSoundBookBookmarkEntries, loadSoundBookLibrary, persistSoundBookLibrary, withSoundBookBookmark, withoutSoundBookBookmark } from '@/features/soundbooks/services/soundBookService';
import { removeSoundBookPdf } from '@/features/soundbooks/services/soundBookFileService';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { isLocalDataClearing, registerLocalDataDrain } from '@/core/storage/localDataLifecycleService';

export function useSoundBookLibraryState() {
  const { localDataVersion } = useAuth();
  const cleanupVersion = useRef(localDataVersion);
  const [records, setRecords] = useState<SavedSoundBook[]>([]);
  const [positions, setPositions] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(0);
  const [error, setError] = useState('');
  const mounted = useRef(false);
  const readyRef = useRef(false);
  const recordsRef = useRef<SavedSoundBook[]>([]);
  const positionsRef = useRef<Record<string, number>>({});
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const enqueue = useCallback((action: () => Promise<void>): Promise<boolean> => {
    if (isLocalDataClearing()) return Promise.resolve(false);
    if (mounted.current) setPending(count => count + 1);
    const job = queue.current.then(async () => {
      if (mounted.current) setError('');
      try { await action(); return true; }
      catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : '라이브러리를 저장하지 못했습니다. 다시 시도해 주세요.'); return false; }
      finally { if (mounted.current) setPending(count => Math.max(0, count - 1)); }
    });
    queue.current = job;
    return job;
  }, []);
  const reload = useCallback(async () => {
    if (mounted.current) setLoading(true);
    await enqueue(async () => {
      const saved = await loadSoundBookLibrary();
      recordsRef.current = saved;
      const restored: Record<string, number> = { ...positionsRef.current };
      saved.forEach(record => { if (restored[record.bookId] === undefined) restored[record.bookId] = record.pageIndex; });
      positionsRef.current = restored; readyRef.current = true;
      if (mounted.current) { setRecords(saved); setPositions(restored); setReady(true); }
    });
    if (mounted.current) setLoading(false);
  }, [enqueue]);
  useEffect(() => { mounted.current = true; void reload(); return () => { mounted.current = false; }; }, [reload]);
  useEffect(() => registerLocalDataDrain(async () => { await queue.current; }), []);
  useEffect(() => {
    if (cleanupVersion.current === localDataVersion) return;
    cleanupVersion.current = localDataVersion;
    recordsRef.current = []; positionsRef.current = {}; readyRef.current = false;
    setRecords([]); setPositions({}); setReady(false); void reload();
  }, [localDataVersion, reload]);
  const saveBook = useCallback(async (bookId: string): Promise<boolean> => {
    if (!readyRef.current) { setError('라이브러리를 불러온 다음 다시 저장해 주세요.'); return false; }
    return enqueue(async () => {
      const book = findSoundBook(bookId);
      if (!book) throw new Error('선택한 책을 찾을 수 없습니다.');
      if (recordsRef.current.some(record => record.bookId === bookId)) return;
      // Library and bookmarks save metadata immediately; PDFs are generated only on export.
      const next = [{ bookId, savedAt: new Date().toISOString(), pageIndex: positionsRef.current[bookId] ?? 0, bookmarks: [] }, ...recordsRef.current];
      await persistSoundBookLibrary(next);
      recordsRef.current = next;
      if (mounted.current) setRecords(next);
    });
  }, [enqueue]);
  const removeBook = useCallback(async (bookId: string): Promise<boolean> => {
    if (!readyRef.current) return false;
    return enqueue(async () => {
      const next = recordsRef.current.filter(record => record.bookId !== bookId);
      await persistSoundBookLibrary(next); recordsRef.current = next;
      const remainingPositions = { ...positionsRef.current };
      delete remainingPositions[bookId];
      positionsRef.current = remainingPositions;
      if (mounted.current) { setRecords(next); setPositions(remainingPositions); }
      const book = findSoundBook(bookId);
      if (book) { try { await removeSoundBookPdf(book); } catch { /* Metadata deletion succeeded. Any orphaned app file can be overwritten on next save. */ } }
    });
  }, [enqueue]);
  const setPage = useCallback((bookId: string, index: number) => {
    const book = findSoundBook(bookId);
    if (!book || !Number.isInteger(index)) return;
    const pageIndex = Math.max(0, Math.min(book.pages.length - 1, index));
    positionsRef.current = { ...positionsRef.current, [bookId]: pageIndex };
    setPositions(positionsRef.current);
    if (!readyRef.current || !recordsRef.current.some(record => record.bookId === bookId)) return;
    void enqueue(async () => {
      const next = recordsRef.current.map(record => record.bookId === bookId ? { ...record, pageIndex: positionsRef.current[bookId] ?? pageIndex } : record);
      await persistSoundBookLibrary(next); recordsRef.current = next;
      if (mounted.current) setRecords(next);
    });
  }, [enqueue]);
  const addBookmark = useCallback(async (bookId: string, pageIndex: number): Promise<boolean> => {
    if (!readyRef.current) { setError('서재를 불러온 다음 책갈피를 저장해 주세요.'); return false; }
    return enqueue(async () => {
      const next = withSoundBookBookmark(recordsRef.current, bookId, pageIndex);
      await persistSoundBookLibrary(next);
      recordsRef.current = next;
      positionsRef.current = { ...positionsRef.current, [bookId]: pageIndex };
      if (mounted.current) { setRecords(next); setPositions(positionsRef.current); }
    });
  }, [enqueue]);
  const removeBookmark = useCallback(async (bookId: string, pageIndex: number): Promise<boolean> => {
    if (!readyRef.current) return false;
    return enqueue(async () => {
      const next = withoutSoundBookBookmark(recordsRef.current, bookId, pageIndex);
      await persistSoundBookLibrary(next);
      recordsRef.current = next;
      if (mounted.current) setRecords(next);
    });
  }, [enqueue]);
  const savedIds = useMemo(() => records.map(record => record.bookId), [records]);
  const bookmarks = useMemo(() => getSoundBookBookmarkEntries(records), [records]);
  return { records, savedIds, positions, bookmarks, loading, ready, busy: pending > 0, error, reload, saveBook, removeBook, setPage, addBookmark, removeBookmark };
}
export type SoundBookLibraryValue = ReturnType<typeof useSoundBookLibraryState>;
