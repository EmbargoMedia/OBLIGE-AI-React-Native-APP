import { useCallback, useEffect, useMemo, useState } from 'react';
import { bibleBooks, bibleChapterReferences } from '@/features/soundbooks/constants/bibleReading';

export function useBibleChapterPicker(pageIndex: number) {
  const currentBookIndex = bibleChapterReferences[pageIndex]?.bookIndex ?? 0;
  const [selectedBookIndex, setSelectedBookIndex] = useState(currentBookIndex);
  useEffect(() => { setSelectedBookIndex(currentBookIndex); }, [currentBookIndex]);
  const selectBook = useCallback((index: number) => { if (index >= 0 && index < bibleBooks.length) setSelectedBookIndex(index); }, []);
  const chapters = useMemo(() => bibleChapterReferences.flatMap((reference, index) => reference.bookIndex === selectedBookIndex ? [{ ...reference, pageIndex: index }] : []), [selectedBookIndex]);
  return { books: bibleBooks, selectedBookIndex, selectBook, chapters };
}
