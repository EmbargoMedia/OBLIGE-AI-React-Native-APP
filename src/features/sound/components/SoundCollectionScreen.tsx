import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { soundStyles } from '@/features/sound/constants/soundStyles';
import { useSoundCollection } from '@/features/sound/hooks/useSoundCollection';
import { SoundCollectionPanel } from '@/features/sound/components/SoundCollectionPanel';
import { SoundPage } from '@/features/sound/components/SoundPage';

interface SoundCollectionScreenProps { title?: string; }
export function SoundCollectionScreen({ title = '나만의 사운드 컬렉션' }: SoundCollectionScreenProps) {
  const detail = useSoundCollection();
  return <SoundPage player={detail.player}><ScrollView style={soundStyles.scroll} contentContainerStyle={soundStyles.content} showsVerticalScrollIndicator={false}>
    {detail.collection ? <>
      <View style={soundStyles.heading}><Text style={soundStyles.kicker}>LUNE · {title}</Text><View style={soundStyles.row}><Text accessibilityRole="header" style={[soundStyles.title, styles.title]}>{detail.collection.title}</Text><Pressable accessibilityRole="button" accessibilityLabel={`${detail.collection.title} 즐겨찾기 ${detail.favorite ? '해제' : '저장'}`} accessibilityState={{ selected: detail.favorite, disabled: detail.favoriteDisabled }} disabled={detail.favoriteDisabled} onPress={detail.toggleFavorite} style={({ pressed }) => [styles.favorite, detail.favorite ? styles.favoriteSelected : null, detail.favoriteDisabled ? soundStyles.disabled : null, pressed ? soundStyles.pressed : null]}><Feather name="heart" size={22} color={detail.favorite ? theme.colors.scoreAccent : theme.colors.subtle}/></Pressable></View><Text style={soundStyles.description}>{detail.collection.caption}</Text></View>
      {detail.favoritesError ? <View accessibilityLiveRegion="polite" style={styles.error}><View style={soundStyles.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={styles.errorText}>{detail.favoritesError}</Text></View>{!detail.favoritesReady ? <Pressable accessibilityRole="button" accessibilityLabel="즐겨찾기 다시 불러오기" onPress={() => void detail.retryFavorites()} style={({ pressed }) => [soundStyles.secondary, pressed ? soundStyles.pressed : null]}><Text style={soundStyles.secondaryText}>다시 불러오기</Text></Pressable> : null}</View> : null}
      <SoundCollectionPanel collection={detail.collection} tracks={detail.tracks} onPlay={detail.play}/>
      <Pressable accessibilityRole="button" accessibilityLabel={`${detail.collection.title} 컬렉션에서 기분별 AI 음악 추천받기`} onPress={detail.useForRecommendation} style={({ pressed }) => [soundStyles.secondary, pressed ? soundStyles.pressed : null]}><Feather name="wind" size={18} color={theme.colors.scoreAccent}/><Text style={soundStyles.secondaryText}>이 컬렉션으로 AI 추천받기</Text><Feather name="chevron-right" size={18} color={theme.colors.scoreAccent}/></Pressable>
    </> : <View style={soundStyles.panel}><Text style={soundStyles.title}>컬렉션을 찾지 못했습니다.</Text><Pressable accessibilityRole="button" onPress={detail.openCollections} style={({ pressed }) => [soundStyles.primary, pressed ? soundStyles.pressed : null]}><Text style={soundStyles.primaryText}>컬렉션 목록 보기</Text></Pressable></View>}
  </ScrollView></SoundPage>;
}
const styles = StyleSheet.create({
  title: { flex: 1, minWidth: 0 },
  favorite: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.mediaBorder, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.heroMid },
  favoriteSelected: { borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.panelEnd },
  error: { padding: theme.spacing.md, gap: theme.spacing.sm, backgroundColor: theme.colors.dangerSurface, borderRadius: theme.radii.md },
  errorText: { flex: 1, color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
});
