import React, { memo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellbeingCollectionArtwork } from '@/features/sound/constants/wellbeing';
import type { SoundBook } from '@/features/soundbooks/constants/soundBooks';
import { bibleBookId } from '@/features/soundbooks/constants/bibleReading';

interface SoundBookCoverProps { book: SoundBook; saved?: boolean; large?: boolean; }
export const SoundBookCover = memo(function SoundBookCover({ book, saved = false, large = false }: SoundBookCoverProps) {
  const isBible = book.id === bibleBookId;
  return <View style={[styles.cover, large ? styles.large : null]}>
    <View style={styles.top}><Text style={styles.brand}>{isBible ? 'HOLY BIBLE' : 'OBLIGE'}</Text>{saved ? <Feather name="bookmark" size={14} color={theme.colors.bookAccent}/> : null}</View>
    <Text numberOfLines={3} style={[styles.title, large ? styles.largeTitle : null]}>{book.title}</Text>
    {large ? <Text numberOfLines={2} style={styles.english}>{book.english}</Text> : null}
    <View style={[styles.artwork, large ? styles.largeArtwork : null]}>{isBible ? <View style={styles.bibleArtwork}><Feather name="book-open" size={large ? theme.type.score : theme.type.title} color={theme.colors.bookAccent}/><Text style={styles.bibleLabel}>구약 · 신약</Text></View> : <Image source={book.coverUrl ? { uri: book.coverUrl } : wellbeingCollectionArtwork[book.collectionId]} transition={200} contentFit="cover" accessibilityLabel={`${book.title} 표지 이미지`} style={styles.image}/>}</View>
    <View style={styles.bottom}><Text style={styles.category}>{isBible ? '개역한글판 · 대한성서공회' : book.categoryLabel}</Text><View style={styles.rule}/></View>
  </View>;
});
const styles = StyleSheet.create({
  cover: { aspectRatio: theme.layout.bookCoverAspect, width: '100%', backgroundColor: theme.colors.bookSurface, padding: theme.spacing.cardInset, borderRadius: theme.spacing.xs, borderWidth: 1, borderColor: theme.colors.bookRule, overflow: 'hidden', justifyContent: 'space-between', shadowColor: theme.colors.expertShadow, shadowOffset: { width: 0, height: theme.spacing.xs }, shadowOpacity: 0.16, shadowRadius: theme.spacing.sm, elevation: 3 },
  large: { padding: theme.spacing.lg },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: theme.colors.bookAccent, fontSize: theme.type.small, letterSpacing: 1.2, fontWeight: '600', includeFontPadding: false },
  title: { color: theme.colors.bookInk, fontFamily: Platform.OS === 'android' ? theme.fonts.androidSerif : theme.fonts.serif, fontSize: theme.type.body, lineHeight: 23, fontWeight: '600', marginVertical: theme.spacing.sm, includeFontPadding: false },
  largeTitle: { fontSize: theme.type.title, lineHeight: 36 },
  english: { color: theme.colors.bookMuted, fontSize: theme.type.small, lineHeight: 17, includeFontPadding: false },
  artwork: { flex: 1, minHeight: 0, overflow: 'hidden', marginVertical: theme.spacing.sm },
  largeArtwork: { marginVertical: theme.spacing.md },
  image: { width: '100%', height: '100%' },
  bibleArtwork: { flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, backgroundColor: theme.colors.bookWash },
  bibleLabel: { color: theme.colors.bookAccent, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
  bottom: { gap: theme.spacing.sm },
  category: { color: theme.colors.bookMuted, fontSize: theme.type.small, lineHeight: 17, includeFontPadding: false },
  rule: { height: 1, width: theme.spacing.lg, backgroundColor: theme.colors.gold },
});
