import React, { memo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { soundBookStyles as s } from '@/features/soundbooks/constants/soundBookStyles';
import { useBibleChapterPicker } from '@/features/soundbooks/hooks/useBibleChapterPicker';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface BibleChapterPickerProps { pageIndex: number; onSelect: (index: number) => void; }
export const BibleChapterPicker = memo(function BibleChapterPicker({ pageIndex, onSelect }: BibleChapterPickerProps) {
  const picker = useBibleChapterPicker(pageIndex);
  const { height } = useAppViewport();
  const insets = useSafeAreaInsets();
  const compact = height < 500;
  const chapterHeight = Math.max(theme.layout.controlHeight, Math.min(theme.layout.soundHeroHeight, height - insets.top - insets.bottom - (compact ? 160 : 240)));
  return <View style={styles.content}>
    {!compact ? <Text style={styles.hint}>구약·신약의 책을 고른 뒤 읽을 장을 선택하세요.</Text> : null}
    <View style={styles.bookRail}><FlatList horizontal data={picker.books} keyExtractor={item => item.name} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.books} renderItem={({ item, index }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.testament === 'old' ? '구약' : '신약'} ${item.name}`} accessibilityState={{ selected: picker.selectedBookIndex === index }} onPress={() => picker.selectBook(index)} style={({ pressed }) => [styles.book, picker.selectedBookIndex === index ? styles.selected : null, pressed ? s.pressed : null]}><Text style={styles.bookText}>{item.name}</Text></Pressable>}/></View>
    {!compact ? <Text style={styles.title}>{picker.books[picker.selectedBookIndex].name}</Text> : null}
    <FlatList key={picker.selectedBookIndex} style={[styles.chapters, { height: chapterHeight }]} data={picker.chapters} numColumns={4} keyExtractor={item => String(item.pageIndex)} showsVerticalScrollIndicator={false} renderItem={({ item }) => <View style={styles.cell}><Pressable accessibilityRole="button" accessibilityLabel={`${item.title} 읽기`} accessibilityState={{ selected: item.pageIndex === pageIndex }} onPress={() => onSelect(item.pageIndex)} style={({ pressed }) => [styles.chapter, item.pageIndex === pageIndex ? styles.selected : null, pressed ? s.pressed : null]}><Text style={styles.bookText}>{item.chapterIndex + 1}장</Text></Pressable></View>}/>
  </View>;
});
const styles = StyleSheet.create({
  content: { gap: theme.spacing.sm },
  hint: { color: theme.colors.bookMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  bookRail: { height: theme.layout.controlHeight, flexShrink: 0 },
  books: { gap: theme.spacing.sm, alignItems: 'center' },
  book: { height: theme.layout.controlHeight, paddingHorizontal: theme.spacing.cardInset, borderWidth: 1, borderColor: theme.colors.bookRule, borderRadius: theme.radii.sm, justifyContent: 'center' },
  bookText: { color: theme.colors.bookInk, fontSize: theme.type.body, lineHeight: 24, includeFontPadding: false },
  selected: { backgroundColor: theme.colors.bookWash, borderColor: theme.colors.bookAccent },
  title: { color: theme.colors.bookAccent, fontSize: theme.type.body, fontWeight: '600', lineHeight: 26, includeFontPadding: false },
  chapters: { height: theme.layout.soundHeroHeight, flexGrow: 0 },
  cell: { width: '25%', padding: theme.spacing.xs },
  chapter: { minHeight: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.colors.bookRule, borderRadius: theme.radii.sm },
});
