import AsyncStorage from '@react-native-async-storage/async-storage';
import { theme } from '@/shared/theme/theme';
import { soundBooks, soundBookAuthor, soundBookStorageKey, soundBookCollectionTitle, soundBookCollectionKicker, type SoundBook, type SoundBookCategory, type SoundBookFormat, type SoundBookBookmark, type SavedSoundBook } from '@/features/soundbooks/constants/soundBooks';
import { bibleBookId, bibleAttribution } from '@/features/soundbooks/constants/bibleReading';

export function findSoundBook(id: string): SoundBook | undefined { return soundBooks.find(book => book.id === id); }
export function normalizeSoundBookQuery(value: string): string { return value.toLocaleLowerCase().replace(/[\s·.,&]+/g, ''); }
export function filterSoundBooks(category: SoundBookCategory, query: string, savedIds?: string[], format: SoundBookFormat = 'all'): SoundBook[] {
  const text = normalizeSoundBookQuery(query);
  return soundBooks.filter(book => (!savedIds || savedIds.includes(book.id)) && (format === 'all' || (format === 'bible' ? book.id === bibleBookId : (book.format ?? 'musicReading') === format)) && (category === 'all' || book.category === category || (category === 'religion' && book.category === 'bible')) && (!text || normalizeSoundBookQuery(`${book.title} ${book.subtitle} ${book.categoryLabel} ${book.author ?? soundBookAuthor}`).includes(text)));
}
export function validateSoundBookBookmarks(value: unknown, pageCount: number): SoundBookBookmark[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<number>();
  return value.flatMap((item: unknown) => {
    if (!item || typeof item !== 'object' || !('pageIndex' in item) || !('createdAt' in item)) return [];
    const { pageIndex, createdAt } = item;
    if (typeof pageIndex !== 'number' || !Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= pageCount || seen.has(pageIndex) || typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt))) return [];
    seen.add(pageIndex);
    return [{ pageIndex, createdAt }];
  }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
export function withSoundBookBookmark(records: SavedSoundBook[], bookId: string, pageIndex: number, now = new Date().toISOString()): SavedSoundBook[] {
  const book = findSoundBook(bookId);
  if (!book || !Number.isInteger(pageIndex) || pageIndex < 0 || pageIndex >= book.pages.length) throw new Error('책갈피를 저장할 장을 확인해 주세요.');
  const existing = records.find(record => record.bookId === bookId);
  if (existing?.bookmarks?.some(bookmark => bookmark.pageIndex === pageIndex)) return records;
  const next: SavedSoundBook = { bookId, savedAt: existing?.savedAt ?? now, pageIndex, bookmarks: [{ pageIndex, createdAt: now }, ...(existing?.bookmarks ?? [])] };
  return validateSoundBookLibrary([next, ...records.filter(record => record.bookId !== bookId)]);
}
export function withoutSoundBookBookmark(records: SavedSoundBook[], bookId: string, pageIndex: number): SavedSoundBook[] {
  return records.map(record => record.bookId === bookId ? { ...record, bookmarks: (record.bookmarks ?? []).filter(bookmark => bookmark.pageIndex !== pageIndex) } : record);
}
export function getSoundBookBookmarkEntries(records: SavedSoundBook[]) {
  return records.flatMap(record => {
    const book = findSoundBook(record.bookId);
    return book ? (record.bookmarks ?? []).map(bookmark => ({ ...bookmark, book, key: `${book.id}:${bookmark.pageIndex}`, chapterTitle: book.pages[bookmark.pageIndex].title })) : [];
  }).sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
export type SoundBookBookmarkEntry = ReturnType<typeof getSoundBookBookmarkEntries>[number];
export function validateSoundBookLibrary(value: unknown): SavedSoundBook[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap(item => {
    if (!item || typeof item !== 'object' || typeof item.bookId !== 'string' || seen.has(item.bookId)) return [];
    const book = findSoundBook(item.bookId);
    if (!book || typeof item.savedAt !== 'string' || !Number.isFinite(Date.parse(item.savedAt))) return [];
    seen.add(item.bookId);
    return [{ bookId: book.id, savedAt: item.savedAt, pageIndex: Number.isInteger(item.pageIndex) ? Math.max(0, Math.min(book.pages.length - 1, item.pageIndex)) : 0, bookmarks: validateSoundBookBookmarks(item.bookmarks, book.pages.length) }];
  }).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}
export async function loadSoundBookLibrary(): Promise<SavedSoundBook[]> {
  const raw = await AsyncStorage.getItem(soundBookStorageKey);
  if (!raw) return [];
  try { return validateSoundBookLibrary(JSON.parse(raw)); }
  catch { throw new Error('저장한 책 목록을 읽지 못했습니다. 다시 불러와 주세요.'); }
}
export async function persistSoundBookLibrary(items: SavedSoundBook[]): Promise<void> { await AsyncStorage.setItem(soundBookStorageKey, JSON.stringify(validateSoundBookLibrary(items))); }
export function escapeSoundBookHtml(value: string): string { return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
export function createSoundBookHtml(book: SoundBook): string {
  const escape = escapeSoundBookHtml;
  const c = theme.colors;
  const isBible = book.id === bibleBookId || book.id.startsWith(`${bibleBookId}-chapter-`);
  if (book.pages.some(page => page.paragraphs.length === 0)) throw new Error('본문을 불러온 뒤 PDF를 내보내 주세요.');
  return `<!doctype html><html lang="ko"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width, initial-scale=1"/><title>${escape(book.title)}</title><style>
  @page { size:A4; margin:0; } * { box-sizing:border-box; } body { margin:0; font-family:-apple-system,BlinkMacSystemFont,'Noto Sans KR','Malgun Gothic',sans-serif; color:${c.clockInk}; background:${c.white}; }
  .page { padding:22mm 20mm; min-height:296mm; position:relative; page-break-after:always; break-after:page; } .page:last-child { page-break-after:auto; break-after:auto; }
  .cover { background:${c.heroMid}; color:${c.white}; padding-top:48mm; } .kicker { color:${c.gold}; font-size:12px; letter-spacing:2px; font-weight:600; } h1 { font-size:38px; line-height:1.5; margin:22mm 0 8mm; } h2 { font-size:25px; line-height:1.5; margin:12mm 0; }
  .english { font-size:15px; letter-spacing:2px; color:${c.scoreAccent}; } p { font-size:17px; line-height:1.9; margin:0 0 7mm; } .subtitle { font-size:20px; line-height:1.8; } .rule { width:18mm; height:1px; background:${c.gold}; margin:12mm 0; }
  .prompt { padding:7mm; margin-top:10mm; border-left:2px solid ${c.gold}; background:${c.clockPaper}; font-size:16px; line-height:1.8; } .footer { margin-top:15mm; font-size:11px; line-height:1.8; color:${c.reportHeading}; } .cover .footer { color:${c.scoreAccent}; } .page-number { margin-top:12mm; font-size:12px; color:${c.reportHeading}; }
  </style></head><body><section class="page cover"><div class="kicker">OBLIGE / ${escape(soundBookCollectionKicker)}</div><h1>${escape(book.title)}</h1><div class="english">${escape(book.english)}</div><div class="rule"></div><p class="subtitle">${escape(book.subtitle)}</p><p>${escape(book.categoryLabel)} · ${book.minutes > 0 ? `약 ${book.minutes}분 · ` : ''}${book.pages.length}장</p><div class="footer">${escape(book.author ?? soundBookAuthor)}<br/>${escape(soundBookCollectionTitle)}${book.format === 'ebook' ? ' · 일반 도서' : ''}${book.isSample ? ' · 샘플' : ''}</div></section>
  ${book.pages.map((page, index) => `<section class="page"><div class="kicker">OBLIGE / ${escape(book.english)}</div><h2>${escape(page.title)}</h2>${page.paragraphs.map(text => `<p>${escape(text)}</p>`).join('')}<div class="prompt">${escape(page.prompt)}</div><div class="footer">${escape(book.title)} · ${escape(book.author ?? soundBookAuthor)}<br/>${isBible ? escape(bibleAttribution) : book.isSample ? '오블리주 오리지널 일반 도서 샘플' : '일반적인 읽기 콘텐츠이며 의료 조언이나 진단이 아닙니다.'}</div><div class="page-number">${index + 1} / ${book.pages.length}</div></section>`).join('')}</body></html>`;
}
