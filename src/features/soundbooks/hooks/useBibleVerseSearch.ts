import { useCallback, useEffect, useMemo, useState } from 'react';
import { Keyboard } from 'react-native';
import type { SoundBook } from '@/features/soundbooks/constants/soundBooks';
import { buildBibleVerseSearchIndex, searchBibleVerses, type BibleVerseResult, type BibleVerseSearchEntry } from '@/features/soundbooks/services/bibleVerseSearchService';

const batchSize = 40;
export function useBibleVerseSearch(book: SoundBook | undefined, loading: boolean, onSelect: (result: BibleVerseResult) => void) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BibleVerseSearchEntry[]>([]);
  const [searching, setSearching] = useState(false);
  const [limit, setLimit] = useState(batchSize);
  const index = useMemo(() => loading ? [] : buildBibleVerseSearchIndex(book), [book, loading]);
  const ready = index.length > 0;
  useEffect(() => {
    setResults([]); setLimit(batchSize);
    if (!query.trim() || !ready) { setSearching(false); return; }
    setSearching(true);
    const timer = setTimeout(() => { setResults(searchBibleVerses(index, query)); setSearching(false); }, 200);
    return () => clearTimeout(timer);
  }, [index, ready, query]);
  const changeQuery = useCallback((value: string) => { setQuery(value); setResults([]); setSearching(Boolean(value.trim()) && ready); setLimit(batchSize); }, [ready]);
  const clear = useCallback(() => changeQuery(''), [changeQuery]);
  const visibleResults = useMemo(() => results.slice(0, limit), [results, limit]);
  const loadMore = useCallback(() => setLimit(value => results.length > value ? Math.min(results.length, value + batchSize) : value), [results.length]);
  const select = useCallback((result: BibleVerseResult) => { Keyboard.dismiss(); onSelect(result); }, [onSelect]);
  return { query, changeQuery, clear, searching, ready, results: visibleResults, total: results.length, hasMore: results.length > limit, loadMore, select };
}
