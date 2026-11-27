import React, { memo, useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellbeingCollectionArtwork } from '@/features/sound/constants/wellbeing';
import type { WellbeingLibraryValue } from '@/features/sound/hooks/useWellbeingLibrary';
import type { WellbeingCollection, WellbeingCollectionId } from '@/features/sound/services/wellbeingService';

interface SoundFavoritesProps { library: WellbeingLibraryValue; onOpen: (id: WellbeingCollectionId) => void; }
export const SoundFavorites = memo(function SoundFavorites({ library, onOpen }: SoundFavoritesProps) {
  const renderFavorite = useCallback(({ item }: { item: WellbeingCollection }) => <LinearGradient colors={[theme.colors.heroEnd, theme.colors.heroMid]} style={styles.card}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${item.title} 즐겨찾기 컬렉션 열기`} onPress={() => onOpen(item.id)} style={({ pressed }) => [styles.open, pressed ? styles.pressed : null]}>
      <Image source={wellbeingCollectionArtwork[item.id]} contentFit="cover" transition={200} style={styles.artwork}/>
      <View style={styles.copy}><Text numberOfLines={1} style={styles.title}>{item.title}</Text><Text style={styles.meta}>{item.trackIds.length}곡</Text></View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`${item.title} 즐겨찾기 해제`} accessibilityState={{ selected: true, disabled: library.favoritesSaving }} disabled={library.favoritesSaving} onPress={() => void library.toggleFavorite(item.id)} style={({ pressed }) => [styles.heart, library.favoritesSaving ? styles.disabled : null, pressed ? styles.pressed : null]}><Feather name="heart" size={19} color={theme.colors.scoreAccent}/></Pressable>
  </LinearGradient>, [onOpen, library.favoritesSaving, library.toggleFavorite]);
  return <View style={styles.section}>
    <View style={styles.heading}><Text accessibilityRole="header" style={styles.headingText}>즐겨찾는 컬렉션</Text><Text style={styles.count}>{library.favoriteCollections.length}개</Text></View>
    {library.favoritesLoading ? <View style={styles.empty}><ActivityIndicator color={theme.colors.scoreAccent}/><Text style={styles.hint}>즐겨찾기를 불러오는 중</Text></View> : library.favoriteCollections.length ? <View style={styles.rail}><FlatList horizontal data={library.favoriteCollections} renderItem={renderFavorite} keyExtractor={item => item.id} extraData={library.favoritesSaving} contentContainerStyle={styles.railContent} showsHorizontalScrollIndicator={false}/></View> : <View style={styles.empty}><Feather name="heart" size={20} color={theme.colors.scoreAccent}/><Text style={styles.hint}>컬렉션의 하트를 눌러{ '\n' }좋아하는 사운드를 모아보세요.</Text></View>}
    {library.favoritesError ? <View accessibilityLiveRegion="polite" style={styles.error}>
      <View style={styles.errorCopy}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={styles.errorText}>{library.favoritesError}</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel={library.favoritesReady ? '즐겨찾기 오류 안내 닫기' : '즐겨찾기 다시 불러오기'} onPress={library.favoritesReady ? library.dismissFavoritesError : () => void library.restoreFavorites()} style={({ pressed }) => [styles.retry, pressed ? styles.pressed : null]}><Text style={styles.retryText}>{library.favoritesReady ? '확인' : '다시 불러오기'}</Text></Pressable>
    </View> : null}
    <Text style={styles.storage}>이 기기에 저장되어 다시 열어도 유지돼요.</Text>
  </View>;
});
const styles = StyleSheet.create({
  section: { gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  headingText: { color: theme.colors.white, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  count: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  rail: { height: theme.layout.soundMoodHeight },
  railContent: { gap: theme.spacing.cardInset, alignItems: 'center' },
  card: { width: theme.layout.soundRingMaxSize, height: theme.layout.soundMoodHeight, flexDirection: 'row', alignItems: 'center', padding: theme.spacing.sm, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  open: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset },
  artwork: { width: theme.layout.soundTrackArtworkSize, height: theme.layout.soundTrackArtworkSize, borderRadius: theme.radii.sm },
  copy: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  title: { color: theme.colors.white, fontSize: theme.type.body, lineHeight: 24, fontWeight: '600', includeFontPadding: false },
  meta: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  heart: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center' },
  empty: { minHeight: theme.layout.agentHeight, padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.heroMid, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset },
  hint: { flex: 1, color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  storage: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
  error: { gap: theme.spacing.sm, padding: theme.spacing.cardInset, backgroundColor: theme.colors.dangerSurface, borderRadius: theme.radii.sm },
  errorCopy: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  errorText: { flex: 1, color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  retry: { minHeight: theme.layout.controlHeight, justifyContent: 'center', alignItems: 'center' },
  retryText: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  disabled: { opacity: 0.5 }, pressed: { opacity: 0.65 },
});
