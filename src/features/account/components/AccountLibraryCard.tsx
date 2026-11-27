import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundBookStyles as s } from '@/features/soundbooks/constants/soundBookStyles';
import { soundBookCollectionTitle, soundBookCollectionKicker } from '@/features/soundbooks/constants/soundBooks';
import { useSoundBooks } from '@/features/soundbooks/hooks/useSoundBooks';
import { Button } from '@/shared/ui/Controls';

interface AccountLibraryCardProps {}
export const AccountLibraryCard = memo(function AccountLibraryCard(_props: AccountLibraryCardProps) {
  const view = useSoundBooks(true);
  return <View style={s.panel}><View style={s.between}><View style={[s.row, s.flex]}><Feather name="book-open" size={24} color={theme.colors.scoreAccent}/><Text style={s.heading}>{soundBookCollectionTitle}</Text></View><Text style={styles.count}>{view.library.records.length}권</Text></View><Text style={s.kicker}>{soundBookCollectionKicker} / MY LIBRARY</Text>
    {view.library.loading ? <Text style={s.body}>저장한 책을 불러오는 중…</Text> : view.latest ? <Pressable accessibilityRole="button" accessibilityLabel={`${view.latest.title} 계속 읽기`} onPress={() => view.latest ? view.navigation.openBook(view.latest.id) : undefined} style={({ pressed }) => [styles.latest, pressed ? s.pressed : null]}><Feather name="bookmark" size={20} color={theme.colors.scoreAccent}/><View style={s.flex}><Text style={s.heading}>{view.latest.title}</Text><Text style={s.caption}>{(view.library.positions[view.latest.id] ?? view.library.records[0]?.pageIndex ?? 0) + 1} / {view.latest.pages.length}장 · 계속 읽기</Text></View><Feather name="chevron-right" size={20} color={theme.colors.scoreAccent}/></Pressable> : <Text style={s.body}>마음에 드는 책을 서재에 담아 보세요.{ '\n' }읽던 위치도 함께 보관합니다.</Text>}
    {view.library.error ? <Text accessibilityRole="alert" style={s.error}>{view.library.error}</Text> : null}
    <View style={styles.bookmarkSummary}><Feather name="bookmark" size={20} color={theme.colors.scoreAccent}/><View style={s.flex}><Text style={s.heading}>나의 책갈피 · {view.library.bookmarks.length}개</Text><Text style={s.caption}>{view.library.bookmarks[0] ? `${view.library.bookmarks[0].book.title} · ${view.library.bookmarks[0].chapterTitle}` : '오디오북·일반 도서·성경의 읽던 장을 남겨 보세요.'}</Text></View></View>
    <Button secondary icon="bookmark" label={`마이 책갈피 보기 · ${view.library.bookmarks.length}개`} onPress={view.navigation.openBookmarks}/>
    <Button secondary icon="book" label="내 서재 열기" onPress={view.navigation.openLibrary}/>
  </View>;
});
const styles = StyleSheet.create({ bookmarkSummary: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, paddingVertical: theme.spacing.sm }, count: { color: theme.colors.scoreAccent, fontSize: theme.type.mediaTitle, fontWeight: '600', includeFontPadding: false }, latest: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, paddingVertical: theme.spacing.cardInset, borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.colors.scoreBorder } });
