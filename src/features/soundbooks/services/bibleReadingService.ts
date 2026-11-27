import AsyncStorage from '@react-native-async-storage/async-storage';
import { bibleBooks, bibleCachePrefix, bibleChapterReferences, bibleDataUrls, bibleReadingBook } from '@/features/soundbooks/constants/bibleReading';
import type { SoundBook } from '@/features/soundbooks/constants/soundBooks';

export interface BibleTextBook { chapters: string[][]; }
export interface BibleReadingResult { book: SoundBook; cacheWarning: string; }
let memory: BibleReadingResult | null = null;
let pending: Promise<BibleReadingResult> | null = null;

export function validateBibleText(value: unknown): BibleTextBook[] {
  if (!Array.isArray(value) || value.length !== bibleBooks.length) throw new Error('성경 본문 형식이 올바르지 않습니다. 다시 불러와 주세요.');
  return value.map((entry: unknown, index) => {
    const chapters = entry && typeof entry === 'object' && 'chapters' in entry ? entry.chapters : null;
    if (!Array.isArray(chapters) || chapters.length !== bibleBooks[index].chapters) throw new Error(`${bibleBooks[index].name}의 장 정보를 확인하지 못했습니다.`);
    const validChapters = chapters.map((chapter: unknown) => {
      if (!Array.isArray(chapter) || chapter.length === 0 || !chapter.every((verse: unknown) => typeof verse === 'string' && verse.trim().length > 0)) throw new Error('성경 본문에 누락된 절이 있습니다. 다시 불러와 주세요.');
      return chapter as string[];
    });
    return { chapters: validChapters };
  });
}
export function buildBibleReadingBook(text: BibleTextBook[]): SoundBook {
  return { ...bibleReadingBook, pages: bibleChapterReferences.map(reference => ({
    title: reference.title,
    // Verse numbers are presentation prefixes; source verse text is unchanged.
    paragraphs: text[reference.bookIndex].chapters[reference.chapterIndex].map((verse, index) => `${index + 1}  ${verse}`),
    prompt: '',
  })) };
}
async function downloadBibleText(): Promise<BibleTextBook[]> {
  for (const url of bibleDataUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) continue;
      return validateBibleText(await response.json());
    } catch { /* Try the mirror; never substitute generated scripture. */ }
    finally { clearTimeout(timer); }
  }
  throw new Error('성경 본문을 불러오지 못했습니다. 처음 읽을 때는 인터넷 연결이 필요합니다. 연결을 확인하고 다시 시도해 주세요.');
}
export function loadBibleReadingBook(): Promise<BibleReadingResult> {
  if (memory) return Promise.resolve(memory);
  if (pending) return pending;
  pending = (async () => {
    const keys = bibleBooks.map((_, index) => `${bibleCachePrefix}.${index}`);
    try {
      const cached = await AsyncStorage.multiGet(keys);
      if (cached.every(([, raw]) => Boolean(raw))) {
        const text = validateBibleText(cached.map(([, raw]) => JSON.parse(raw ?? 'null')));
        memory = { book: buildBibleReadingBook(text), cacheWarning: '' };
        return memory;
      }
    } catch { /* A partial or invalid cache is replaced only by validated data. */ }
    const text = await downloadBibleText();
    let cacheWarning = '';
    try {
      // One key per Bible book avoids a single oversized Android storage entry.
      await AsyncStorage.multiSet(text.map((entry, index) => [keys[index], JSON.stringify(entry)]));
    } catch { cacheWarning = '성경은 읽을 수 있으나 기기에 본문을 보관하지 못했습니다. 다음 실행 시 인터넷 연결이 필요합니다.'; }
    memory = { book: buildBibleReadingBook(text), cacheWarning };
    return memory;
  })().finally(() => { pending = null; });
  return pending;
}
export function getBibleChapterExport(book: SoundBook, pageIndex: number): SoundBook {
  const page = book.pages[pageIndex];
  if (!page || page.paragraphs.length === 0) throw new Error('성경 본문을 불러온 뒤 PDF를 내보내 주세요.');
  return { ...book, id: `${book.id}-chapter-${pageIndex + 1}`, title: `${book.title} · ${page.title}`, subtitle: '개역한글판 · 현재 장', pages: [page] };
}
