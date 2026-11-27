import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellbeingArtwork } from '@/features/sound/constants/wellbeing';
import type { WellbeingPlaybackValue } from '@/features/sound/hooks/useWellbeingPlayback';

interface SoundMiniPlayerProps { player: WellbeingPlaybackValue; }
export const SoundMiniPlayer = memo(function SoundMiniPlayer({ player }: SoundMiniPlayerProps) {
  if (!player.track) return null;
  return <LinearGradient colors={[theme.colors.heroEnd, theme.colors.heroMid]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.dock}>
    <Pressable accessibilityRole="button" accessibilityLabel="음악 플레이어 열기" onPress={player.openPlayer} style={({ pressed }) => [styles.info, pressed ? styles.pressed : null]}>
      <Image source={wellbeingArtwork[player.track.artwork]} transition={200} contentFit="cover" style={styles.image}/>
      <View style={styles.copy}><Text numberOfLines={1} style={styles.title}>{player.track.subtitle}</Text><Text numberOfLines={1} accessibilityLiveRegion="polite" style={styles.status}>{player.error ? '재생 오류 · 열어서 다시 시도' : player.isLoading || player.isBuffering ? '음악을 불러오는 중' : player.finished ? '휴식 완료' : player.isPlaying ? '재생 중' : '일시정지'}</Text></View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={player.isPlaying ? '음악 일시정지' : '음악 재생'} accessibilityState={{ disabled: player.isLoading }} disabled={player.isLoading} onPress={() => void player.togglePlayback()} style={({ pressed }) => [styles.control, pressed ? styles.pressed : null]}>{player.isLoading ? <ActivityIndicator color={theme.colors.scoreAccent}/> : <Feather name={player.isPlaying ? 'pause' : 'play'} size={23} color={theme.colors.scoreAccent}/>}</Pressable>
  </LinearGradient>;
});
const styles = StyleSheet.create({
  dock: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', marginHorizontal: theme.spacing.pageInset, marginBottom: theme.spacing.sm, padding: theme.spacing.sm, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  info: { minHeight: theme.layout.controlHeight, flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset },
  image: { width: theme.layout.soundMiniArtworkSize, height: theme.layout.soundMiniArtworkSize, borderRadius: theme.radii.sm },
  copy: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  title: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  status: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 18, includeFontPadding: false },
  control: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.65 },
});
