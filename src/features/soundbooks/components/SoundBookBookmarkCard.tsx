import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundBookStyles as s } from '@/features/soundbooks/constants/soundBookStyles';
import type { SoundBookBookmarkEntry } from '@/features/soundbooks/services/soundBookService';

interface SoundBookBookmarkCardProps { bookmark: SoundBookBookmarkEntry; busy: boolean; onOpen: (id: string, pageIndex: number) => void; onRemove: (id: string, pageIndex: number) => void; }
export const SoundBookBookmarkCard = memo(function SoundBookBookmarkCard({ bookmark, busy, onOpen, onRemove }: SoundBookBookmarkCardProps) {
  return <View style={styles.card}><Pressable accessibilityRole="button" accessibilityLabel={`${bookmark.book.title}, ${bookmark.chapterTitle} 책갈피에서 읽기`} onPress={() => onOpen(bookmark.book.id, bookmark.pageIndex)} style={({ pressed }) => [styles.open, pressed ? s.pressed : null]}><View style={styles.mark}><Feather name="bookmark" size={22} color={theme.colors.scoreAccent}/></View><View style={s.flex}><Text style={styles.book}>{bookmark.book.title}</Text><Text style={styles.chapter}>{bookmark.chapterTitle}</Text><Text style={styles.meta}>{bookmark.book.categoryLabel} · 책갈피에서 이어 읽기</Text></View><Feather name="chevron-right" size={20} color={theme.colors.scoreAccent}/></Pressable><Pressable accessibilityRole="button" accessibilityLabel={`${bookmark.book.title} ${bookmark.chapterTitle} 책갈피 삭제`} accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => onRemove(bookmark.book.id, bookmark.pageIndex)} style={({ pressed }) => [styles.remove, pressed || busy ? styles.dimmed : null]}><Feather name="x" size={18} color={theme.colors.mediaMuted}/></Pressable></View>;
});
const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.bookPlayer, borderWidth: 1, borderColor: theme.colors.mediaBorder, borderRadius: theme.radii.sm, paddingLeft: theme.spacing.cardInset, marginBottom: theme.spacing.cardInset },
  open: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, paddingVertical: theme.spacing.md },
  mark: { width: theme.spacing.xl, alignItems: 'center' },
  book: { color: theme.colors.white, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  chapter: { color: theme.colors.scoreAccent, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  meta: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: 24, includeFontPadding: false },
  remove: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, justifyContent: 'center', alignItems: 'center' },
  dimmed: { opacity: 0.5 },
});
