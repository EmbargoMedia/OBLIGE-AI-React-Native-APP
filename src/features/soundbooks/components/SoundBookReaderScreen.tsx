import React, { useCallback } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundBookStyles as s } from '@/features/soundbooks/constants/soundBookStyles';
import { soundBookAuthor, soundBookCollectionTitle, soundBookCollectionKicker } from '@/features/soundbooks/constants/soundBooks';
import { bibleAttribution } from '@/features/soundbooks/constants/bibleReading';
import { useSoundBookReader } from '@/features/soundbooks/hooks/useSoundBookReader';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import { Button, IconButton, InfoState } from '@/shared/ui/Controls';
import { SoundBookCover } from '@/features/soundbooks/components/SoundBookCover';
import { SoundBookReaderControls } from '@/features/soundbooks/components/SoundBookReaderControls';

interface SoundBookReaderScreenProps {}
export function SoundBookReaderScreen(_props: SoundBookReaderScreenProps) {
  const reader = useSoundBookReader();
  const { width, height } = useAppViewport();
  const renderParagraph = useCallback(({ item, index }: { item: string; index: number }) => <Text accessibilityLabel={reader.content.isBible ? `${reader.page?.title} ${index + 1}절, ${item.replace(/^\d+\s{2}/, '')}` : undefined} style={[styles.paragraph, reader.largeText ? styles.largeParagraph : null, reader.content.isBible && reader.selectedVerse === index ? styles.selectedVerse : null]}>{item}</Text>, [reader.largeText, reader.content.isBible, reader.selectedVerse, reader.page?.title]);
  if (!reader.book || !reader.page) return <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.empty}><View style={s.content}><InfoState error title="책을 찾을 수 없습니다" description={`${soundBookCollectionTitle}에서 책을 선택해 주세요.`}/><Button label="컬렉션으로 이동" onPress={reader.navigation.openShelf}/></View></SafeAreaView>;
  const { book, page, pageIndex, readingScroll } = reader;
  const busy = Boolean(reader.pdfAction) || reader.library.busy || reader.bookmarkBusy;
  const contentPending = reader.content.loading || Boolean(reader.content.error);
  const coverWidth = Math.max(1, Math.min(theme.layout.bookReaderCoverWidth, width - theme.spacing.xxl * 2, height * 0.31));
  const wide = width >= 600 || height < 500;
  return <SafeAreaView edges={['bottom', 'left', 'right']} style={styles.screen}><StatusBar style="dark"/>
    <View style={styles.topbar}><View style={styles.bookInfo}><Text numberOfLines={1} style={styles.bookTitle}>{book.title}</Text><Text style={styles.author}>{book.author ?? soundBookAuthor}{book.isSample ? ' · 샘플' : ''}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={reader.bookmarked ? '현재 장 책갈피 삭제' : '현재 장 책갈피 저장'} accessibilityState={{ selected: reader.bookmarked, busy: reader.bookmarkBusy, disabled: !reader.library.ready || busy }} disabled={!reader.library.ready || busy} onPress={() => void reader.toggleBookmark()} style={({ pressed }) => [styles.bookmarkButton, reader.bookmarked ? styles.marked : null, pressed ? s.pressed : null]}>{reader.bookmarkBusy ? <ActivityIndicator color={theme.colors.bookAccent}/> : <Feather name="bookmark" size={20} color={theme.colors.bookAccent}/>}</Pressable><IconButton icon={reader.saved ? 'check' : 'book'} label={reader.saved ? '서재에서 책과 책갈피 삭제' : '내 서재에 담기'} color={theme.colors.bookInk} disabled={!reader.library.ready || busy} onPress={reader.toggleSaved}/>{reader.content.isBible ? <IconButton icon="search" label="성경 구절 검색" color={theme.colors.bookInk} onPress={() => reader.togglePanel('search')}/> : null}<IconButton icon="list" label="목차 열기" color={theme.colors.bookInk} onPress={() => reader.togglePanel('chapters')}/></View>
    <View style={styles.modeBar}><Pressable accessibilityRole="button" accessibilityState={{ selected: reader.mode === 'text' }} onPress={() => reader.changeMode('text')} style={({ pressed }) => [styles.modeTab, reader.mode === 'text' ? styles.activeTab : null, pressed ? s.pressed : null]}><Text style={[styles.modeLabel, reader.mode === 'text' ? styles.activeLabel : null]}>본문 읽기</Text></Pressable><Pressable accessibilityRole="button" accessibilityState={{ selected: reader.mode === 'cover' }} onPress={() => reader.changeMode('cover')} style={({ pressed }) => [styles.modeTab, reader.mode === 'cover' ? styles.activeTab : null, pressed ? s.pressed : null]}><Feather name={reader.isGeneralBook ? 'book' : 'headphones'} size={16} color={theme.colors.bookAccent}/><Text style={[styles.modeLabel, reader.mode === 'cover' ? styles.activeLabel : null]}>표지 보기</Text></Pressable><View style={s.flex}/><IconButton icon="type" label={reader.largeText ? '기본 글자 크기' : '큰 글자 크기'} color={theme.colors.bookInk} onPress={reader.toggleText}/><IconButton icon="download" label={reader.content.isBible ? '현재 성경 장 PDF 내보내기' : '책 PDF 내보내기'} disabled={busy || contentPending} color={theme.colors.bookMuted} onPress={() => void reader.pdf('export')}/></View>
    {reader.notice ? <Text accessibilityLiveRegion="polite" style={styles.notice}>{reader.notice}</Text> : null}
    {reader.content.cacheWarning ? <Text style={styles.notice}>{reader.content.cacheWarning}</Text> : null}
    {reader.error || reader.library.error ? <View style={styles.errorRow}><Feather name="alert-circle" size={18} color={theme.colors.bookAccent}/><Text accessibilityRole="alert" style={styles.error}>{reader.error || reader.library.error}</Text></View> : null}
    {reader.mode === 'text' && contentPending ? <View style={styles.loadingContent}>{reader.content.loading ? <ActivityIndicator color={theme.colors.bookAccent}/> : <Feather name="alert-circle" size={28} color={theme.colors.bookAccent}/>}<Text accessibilityLiveRegion="polite" style={styles.loadingText}>{reader.content.loading ? '개역한글판 본문을 불러오는 중…' : reader.content.error}</Text><Text style={styles.loadingHint}>처음 읽을 때 인터넷으로 본문을 받아 기기에 보관합니다.</Text>{reader.content.error ? <Button label="본문 다시 불러오기" onPress={reader.content.retry}/> : null}</View> : reader.mode === 'text' ? <FlatList key={`${book.id}:${pageIndex}:${reader.selectedVerse ?? 'start'}`} ref={readingScroll.list} initialNumToRender={Math.max(10, (reader.selectedVerse ?? -1) + 1)} data={page.paragraphs} renderItem={renderParagraph} keyExtractor={(_, index) => `${book.id}:${pageIndex}:${index}`} style={styles.list} contentContainerStyle={styles.textContent} showsVerticalScrollIndicator={false} onScroll={readingScroll.onScroll} scrollEventThrottle={16} onScrollBeginDrag={readingScroll.stop} onContentSizeChange={readingScroll.onContentSizeChange} onLayout={readingScroll.onLayout} onScrollToIndexFailed={readingScroll.onScrollToIndexFailed}
      ListHeaderComponent={<View style={styles.chapterHeading}><View style={styles.chapterActions}><Text style={[styles.chapterNumber, s.flex]}>{reader.content.isBible ? '성경전서 개역한글판' : `${reader.isGeneralBook ? `일반 도서${book.isSample ? ' · 샘플' : ''} / ` : ''}CHAPTER ${String(pageIndex + 1).padStart(2, '0')}`}</Text><Pressable accessibilityRole="button" accessibilityLabel={`이 책의 책갈피 ${reader.bookBookmarks.length}개 보기`} onPress={() => reader.togglePanel('bookmarks')} style={({ pressed }) => [styles.bookmarkList, pressed ? s.pressed : null]}><Feather name="bookmark" size={16} color={theme.colors.bookAccent}/><Text style={styles.bookmarkCount}>{reader.bookBookmarks.length}</Text></Pressable></View><Text accessibilityRole="header" style={styles.chapter}>{page.title.replace(/^\d+\.\s*/, '')}</Text>{reader.bookmarked ? <Text style={styles.bookmarkCaption}>현재 장에 책갈피를 남겼습니다.</Text> : null}</View>}
      ListFooterComponent={<View style={styles.ending}><View style={styles.rule}/>{reader.content.isBible ? <Text style={styles.prompt}>{bibleAttribution}</Text> : <Text style={styles.prompt}>{page.prompt}</Text>}{pageIndex === book.pages.length - 1 ? <Text style={styles.endText}>오늘의 읽기는 여기까지.</Text> : null}</View>}/>
    : <ScrollView style={styles.list} contentContainerStyle={[styles.coverStage, wide ? styles.wideStage : null]} showsVerticalScrollIndicator={false}><View style={{ width: coverWidth }}><SoundBookCover book={book} saved={reader.saved} large/></View><View style={styles.coverCopy}><Text style={styles.coverKicker}>{reader.content.isBible ? '성경전서 개역한글판' : reader.isGeneralBook ? `일반 도서${book.isSample ? ' · 샘플' : ''}` : soundBookCollectionKicker}</Text><Text style={styles.coverTitle}>{book.title}</Text><Text style={styles.coverSubtitle}>{book.subtitle}</Text><Pressable accessibilityRole="button" accessibilityLabel="읽던 장의 본문 열기" onPress={() => reader.changeMode('text')} style={({ pressed }) => [styles.continue, pressed ? s.pressed : null]}><Text style={styles.continueText}>{pageIndex + 1}장 이어 읽기</Text><Feather name="arrow-right" size={18} color={theme.colors.bookAccent}/></Pressable></View></ScrollView>}
    <SoundBookReaderControls reader={reader}/>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: theme.colors.bookSurface },
  empty: { flex: 1, minHeight: 0, backgroundColor: theme.colors.bookShelf },
  topbar: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderColor: theme.colors.bookRule, paddingLeft: theme.spacing.md, paddingRight: theme.spacing.xs },
  bookInfo: { flex: 1, minWidth: 0 },
  bookmarkButton: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.transparent },
  marked: { backgroundColor: theme.colors.bookWash, borderColor: theme.colors.bookAccent },
  chapterActions: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  bookmarkList: { minHeight: theme.layout.controlHeight, minWidth: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs },
  bookmarkCount: { color: theme.colors.bookAccent, fontSize: theme.type.body, includeFontPadding: false },
  bookmarkCaption: { color: theme.colors.bookAccent, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  loadingContent: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.lg, gap: theme.spacing.md },
  loadingText: { color: theme.colors.bookInk, fontSize: theme.type.body, lineHeight: 26, textAlign: 'center', includeFontPadding: false },
  loadingHint: { color: theme.colors.bookMuted, fontSize: theme.type.body, lineHeight: 26, textAlign: 'center', includeFontPadding: false },
  bookTitle: { color: theme.colors.bookInk, fontSize: theme.type.body, lineHeight: 24, fontWeight: '600', includeFontPadding: false },
  author: { color: theme.colors.bookMuted, fontSize: theme.type.small, lineHeight: 18, includeFontPadding: false },
  modeBar: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingLeft: theme.spacing.md, paddingRight: theme.spacing.xs, borderBottomWidth: 1, borderColor: theme.colors.bookRule },
  modeTab: { flexShrink: 1, minWidth: 0, minHeight: theme.layout.controlHeight, borderBottomWidth: 2, borderColor: theme.colors.transparent, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  activeTab: { borderColor: theme.colors.bookAccent },
  modeLabel: { flexShrink: 1, color: theme.colors.bookMuted, fontSize: theme.type.body, includeFontPadding: false },
  activeLabel: { color: theme.colors.bookInk, fontWeight: '600' },
  list: { flex: 1, minHeight: 0 },
  textContent: { width: '100%', maxWidth: theme.layout.hearingMaxWidth, alignSelf: 'center', paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.lg, paddingBottom: theme.spacing.xxl },
  chapterHeading: { gap: theme.spacing.md, marginBottom: theme.spacing.lg },
  chapterNumber: { color: theme.colors.bookAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1.5, includeFontPadding: false },
  chapter: { color: theme.colors.bookInk, fontFamily: Platform.OS === 'android' ? theme.fonts.androidSerif : theme.fonts.serif, fontSize: theme.type.title, lineHeight: 38, fontWeight: '600', includeFontPadding: false },
  paragraph: { color: theme.colors.bookInk, fontSize: theme.type.section, lineHeight: 34, paddingBottom: theme.spacing.lg, includeFontPadding: false },
  largeParagraph: { fontSize: theme.type.title, lineHeight: 42 },
  selectedVerse: { backgroundColor: theme.colors.bookWash, borderLeftWidth: 2, borderColor: theme.colors.bookAccent, paddingHorizontal: theme.spacing.sm, paddingTop: theme.spacing.sm },
  ending: { gap: theme.spacing.lg, paddingTop: theme.spacing.sm },
  rule: { height: 1, width: theme.spacing.xxl, backgroundColor: theme.colors.gold },
  prompt: { color: theme.colors.bookMuted, fontSize: theme.type.body, lineHeight: 28, includeFontPadding: false },
  endText: { color: theme.colors.bookAccent, fontSize: theme.type.caption, lineHeight: 24, includeFontPadding: false },
  coverStage: { flexGrow: 1, minHeight: 0, backgroundColor: theme.colors.bookWash, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.lg, gap: theme.spacing.lg },
  wideStage: { flexDirection: 'row' },
  coverCopy: { flexShrink: 1, maxWidth: theme.layout.hearingMaxWidth, gap: theme.spacing.sm, alignItems: 'center' },
  coverKicker: { color: theme.colors.bookAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1.2, includeFontPadding: false },
  coverTitle: { color: theme.colors.bookInk, fontSize: theme.type.mediaTitle, lineHeight: 28, fontWeight: '600', textAlign: 'center', includeFontPadding: false },
  coverSubtitle: { color: theme.colors.bookMuted, fontSize: theme.type.body, lineHeight: 26, textAlign: 'center', includeFontPadding: false },
  continue: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  continueText: { color: theme.colors.bookAccent, fontSize: theme.type.body, includeFontPadding: false },
  notice: { color: theme.colors.bookAccent, fontSize: theme.type.caption, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, includeFontPadding: false },
  errorRow: { flexDirection: 'row', gap: theme.spacing.sm, padding: theme.spacing.md },
  error: { flex: 1, color: theme.colors.bookAccent, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
});
