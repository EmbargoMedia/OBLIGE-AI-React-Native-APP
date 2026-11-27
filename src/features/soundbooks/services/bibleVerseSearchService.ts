import { bibleBookId, bibleBooks, bibleChapterReferences } from '@/features/soundbooks/constants/bibleReading';
import type { SoundBook } from '@/features/soundbooks/constants/soundBooks';

export interface BibleVerseResult {
  key: string;
  bookName: string;
  chapter: number;
  verse: number;
  pageIndex: number;
  verseIndex: number;
  reference: string;
  text: string;
}
export interface BibleVerseSearchEntry extends BibleVerseResult { searchText: string; }
export function normalizeBibleVerseQuery(value: string): string {
  return value.toLocaleLowerCase().replace(/\s+/g, '');
}
// Only resolved, already downloaded reading content is indexed. No network,
// database, AI or storage operation is performed by any search function.
export function buildBibleVerseSearchIndex(book: SoundBook | undefined): BibleVerseSearchEntry[] {
  if (book?.id !== bibleBookId || book.pages.length !== bibleChapterReferences.length || book.pages.some(page => page.paragraphs.length === 0)) return [];
  return book.pages.flatMap((page, pageIndex) => {
    const chapterReference = bibleChapterReferences[pageIndex];
    const bookName = bibleBooks[chapterReference.bookIndex].name;
    const chapter = chapterReference.chapterIndex + 1;
    return page.paragraphs.map((paragraph, verseIndex) => {
      const text = paragraph.replace(/^\d+\s{2}/, '');
      const verse = verseIndex + 1;
      const reference = `${bookName} ${chapter}장 ${verse}절`;
      return { key: `${pageIndex}:${verseIndex}`, bookName, chapter, verse, pageIndex, verseIndex, reference, text, searchText: normalizeBibleVerseQuery(text) };
    });
  });
}
export function searchBibleVerses(index: BibleVerseSearchEntry[], query: string): BibleVerseSearchEntry[] {
  const normalized = normalizeBibleVerseQuery(query);
  if (!normalized) return [];
  const reference = normalized.match(/^([가-힣]+)(\d+)(?:장|[:：])(\d+)절?$/);
  if (reference) {
    const [, bookName, chapter, verse] = reference;
    return index.filter(item => item.bookName === bookName && item.chapter === Number(chapter) && item.verse === Number(verse));
  }
  return index.filter(item => item.searchText.includes(normalized) || normalizeBibleVerseQuery(item.reference).includes(normalized));
}
export function isBibleVerseDestination(book: SoundBook | undefined, result: BibleVerseResult): boolean {
  return book?.id === bibleBookId && Number.isInteger(result.pageIndex) && Number.isInteger(result.verseIndex)
    && result.pageIndex >= 0 && result.verseIndex >= 0
    && Boolean(book.pages[result.pageIndex]?.paragraphs[result.verseIndex]);
}
