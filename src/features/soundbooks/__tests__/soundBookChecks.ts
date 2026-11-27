import { soundBooks, soundBookCategories, soundBookCollectionTitle, soundBookFormats } from '@/features/soundbooks/constants/soundBooks';
import { createSoundBookHtml, escapeSoundBookHtml, filterSoundBooks, findSoundBook, validateSoundBookLibrary } from '@/features/soundbooks/services/soundBookService';
import { runSoundBookReadingChecks } from './soundBookReadingChecks';
import { runBibleBookmarkChecks } from './bibleBookmarkChecks';
import { runBibleVerseSearchChecks } from './bibleVerseSearchChecks';
import { bibleBookId } from '@/features/soundbooks/constants/bibleReading';
function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
export function runSoundBookChecks() {
  runSoundBookReadingChecks();
  runBibleBookmarkChecks();
  runBibleVerseSearchChecks();
  check(new Set(soundBooks.map(book => book.id)).size === soundBooks.length, 'Book IDs must be unique.');
  check(soundBooks.filter(book => book.id !== bibleBookId).every(book => book.pages.length === 4 && book.pages.every(page => page.paragraphs.length > 0)), 'Every original book must have complete reading content.');
  check(filterSoundBooks('health', '').length > 0 && filterSoundBooks('health', '').every(book => book.category === 'health'), 'Filter must affect shelf content.');
  check(filterSoundBooks('all', '고요').length === 1, 'Korean title search must work.');
  check(filterSoundBooks('all', '', []).length === 0, 'Empty device library must not invent saved books.');
  check(filterSoundBooks('all', '', ['quiet-hour']).length === 1, 'Saved shelf must only show saved IDs.');
  check(!findSoundBook('not-a-book'), 'Unknown route IDs must be rejected.');
  const saved = validateSoundBookLibrary([{ bookId: 'quiet-hour', savedAt: '2026-11-17T10:00:00Z', pageIndex: 999 }, { bookId: 'quiet-hour', savedAt: '2026-11-17T10:00:00Z', pageIndex: 0 }, { bookId: 'bad', savedAt: '2026-11-17T10:00:00Z', pageIndex: 0 }, { bookId: 'night-comma', savedAt: 'bad-date', pageIndex: 0 }]);
  check(saved.length === 1 && saved[0].pageIndex === 3, 'Saved IDs must be validated, deduplicated and reading page clamped.');
  check(validateSoundBookLibrary(null).length === 0, 'Invalid stored shape must not crash.');
  const negative = validateSoundBookLibrary([{ bookId: 'quiet-hour', savedAt: '2026-11-17T10:00:00Z', pageIndex: -4 }]);
  check(negative[0]?.pageIndex === 0, 'Negative reading positions must clamp to the first chapter.');
  const missingPage = validateSoundBookLibrary([{ bookId: 'night-comma', savedAt: '2026-11-17T10:00:00Z' }]);
  check(missingPage[0]?.pageIndex === 0, 'A missing reading position must restore the first chapter.');
  check(filterSoundBooks('psychology', '집중').length === 0, 'Search and category filters must apply together.');
  const expectedLabels = ['전체', '경제·금융', '인문·철학', '사회', '정치', '종교', '성경 읽기', '예술·디자인', '문화·역사', '과학', '건강', '교육', '미래', '심리', '여행', '관계', '가족'];
  check(soundBookCategories.map(item => item.label).join('|') === expectedLabels.join('|'), 'All requested categories must appear in order.');
  check(new Set(soundBookCategories.map(item => item.value)).size === soundBookCategories.length, 'Category keys must be unique.');
  for (const option of soundBookCategories) {
    const filtered = filterSoundBooks(option.value, '');
    check(filtered.every(book => option.value === 'all' || book.category === option.value || (option.value === 'religion' && book.category === 'bible')), 'Every category must filter real shelf content.');
    const savedFiltered = filterSoundBooks(option.value, '', ['quiet-hour']);
    check(savedFiltered.every(book => book.id === 'quiet-hour' && (option.value === 'all' || book.category === option.value)), 'The device library must apply category and saved ID filters together.');
  }
  check(soundBooks.every(book => soundBookCategories.some(option => option.value === book.category && option.label === book.categoryLabel)), 'Book metadata must match its visible category label.');
  check(filterSoundBooks('religion', '').some(book => book.id === bibleBookId), 'The religion category must include the Bible.');
  const generalBooks = filterSoundBooks('all', '', undefined, 'ebook').filter(book => book.isSample);
  check(generalBooks.length === 4 && generalBooks.every(book => book.isSample && book.format === 'ebook'), 'Four clearly identified general reading samples must be offered.');
  check(filterSoundBooks('all', '', undefined, 'musicReading').length === 6, 'Existing music reading books must remain available.');
  check(soundBookFormats.map(item => item.value).join('|') === 'all|ebook|musicReading|bible', 'Collection format options must separate general books from music reading.');
  check(filterSoundBooks('science', '', undefined, 'ebook').length === 1, 'General book format and subject must combine.');
  check(filterSoundBooks('all', '돈과 일상의 균형', undefined, 'ebook')[0]?.id === 'sample-money-and-life', 'General book title search must work.');
  check(filterSoundBooks('all', '', ['sample-city-stories'], 'ebook').length === 1, 'General book filtering must work in the saved library.');
  check(filterSoundBooks('all', '', ['quiet-hour'], 'ebook').length === 0, 'General book filtering must not include music reading books.');
  const savedGeneral = validateSoundBookLibrary([{ bookId: 'sample-city-stories', savedAt: '2026-11-18T10:00:00Z', pageIndex: 2 }]);
  check(savedGeneral[0]?.pageIndex === 2, 'General book saved IDs and reading positions must restore.');
  for (const book of generalBooks) {
    check(book.pages.length === 4 && book.pages.every(page => page.paragraphs.length === 3), 'Each general reading sample must have four complete chapters.');
    const sampleHtml = createSoundBookHtml(book);
    check(sampleHtml.includes('일반 도서') && sampleHtml.includes('샘플'), 'General book PDF must retain sample and format labels.');
    check(book.pages.every(page => page.paragraphs.every(text => sampleHtml.includes(escapeSoundBookHtml(text)))), 'General book reader and PDF must contain the same sample content.');
  }
  check(filterSoundBooks('all', '인문. 철학').length === filterSoundBooks('humanitiesPhilosophy', '').length, 'Topic search must normalize periods, middle dots and spaces.');
  check(escapeSoundBookHtml('<script>"&').includes('&lt;script&gt;'), 'HTML text must be escaped.');
  const html = createSoundBookHtml(soundBooks[0]);
  check((html.match(/<section class="page/g) ?? []).length === 5, 'PDF must include one cover and four content pages.');
  check(html.includes(soundBookCollectionTitle) && html.includes('AUDIOBOOK COLLECTION'), 'PDF branding must match the collection name.');
  check(html.includes('charset="utf-8"') && html.includes('page-break-after'), 'PDF must preserve Korean encoding and page boundaries.');
  check(soundBooks[0].pages.every(page => html.includes(page.title) && page.paragraphs.every(text => html.includes(escapeSoundBookHtml(text)))) , 'Reader and PDF must use the same actual content.');
  return true;
}
