import { bibleBooks, bibleBookId, bibleReadingBook } from '@/features/soundbooks/constants/bibleReading';
import { soundBookFormats } from '@/features/soundbooks/constants/soundBooks';
import { buildBibleReadingBook, validateBibleText } from '@/features/soundbooks/services/bibleReadingService';
import { buildBibleVerseSearchIndex, isBibleVerseDestination, normalizeBibleVerseQuery, searchBibleVerses } from '@/features/soundbooks/services/bibleVerseSearchService';
import { filterSoundBooks } from '@/features/soundbooks/services/soundBookService';
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
export function runBibleVerseSearchChecks(): void {
  // Transport-only test strings; never rendered as Bible content.
  const fixture = bibleBooks.map(book => ({ chapters: Array.from({ length: book.chapters }, () => ['SEARCH FIXTURE FIRST', 'SEARCH FIXTURE SECOND', 'SEARCH FIXTURE THIRD']) }));
  const book = buildBibleReadingBook(validateBibleText(fixture));
  const index = buildBibleVerseSearchIndex(book);
  check(index.length === 1189 * 3, 'Every downloaded verse needs its own search entry.');
  check(buildBibleVerseSearchIndex(bibleReadingBook).length === 0, 'An unloaded manifest must never be searchable.');
  check(buildBibleVerseSearchIndex(undefined).length === 0, 'Missing content must not crash.');
  check(buildBibleVerseSearchIndex({ ...book, id: 'other-book' }).length === 0, 'Ordinary books must not be indexed as scripture.');
  check(index[0].reference === '창세기 1장 1절' && index[0].text === fixture[0].chapters[0][0], 'Display prefixes must not modify original verse text.');
  check(searchBibleVerses(index, '').length === 0 && searchBibleVerses(index, '  ').length === 0, 'Empty search must not dump the full scripture.');
  check(searchBibleVerses(index, 'search fixture second').length === 1189, 'Text searches must include all matching verses, not an arbitrary result cap.');
  check(searchBibleVerses(index, 'SEARCH   FIXTURE SECOND').length === 1189, 'Whitespace and case normalization must work.');
  check(normalizeBibleVerseQuery(' A \n B ') === 'ab', 'Whitespace normalization must include newlines.');
  const byReference = searchBibleVerses(index, '요한복음 3:2');
  check(byReference.length === 1 && byReference[0].bookName === '요한복음' && byReference[0].chapter === 3 && byReference[0].verse === 2, 'Book chapter colon verse input must resolve exactly.');
  check(searchBibleVerses(index, '요한복음 3장 2절')[0]?.key === byReference[0].key, 'Korean chapter/verse notation must resolve to the same verse.');
  check(searchBibleVerses(index, '창세기 1:99').length === 0, 'Nonexistent verses must not move to a different verse.');
  check(searchBibleVerses(index, 'MISSING SEARCH FIXTURE').length === 0, 'Unknown content must return an honest empty result.');
  const last = searchBibleVerses(index, '요한계시록 22:3')[0];
  check(last.pageIndex === 1188 && last.verseIndex === 2 && isBibleVerseDestination(book, last), 'Final-chapter results need exact zero-based chapter and verse destinations.');
  check(!isBibleVerseDestination(book, { ...last, pageIndex: -1 }) && !isBibleVerseDestination(book, { ...last, verseIndex: 999 }), 'Out-of-bounds destinations must be rejected.');
  check(soundBookFormats.map(item => item.label).join('|') === '모든 책|일반 도서|음악과 읽기|성경 읽기', 'Bible reading must appear beside the existing format options.');
  check(filterSoundBooks('all', '', undefined, 'bible').length === 1 && filterSoundBooks('all', '', undefined, 'bible')[0].id === bibleBookId, 'Bible format must show only the Bible.');
  check(filterSoundBooks('science', '', undefined, 'bible').length === 0, 'Bible format must still respect subject filters.');
  check(filterSoundBooks('all', '', [], 'bible').length === 0, 'Bible format must still respect the saved library.');
}
