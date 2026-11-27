import { useCallback, useEffect, useState } from 'react';
import { bibleBookId } from '@/features/soundbooks/constants/bibleReading';
import type { SoundBook } from '@/features/soundbooks/constants/soundBooks';
import { findSoundBook } from '@/features/soundbooks/services/soundBookService';
import { loadBibleReadingBook } from '@/features/soundbooks/services/bibleReadingService';

export function useSoundBookContent(id: string) {
  const catalogBook = findSoundBook(id);
  const isBible = id === bibleBookId;
  const [loadedBook, setLoadedBook] = useState<SoundBook | null>(null);
  const [loading, setLoading] = useState(isBible);
  const [error, setError] = useState('');
  const [cacheWarning, setCacheWarning] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setError(''); setCacheWarning(''); setLoadedBook(null); setLoading(isBible);
    if (isBible) {
      void loadBibleReadingBook().then(result => {
        if (active) { setLoadedBook(result.book); setCacheWarning(result.cacheWarning); }
      }).catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : '성경 본문을 불러오지 못했습니다.');
      }).finally(() => { if (active) setLoading(false); });
    }
    return () => { active = false; };
  }, [id, isBible, attempt]);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  const book = isBible ? loadedBook?.id === id ? loadedBook : catalogBook : catalogBook;
  return { book, isBible, loading: isBible && (!loadedBook || loadedBook.id !== id) && (loading || !error), error, cacheWarning, retry };
}
