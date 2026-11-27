import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSoundBookContent } from '@/features/soundbooks/hooks/useSoundBookContent';
import { getBibleChapterExport } from '@/features/soundbooks/services/bibleReadingService';
import { exportSoundBookPdf, previewSoundBookPdf } from '@/features/soundbooks/services/soundBookFileService';
import { useSoundBookLibrary } from '@/features/soundbooks/hooks/useSoundBookLibrary';
import { useSoundBookNavigation } from '@/features/soundbooks/hooks/useSoundBooks';
import { useAlert } from '@/shared/hooks/useAlert';
import { useWellbeingPlayer } from '@/features/sound/hooks/useWellbeingPlayer';
import { useSoundBookReadingScroll, type SoundBookScrollTarget } from '@/features/soundbooks/hooks/useSoundBookReadingScroll';
import { isBibleVerseDestination, type BibleVerseResult } from '@/features/soundbooks/services/bibleVerseSearchService';
import { getSoundBookReadingMusic, isSoundBookReadingMusic } from '@/features/soundbooks/services/soundBookPlaybackService';
import type { SoundBookReadingMode, SoundBookReaderPanel } from '@/features/soundbooks/constants/soundBookReader';

export function useSoundBookReader() {
  const params = useLocalSearchParams<{ id?: string | string[]; page?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id ?? '';
  const requestedPage = Array.isArray(params.page) ? params.page[0] : params.page;
  const content = useSoundBookContent(id);
  const book = content.book;
  const library = useSoundBookLibrary();
  const navigation = useSoundBookNavigation();
  const router = useRouter();
  const { showAlert } = useAlert();
  const player = useWellbeingPlayer();
  const [mode, setMode] = useState<SoundBookReadingMode>('text');
  const [panel, setPanel] = useState<SoundBookReaderPanel>('none');
  const [verseTarget, setVerseTarget] = useState<SoundBookScrollTarget | null>(null);
  const verseRequest = useRef(0);
  const [pdfAction, setPdfAction] = useState<'preview' | 'export' | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [largeText, setLargeText] = useState(false);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const bookmarkLock = useRef(false);
  const appliedPage = useRef('');
  const lock = useRef(false);
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { setError(''); setNotice(''); setMode('text'); setPanel('none'); setVerseTarget(null); }, [id]);
  const pageIndex = book ? Math.max(0, Math.min(book.pages.length - 1, library.positions[id] ?? 0)) : 0;
  const saved = library.savedIds.includes(id);
  const isGeneralBook = book?.format === 'ebook';
  const goToPage = useCallback((page: number) => { setVerseTarget(null); if (book) library.setPage(book.id, page); }, [book, library.setPage]);
  const readingScroll = useSoundBookReadingScroll(id, pageIndex, book?.pages.length ?? 0, goToPage, verseTarget);
  const selectedVerse = verseTarget?.bookId === id && verseTarget.pageIndex === pageIndex ? verseTarget.index : null;
  const goToVerse = useCallback((result: BibleVerseResult) => {
    if (!book || !library.ready || !isBibleVerseDestination(book, result)) return;
    readingScroll.stop();
    library.setPage(book.id, result.pageIndex);
    verseRequest.current += 1;
    setVerseTarget({ bookId: book.id, pageIndex: result.pageIndex, index: result.verseIndex, request: verseRequest.current });
    setMode('text'); setPanel('none'); setNotice(`${result.reference}로 이동했습니다.`);
  }, [book, library.ready, library.setPage, readingScroll.stop]);
  useEffect(() => {
    const requestKey = `${id}:${requestedPage ?? ''}`;
    if (requestedPage === undefined) { appliedPage.current = ''; return; }
    if (!library.ready || !book || appliedPage.current === requestKey) return;
    const index = Number(requestedPage);
    appliedPage.current = requestKey;
    if (Number.isInteger(index) && index >= 0 && index < book.pages.length) goToPage(index);
  }, [id, requestedPage, library.ready, book, goToPage]);
  const bookBookmarks = useMemo(() => library.bookmarks.filter(bookmark => bookmark.book.id === id), [id, library.bookmarks]);
  const bookmarked = bookBookmarks.some(bookmark => bookmark.pageIndex === pageIndex);
  const toggleBookmark = useCallback(async () => {
    if (!book || !library.ready || library.busy || bookmarkLock.current) return;
    bookmarkLock.current = true; setBookmarkBusy(true); setNotice('');
    try {
      const ok = await (bookmarked ? library.removeBookmark(book.id, pageIndex) : library.addBookmark(book.id, pageIndex));
      if (ok && mounted.current) setNotice(bookmarked ? '현재 장의 책갈피를 지웠습니다. 책은 서재에 남아 있습니다.' : `${book.pages[pageIndex].title} · 책갈피를 저장했습니다. 마이페이지에서 다시 볼 수 있습니다.`);
    } finally { bookmarkLock.current = false; if (mounted.current) setBookmarkBusy(false); }
  }, [book, bookmarked, pageIndex, library.ready, library.busy, library.addBookmark, library.removeBookmark]);
  const save = useCallback(async () => {
    if (!book || library.busy || saved) return;
    const ok = await library.saveBook(book.id);
    if (ok && mounted.current) setNotice('내 서재에 담았습니다.');
  }, [book, library.busy, library.saveBook, saved]);
  const remove = useCallback(() => {
    if (!book) return;
    showAlert({ title: '라이브러리에서 삭제', message: '이 기기에 저장한 책과 읽던 위치, 이 책의 모든 책갈피를 제거할까요? 별도로 내보낸 PDF 파일은 삭제되지 않습니다.', confirmLabel: '삭제', cancelLabel: '취소', destructive: true, onConfirm: () => { void library.removeBook(book.id).then(ok => { if (ok && mounted.current) setNotice('라이브러리에서 제거했습니다. 컬렉션에서 다시 저장할 수 있습니다.'); }); } });
  }, [book, showAlert, library.removeBook]);
  const pdf = useCallback(async (action: 'preview' | 'export') => {
    if (!book || lock.current || library.busy || content.loading || content.error) return;
    lock.current = true; setPdfAction(action); setError(''); setNotice('');
    try { const exportBook = content.isBible ? getBibleChapterExport(book, pageIndex) : book; const message = await (action === 'preview' ? previewSoundBookPdf(exportBook) : exportSoundBookPdf(exportBook)); if (mounted.current) setNotice(message); }
    catch (reason) { if (mounted.current) setError(reason instanceof Error ? reason.message : 'PDF를 열지 못했습니다. 다시 시도해 주세요.'); }
    finally { lock.current = false; if (mounted.current) setPdfAction(null); }
  }, [book, library.busy, content.isBible, content.loading, content.error, pageIndex]);
  const openMusic = useCallback(() => { if (book) router.push({ pathname: '/sound/collection', params: { id: book.collectionId } }); }, [book, router]);
  const toggleText = useCallback(() => setLargeText(value => !value), []);
  const changeMode = useCallback((next: SoundBookReadingMode) => { setMode(next); setPanel('none'); if (next === 'cover') readingScroll.stop(); }, [readingScroll.stop]);
  const togglePanel = useCallback((next: SoundBookReaderPanel) => { readingScroll.stop(); setPanel(value => value === next ? 'none' : next); }, [readingScroll.stop]);
  const closePanel = useCallback(() => setPanel('none'), []);
  const toggleSaved = useCallback(() => { if (saved) remove(); else void save(); }, [saved, remove, save]);
  const musicMatches = Boolean(book && isSoundBookReadingMusic(book, player.track));
  const toggleMusic = useCallback(async () => {
    if (!book || book.format === 'ebook' || player.isLoading) return;
    if (isSoundBookReadingMusic(book, player.track)) await player.togglePlayback();
    else await player.playQueue(getSoundBookReadingMusic(book));
    // This reader has its own transport; do not leave the tab mini-player expanded.
    player.closePlayer();
  }, [book, player.track, player.isLoading, player.togglePlayback, player.playQueue, player.closePlayer]);
  const previousMusic = useCallback(() => { if (musicMatches) void player.skip(-1); }, [musicMatches, player.skip]);
  const nextMusic = useCallback(() => { if (musicMatches) void player.skip(1); }, [musicMatches, player.skip]);
  const changeVolume = useCallback((value: number) => { void player.setVolume(value); }, [player.setVolume]);
  const changeMusicRate = useCallback((value: number) => { void player.setRate(value); }, [player.setRate]);
  const openCredits = useCallback(() => { void player.openCredits('source'); }, [player.openCredits]);
  return { book, content, selectedVerse, goToVerse, bookmarked, bookBookmarks, bookmarkBusy, toggleBookmark, isGeneralBook, library, navigation, pageIndex, page: book?.pages[pageIndex], saved, goToPage, save, remove, pdf, pdfAction, error, notice, largeText, toggleText, openMusic, mode, changeMode, panel, togglePanel, closePanel, toggleSaved, readingScroll, player, musicMatches, toggleMusic, previousMusic, nextMusic, changeVolume, changeMusicRate, openCredits };
}
export type SoundBookReaderValue = ReturnType<typeof useSoundBookReader>;


