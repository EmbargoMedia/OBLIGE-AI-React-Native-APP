import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellbeingCollectionArtwork } from '@/features/sound/constants/wellbeing';
import type { WellbeingCollection, WellbeingCollectionId } from '@/features/sound/services/wellbeingService';

interface SoundCollectionCardProps { collection: WellbeingCollection; selected: boolean; favorite: boolean; favoriteDisabled: boolean; onSelect: (id: WellbeingCollectionId) => void; onFavorite: (id: WellbeingCollectionId) => void; }
export const SoundCollectionCard = memo(function SoundCollectionCard({ collection, selected, favorite, favoriteDisabled, onSelect, onFavorite }: SoundCollectionCardProps) {
  return <View style={[styles.card, selected ? styles.selected : null]}>
    <Image source={wellbeingCollectionArtwork[collection.id]} contentFit="cover" transition={200} style={StyleSheet.absoluteFillObject}/>
    <LinearGradient pointerEvents="none" colors={[theme.colors.photoOverlayStart, theme.colors.photoOverlayMid, theme.colors.photoOverlayEnd]} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFillObject}/>
    <Pressable accessibilityRole="button" accessibilityLabel={`${collection.title} 컬렉션, ${collection.trackIds.length}곡, ${collection.caption}`} accessibilityState={{ selected }} onPress={() => onSelect(collection.id)} style={({ pressed }) => [styles.open, pressed ? styles.pressed : null]}>
      <View style={styles.topRow}><Text style={styles.number}>{String(collection.trackIds.length).padStart(2, '0')}곡</Text></View>
      <View style={styles.copy}><Text numberOfLines={1} style={styles.english}>{collection.english}</Text><Text numberOfLines={1} style={styles.title}>{collection.title}</Text><Text numberOfLines={2} style={styles.caption}>{collection.caption}</Text>{selected ? <Text style={styles.selectedText}>AI 선곡에 선택됨</Text> : null}</View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`${collection.title} 즐겨찾기 ${favorite ? '해제' : '저장'}`} accessibilityState={{ selected: favorite, disabled: favoriteDisabled }} disabled={favoriteDisabled} onPress={() => onFavorite(collection.id)} style={({ pressed }) => [styles.favorite, favorite ? styles.favoriteSelected : null, favoriteDisabled ? styles.disabled : null, pressed ? styles.pressed : null]}><Feather name="heart" size={21} color={favorite ? theme.colors.scoreAccent : theme.colors.white}/></Pressable>
  </View>;
});
const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, aspectRatio: theme.layout.soundCollectionAspect, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.photoBorder, overflow: 'hidden', backgroundColor: theme.colors.photoFallback },
  selected: { borderColor: theme.colors.scoreAccent },
  open: { flex: 1, minHeight: 0, padding: theme.spacing.cardInset, justifyContent: 'space-between' },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', paddingRight: theme.layout.controlHeight },
  number: { color: theme.colors.white, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '600', backgroundColor: theme.colors.mediaShade, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.pill, overflow: 'hidden', includeFontPadding: false },
  favorite: { position: 'absolute', top: theme.spacing.sm, right: theme.spacing.sm, width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.pill, backgroundColor: theme.colors.mediaShade, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.colors.mediaBorder },
  favoriteSelected: { borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.panelEnd },
  copy: { gap: theme.spacing.xs },
  english: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 18, letterSpacing: 0.6, fontWeight: '500', includeFontPadding: false },
  title: { color: theme.colors.white, fontSize: theme.type.section, lineHeight: 26, fontWeight: '600', includeFontPadding: false },
  caption: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  selectedText: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 18, includeFontPadding: false },
  disabled: { opacity: 0.5 }, pressed: { opacity: 0.75 },
});
