import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundBookStyles as s } from '@/features/soundbooks/constants/soundBookStyles';
import { bibleBookId } from '@/features/soundbooks/constants/bibleReading';
import { soundBookCategories, soundBookCollectionKicker, soundBookFormats, soundBookLibraryViews, type SoundBook, type SoundBookCategory, type SoundBookFormat, type SoundBookLibraryView } from '@/features/soundbooks/constants/soundBooks';
import type { SoundBookBookmarkEntry } from '@/features/soundbooks/services/soundBookService';
import { useSoundBooks } from '@/features/soundbooks/hooks/useSoundBooks';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { InfoState, SegmentedTabs } from '@/shared/ui/Controls';
import { SoundBookCover } from '@/features/soundbooks/components/SoundBookCover';
import { SoundBookBookmarkCard } from '@/features/soundbooks/components/SoundBookBookmarkCard';

interface SoundBookShelfScreenProps { libraryOnly?: boolean; }
export function SoundBookShelfScreen({ libraryOnly = false }: SoundBookShelfScreenProps) {
  const view = useSoundBooks(libraryOnly);
  const { width } = useAppViewport();
  const columns = width >= 768 ? 4 : 2;
  const showingBookmarks = libraryOnly && view.libraryView === 'bookmarks';
  const renderBook = useCallback(({ item }: { item: SoundBook }) => {
    const record = view.library.records.find(saved => saved.bookId === item.id);
    const isBible = item.id === bibleBookId;
    return <View style={[styles.cell, { width: `${100 / columns}%` }]}><Pressable accessibilityRole="button" accessibilityLabel={`${item.title}, ${record ? '이어서 읽기' : '책 열기'}`} onPress={() => view.navigation.openBook(item.id)} style={({ pressed }) => [styles.book, pressed ? s.pressed : null]}>
      <SoundBookCover book={item} saved={Boolean(record)}/><Text numberOfLines={2} style={styles.bookTitle}>{item.title}</Text><Text style={styles.formatLabel}>{isBible ? '성경 읽기 · 개역한글판' : item.format === 'ebook' ? '일반 도서' : '음악과 읽기'}{item.isSample ? ' · 샘플' : ''}</Text><Text style={styles.meta}>{record ? `${item.pages[record.pageIndex].title} · 이어 읽기` : isBible ? '구약·신약 66권 · 1,189장' : `${item.categoryLabel} · ${item.minutes}분`}</Text>
      {record?.bookmarks?.length ? <View style={s.row}><Feather name="bookmark" size={14} color={theme.colors.scoreAccent}/><Text style={styles.meta}>책갈피 {record.bookmarks.length}개</Text></View> : null}
    </Pressable></View>;
  }, [columns, view.library.records, view.navigation.openBook]);
  const removeBookmark = useCallback((id: string, pageIndex: number) => { void view.library.removeBookmark(id, pageIndex); }, [view.library.removeBookmark]);
  const renderBookmark = useCallback(({ item }: { item: SoundBookBookmarkEntry }) => <SoundBookBookmarkCard bookmark={item} busy={view.library.busy} onOpen={view.navigation.openBook} onRemove={removeBookmark}/>, [view.library.busy, view.navigation.openBook, removeBookmark]);
  const header = <View style={styles.header}>
    <View style={styles.tabs}><Pressable accessibilityRole="button" accessibilityState={{ selected: !libraryOnly }} onPress={libraryOnly ? view.navigation.openShelf : () => { view.setFormat('all'); view.setCategory('all'); view.setQuery(''); }} style={({ pressed }) => [styles.tab, !libraryOnly ? styles.activeTab : null, pressed ? s.pressed : null]}><Text style={[styles.tabText, !libraryOnly ? styles.activeText : null]}>컬렉션</Text></Pressable><Pressable accessibilityRole="button" accessibilityState={{ selected: libraryOnly }} onPress={libraryOnly ? () => view.setLibraryView('books') : view.navigation.openLibrary} style={({ pressed }) => [styles.tab, libraryOnly ? styles.activeTab : null, pressed ? s.pressed : null]}><Text style={[styles.tabText, libraryOnly ? styles.activeText : null]}>내 서재</Text></Pressable><View style={s.flex}/><Pressable accessibilityRole="button" accessibilityLabel={`마이 책갈피 ${view.library.bookmarks.length}개 보기`} onPress={libraryOnly ? () => view.setLibraryView('bookmarks') : view.navigation.openBookmarks} style={({ pressed }) => [styles.bookmarkLink, pressed ? s.pressed : null]}><Feather name="bookmark" size={20} color={theme.colors.scoreAccent}/><Text style={styles.meta}>{view.library.bookmarks.length}</Text></Pressable></View>
    <View style={styles.heading}><Text style={s.kicker}>{soundBookCollectionKicker}</Text><Text accessibilityRole="header" style={styles.title}>{showingBookmarks ? '마음에 남긴 자리.' : libraryOnly ? '읽던 자리, 그대로.' : '오늘, 한 권의 여유.'}</Text></View>
    {libraryOnly ? <SegmentedTabs<SoundBookLibraryView> value={view.libraryView} onChange={view.setLibraryView} options={soundBookLibraryViews}/> : null}
    <View style={styles.search}><Feather name="search" size={18} color={theme.colors.mediaMuted}/><TextInput accessibilityLabel="책 제목·주제 검색" placeholder="책 제목이나 주제를 찾아보세요" placeholderTextColor={theme.colors.mediaMuted} value={view.query} onChangeText={view.setQuery} returnKeyType="search" style={styles.input}/>{view.query ? <Pressable accessibilityRole="button" accessibilityLabel="검색 지우기" onPress={() => view.setQuery('')} style={({ pressed }) => [styles.clear, pressed ? s.pressed : null]}><Feather name="x" size={18} color={theme.colors.mediaMuted}/></Pressable> : null}</View>
    <SegmentedTabs<SoundBookFormat> value={view.format} onChange={view.setFormat} options={soundBookFormats}/>
    <SegmentedTabs<SoundBookCategory> value={view.category} onChange={view.setCategory} options={soundBookCategories}/>
    <View style={styles.results}><Text style={styles.section}>{showingBookmarks ? '나의 책갈피' : libraryOnly ? '나의 책장' : (view.category === 'bible' || view.format === 'bible') ? '성경 읽기' : view.format === 'ebook' ? '일반 도서' : '오블리주의 책장'}</Text><Text accessibilityLiveRegion="polite" style={styles.meta}>{soundBookFormats.find(item => item.value === view.format)?.label} · {soundBookCategories.find(item => item.value === view.category)?.label} · {showingBookmarks ? `${view.bookmarks.length}개` : `${view.books.length}권`}</Text></View>
    {view.library.error ? <InfoState error title={view.library.error} onRetry={() => void view.library.reload()}/> : null}
  </View>;
  const empty = <InfoState loading={libraryOnly && view.library.loading} title={libraryOnly && view.library.loading ? '책장을 불러오는 중' : showingBookmarks ? '아직 표시할 책갈피가 없습니다' : libraryOnly && view.library.records.length === 0 ? '아직 담아 둔 책이 없습니다' : '선택한 조건에 맞는 책이 없습니다'} description={showingBookmarks ? '책에서 현재 장의 책갈피를 저장하거나 검색·필터를 바꿔 보세요.' : libraryOnly && view.library.records.length === 0 ? '책을 열고 내 서재에 담거나 현재 장에 책갈피를 남겨 보세요.' : '도서 유형·주제를 바꾸거나 검색어를 지워 보세요.'}/>;
  return <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.screen}><KeyboardScreen>{showingBookmarks ? <FlatList key="bookmarks" data={view.bookmarks} renderItem={renderBookmark} keyExtractor={item => item.key} style={s.list} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} ListHeaderComponent={header} ListEmptyComponent={empty}/> : <FlatList key={`books-${columns}`} data={view.books} numColumns={columns} renderItem={renderBook} keyExtractor={item => item.id} style={s.list} contentContainerStyle={styles.content} columnWrapperStyle={styles.shelf} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} ListHeaderComponent={header} ListEmptyComponent={empty}/>}</KeyboardScreen></SafeAreaView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: theme.colors.bookShelf },
  content: { width: '100%', maxWidth: theme.layout.expertContentMaxWidth, alignSelf: 'center', paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.xl },
  header: { gap: theme.spacing.md, paddingBottom: theme.spacing.lg },
  tabs: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.lg, borderBottomWidth: 1, borderColor: theme.colors.mediaBorder },
  tab: { minHeight: theme.layout.controlHeight, justifyContent: 'center', borderBottomWidth: 2, borderColor: theme.colors.transparent },
  activeTab: { borderColor: theme.colors.scoreAccent },
  tabText: { color: theme.colors.mediaMuted, fontSize: theme.type.body, includeFontPadding: false },
  activeText: { color: theme.colors.white, fontWeight: '600' },
  heading: { gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
  title: { color: theme.colors.white, fontSize: theme.type.title, lineHeight: 34, fontWeight: '600', includeFontPadding: false },
  search: { minHeight: theme.layout.controlHeight, borderWidth: 1, borderColor: theme.colors.mediaBorder, borderRadius: theme.radii.sm, paddingLeft: theme.spacing.cardInset, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, backgroundColor: theme.colors.bookPlayer },
  input: { flex: 1, minWidth: 0, color: theme.colors.white, minHeight: theme.layout.controlHeight, paddingVertical: theme.spacing.sm, fontSize: theme.type.body, includeFontPadding: false },
  clear: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center' },
  section: { color: theme.colors.white, fontSize: theme.type.section, fontWeight: '600', lineHeight: 28, includeFontPadding: false },
  shelf: { gap: 0, alignItems: 'flex-start', paddingBottom: theme.spacing.lg },
  cell: { paddingHorizontal: theme.spacing.sm },
  book: { gap: theme.spacing.sm, width: '100%' },
  results: { gap: theme.spacing.xs },
  bookmarkLink: { minHeight: theme.layout.controlHeight, minWidth: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs },
  formatLabel: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
  bookTitle: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '500', lineHeight: 24, includeFontPadding: false },
  meta: { color: theme.colors.mediaMuted, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
});
