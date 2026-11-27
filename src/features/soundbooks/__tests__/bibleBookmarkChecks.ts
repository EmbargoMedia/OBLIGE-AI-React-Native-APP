import { bibleBookId, bibleBooks, bibleChapterReferences, bibleReadingBook, bibleAttribution } from '@/features/soundbooks/constants/bibleReading';
import { soundBooks } from '@/features/soundbooks/constants/soundBooks';
import { buildBibleReadingBook, getBibleChapterExport, validateBibleText } from '@/features/soundbooks/services/bibleReadingService';
import { createSoundBookHtml, filterSoundBooks, getSoundBookBookmarkEntries, validateSoundBookBookmarks, validateSoundBookLibrary, withSoundBookBookmark, withoutSoundBookBookmark } from '@/features/soundbooks/services/soundBookService';

function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
function mustThrow(action: () => unknown, message: string): void { let threw = false; try { action(); } catch { threw = true; } check(threw, message); }
export function runBibleBookmarkChecks(): void {
  check(bibleBooks.length === 66 && bibleBooks.filter(book => book.testament === 'old').length === 39 && bibleBooks.filter(book => book.testament === 'new').length === 27, 'Bible manifest must contain 39 Old and 27 New Testament books.');
  check(bibleChapterReferences.length === 1189 && bibleReadingBook.pages.length === 1189, 'Every canonical chapter needs a stable reading index.');
  check(bibleChapterReferences[0].title === '창세기 1장' && bibleChapterReferences[1188].title === '요한계시록 22장', 'Bible indices must follow canonical order.');
  check(filterSoundBooks('all', '').some(book => book.id === bibleBookId), 'Bible must appear among all books.');
  check(filterSoundBooks('bible', '').length === 1 && filterSoundBooks('religion', '').some(book => book.id === bibleBookId), 'Bible reading and religion filters must return the real Bible entry.');
  check(filterSoundBooks('all', '', undefined, 'ebook').some(book => book.id === bibleBookId), 'Bible must support ordinary text reading.');
  check(filterSoundBooks('all', '성경 읽기')[0]?.id === bibleBookId, 'Bible reading must be searchable.');
  mustThrow(() => createSoundBookHtml(bibleReadingBook), 'An unloaded Bible manifest must never export empty scripture.');
  mustThrow(() => validateBibleText([]), 'Missing Bible books must be rejected.');
  // Synthetic transport fixtures only, never displayed as scripture or used to assess source accuracy.
  const fixture = bibleBooks.map(book => ({ chapters: Array.from({ length: book.chapters }, () => ['TRANSPORT VALIDATION FIXTURE']) }));
  const text = validateBibleText(fixture);
  const resolved = buildBibleReadingBook(text);
  check(resolved.pages.length === 1189 && resolved.pages[0].paragraphs[0] === '1  TRANSPORT VALIDATION FIXTURE', 'Chapter mapping must preserve the supplied text and present verse numbers.');
  const invalidFixture = fixture.map((entry, index) => index === 0 ? { chapters: [] } : entry);
  mustThrow(() => validateBibleText(invalidFixture), 'A truncated book must be rejected.');
  const exported = getBibleChapterExport(resolved, 1188);
  check(exported.pages.length === 1 && exported.pages[0].title === '요한계시록 22장', 'Bible PDF must export only the selected complete chapter.');
  check(createSoundBookHtml(exported).includes(bibleAttribution), 'Bible PDF must retain translator and edition attribution.');
  mustThrow(() => getBibleChapterExport(resolved, -1), 'Invalid PDF chapter indices must be rejected.');

  const legacy = validateSoundBookLibrary([{ bookId: 'quiet-hour', savedAt: '2026-11-18T00:00:00Z', pageIndex: 2 }]);
  check(legacy.length === 1 && legacy[0].pageIndex === 2 && legacy[0].bookmarks?.length === 0, 'Existing v1 libraries must preserve reading position without inventing bookmarks.');
  let records = withSoundBookBookmark(legacy, 'quiet-hour', 1, '2026-11-18T01:00:00Z');
  records = withSoundBookBookmark(records, 'quiet-hour', 3, '2026-11-18T02:00:00Z');
  records = withSoundBookBookmark(records, 'sample-city-stories', 2, '2026-11-18T03:00:00Z');
  records = withSoundBookBookmark(records, bibleBookId, 1188, '2026-11-18T04:00:00Z');
  const restored = validateSoundBookLibrary(JSON.parse(JSON.stringify(records)));
  check(getSoundBookBookmarkEntries(restored).length === 4, 'Multiple chapter bookmarks across music, ebook and Bible must survive serialization.');
  check(restored.find(record => record.bookId === 'quiet-hour')?.savedAt === legacy[0].savedAt, 'Bookmark updates must preserve the original book save date.');
  check(restored.find(record => record.bookId === bibleBookId)?.pageIndex === 1188, 'Bible bookmarks must also save the book and its reading position.');
  const duplicate = withSoundBookBookmark(restored, bibleBookId, 1188, '2026-11-18T05:00:00Z');
  check(getSoundBookBookmarkEntries(duplicate).length === 4, 'Saving an existing chapter bookmark must not duplicate it.');
  const entries = getSoundBookBookmarkEntries(restored);
  check(entries[0].book.id === bibleBookId && entries[0].chapterTitle === '요한계시록 22장', 'My Page entries must be newest first and navigate to the correct book and chapter.');
  const removed = withoutSoundBookBookmark(restored, 'quiet-hour', 1);
  check(getSoundBookBookmarkEntries(removed).length === 3 && removed.some(record => record.bookId === 'quiet-hour'), 'Removing one bookmark must keep the saved book and its other bookmarks.');
  check(getSoundBookBookmarkEntries(removed.filter(record => record.bookId !== bibleBookId)).every(entry => entry.book.id !== bibleBookId), 'Removing a book must also remove all its bookmarks.');
  check(validateSoundBookBookmarks([{ pageIndex: -1, createdAt: '2026-11-18T00:00:00Z' }, { pageIndex: 4, createdAt: '2026-11-18T00:00:00Z' }, { pageIndex: 1.5, createdAt: '2026-11-18T00:00:00Z' }, { pageIndex: 1, createdAt: 'invalid' }], 4).length === 0, 'Malformed bookmarks must be rejected, not moved to a different chapter.');
  for (const book of soundBooks) {
    const saved = withSoundBookBookmark([], book.id, book.pages.length - 1, '2026-11-18T00:00:00Z');
    check(saved.length === 1 && saved[0].bookmarks?.[0].pageIndex === book.pages.length - 1, 'Every book type must support its final chapter bookmark.');
  }
  mustThrow(() => withSoundBookBookmark([], 'unknown', 0), 'Unknown book IDs must be rejected.');
  mustThrow(() => withSoundBookBookmark([], 'quiet-hour', 9), 'Out of range bookmarks must be rejected.');
}
