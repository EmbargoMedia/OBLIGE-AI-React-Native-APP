import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type SoundBookCategory, type SoundBookFormat, type SoundBookLibraryView } from '@/features/soundbooks/constants/soundBooks';
import { filterSoundBooks, findSoundBook } from '@/features/soundbooks/services/soundBookService';
import { useSoundBookLibrary } from '@/features/soundbooks/hooks/useSoundBookLibrary';

export function useSoundBookNavigation() {
  const router = useRouter();
  const openShelf = useCallback(() => router.push('/soundbooks'), [router]);
  const openLibrary = useCallback(() => router.push('/soundbook-library'), [router]);
  const openBookmarks = useCallback(() => router.push({ pathname: '/soundbook-library', params: { view: 'bookmarks' } }), [router]);
  const openBook = useCallback((id: string, pageIndex?: number) => router.push({ pathname: '/soundbook', params: { id, ...(pageIndex !== undefined ? { page: String(pageIndex) } : {}) } }), [router]);
  return { openShelf, openLibrary, openBookmarks, openBook };
}
export function useSoundBooks(libraryOnly = false) {
  const library = useSoundBookLibrary();
  const navigation = useSoundBookNavigation();
  const params = useLocalSearchParams<{ view?: string | string[] }>();
  const requestedView = Array.isArray(params.view) ? params.view[0] : params.view;
  const [libraryView, setLibraryView] = useState<SoundBookLibraryView>(requestedView === 'bookmarks' ? 'bookmarks' : 'books');
  useEffect(() => { setLibraryView(requestedView === 'bookmarks' ? 'bookmarks' : 'books'); }, [requestedView]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SoundBookCategory>('all');
  const [format, setFormat] = useState<SoundBookFormat>('all');
  const books = useMemo(() => {
    const items = filterSoundBooks(category, query, libraryOnly ? library.savedIds : undefined, format);
    return libraryOnly ? items.sort((a, b) => library.savedIds.indexOf(a.id) - library.savedIds.indexOf(b.id)) : items;
  }, [category, query, libraryOnly, library.savedIds, format]);
  const bookmarks = useMemo(() => {
    const matchingIds = new Set(books.map(book => book.id));
    return library.bookmarks.filter(bookmark => matchingIds.has(bookmark.book.id));
  }, [books, library.bookmarks]);
  const latest = library.records[0] ? findSoundBook(library.records[0].bookId) : undefined;
  return { library, navigation, query, setQuery, category, setCategory, format, setFormat, books, latest, bookmarks, libraryView, setLibraryView };
}
