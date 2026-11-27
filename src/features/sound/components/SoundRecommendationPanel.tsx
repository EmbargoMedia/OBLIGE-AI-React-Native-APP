import React, { memo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellbeingArtwork } from '@/features/sound/constants/wellbeing';
import { formatSoundTime, type WellbeingFeeling, type WellbeingRecommendation, type WellbeingRecommendations } from '@/features/sound/services/wellbeingService';

interface SoundTrackCardProps { item: WellbeingRecommendation; featured: boolean; onPlay: () => void; }
const SoundTrackCard = memo(function SoundTrackCard({ item, featured, onPlay }: SoundTrackCardProps) {
  const { track, reason } = item;
  if (featured) return <LinearGradient colors={[theme.colors.heroEnd, theme.colors.heroMid, theme.colors.heroStart]} locations={[0, 0.55, 1]} style={styles.featured}>
    <View style={styles.featuredTop}>
      <View style={styles.featuredCopy}><View style={styles.badge}><Feather name="sun" size={14} color={theme.colors.scoreAccent}/><Text style={styles.badgeText}>LUNE AI PICK</Text></View><Text style={styles.featuredTitle}>{track.subtitle}</Text><Text style={styles.originalTitle}>{track.title} · {formatSoundTime(track.durationSeconds)}</Text></View>
      <Image source={wellbeingArtwork[track.artwork]} contentFit="cover" transition={200} style={styles.featuredImage}/>
    </View>
    <Text style={styles.reason}>{reason}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${track.title} 음악 듣기`} onPress={onPlay} style={({ pressed }) => [styles.playButton, pressed ? styles.pressed : null]}><Feather name="play" size={18} color={theme.colors.ink}/><Text style={styles.playButtonText}>이 음악 듣기</Text></Pressable>
  </LinearGradient>;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${track.subtitle}, ${track.title}, ${reason}, 음악 듣기`} onPress={onPlay} style={({ pressed }) => [styles.track, pressed ? styles.pressed : null]}>
    <Image source={wellbeingArtwork[track.artwork]} contentFit="cover" transition={200} style={styles.trackImage}/>
    <View style={styles.trackCopy}><Text style={styles.trackTitle}>{track.subtitle}</Text><Text style={styles.trackMeta}>{track.title} · {formatSoundTime(track.durationSeconds)}</Text><Text style={styles.trackReason}>{reason}</Text></View>
    <View style={styles.trackPlay}><Feather name="play" size={17} color={theme.colors.scoreAccent}/></View>
  </Pressable>;
});

interface SoundRecommendationPanelProps { feeling: WellbeingFeeling | null; collectionTitle?: string; recommendations: WellbeingRecommendations | null; loading: boolean; error: string; onRetry: () => void; onPlay: (index: number) => void; }
export const SoundRecommendationPanel = memo(function SoundRecommendationPanel({ feeling, collectionTitle, recommendations, loading, error, onRetry, onPlay }: SoundRecommendationPanelProps) {
  if (!feeling || (!loading && !error && !recommendations)) return null;
  return <View style={styles.panel}>
    <View style={styles.sectionHeading}><Text accessibilityRole="header" style={styles.sectionTitle}>당신을 위한 사운드</Text><Text style={styles.moodTag}>{feeling.title}</Text></View>
    {loading ? <View accessibilityLiveRegion="polite" style={styles.loading}><ActivityIndicator color={theme.colors.scoreAccent}/><Text style={styles.loadingTitle}>지금 마음에 맞는 음악을 고르고 있어요</Text><Text style={styles.loadingCaption}>{collectionTitle ? `${collectionTitle} 컬렉션에서 3곡을 선곡해요` : '선택한 기분에 어울리는 3곡을 선곡해요'}</Text></View> : null}
    {error ? <View accessibilityLiveRegion="polite" style={styles.errorBox}><View style={styles.errorHeading}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={styles.errorText}>{error}</Text></View><Pressable accessibilityRole="button" onPress={onRetry} style={({ pressed }) => [styles.retryButton, pressed ? styles.pressed : null]}><Feather name="refresh-cw" size={16} color={theme.colors.white}/><Text style={styles.retryText}>다시 추천받기</Text></Pressable></View> : null}
    {recommendations && !loading ? <View style={styles.results}>
      <Text accessibilityLiveRegion="polite" style={styles.intro}>{recommendations.intro}</Text>
      <FlatList scrollEnabled={false} data={recommendations.tracks} keyExtractor={item => item.track.id} contentContainerStyle={styles.trackList} renderItem={({ item, index }) => <SoundTrackCard item={item} featured={index === 0} onPlay={() => onPlay(index)}/>}/>
      <Text style={styles.credit}>AI 맞춤 선곡 · 실제 기악 음원{ '\n' }Chris Zabriskie · Cylinders</Text>
    </View> : null}
  </View>;
});
const styles = StyleSheet.create({
  panel: { marginTop: theme.spacing.sm, gap: theme.spacing.md, marginBottom: theme.spacing.sm },
  sectionHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: theme.spacing.sm },
  sectionTitle: { fontSize: theme.type.section, color: theme.colors.white, fontWeight: '600', lineHeight: 26, includeFontPadding: false },
  moodTag: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.pill, backgroundColor: theme.colors.panelEnd, overflow: 'hidden' },
  results: { gap: theme.spacing.md },
  intro: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  trackList: { gap: theme.spacing.cardInset },
  featured: { padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, overflow: 'hidden', gap: theme.spacing.md },
  featuredTop: { flexDirection: 'row', alignItems: 'center', minHeight: theme.layout.soundMoodHeight, gap: theme.spacing.sm },
  featuredCopy: { flex: 1, minWidth: 0, gap: theme.spacing.sm },
  badge: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center' },
  badgeText: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 1.5, fontWeight: '600', includeFontPadding: false },
  featuredTitle: { color: theme.colors.white, fontSize: theme.type.title, fontWeight: '600', lineHeight: 32, includeFontPadding: false },
  originalTitle: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  featuredImage: { width: theme.layout.soundMoodHeight, height: theme.layout.soundMoodHeight, borderRadius: theme.radii.md },
  reason: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  playButton: { minHeight: theme.layout.controlHeight, borderRadius: theme.radii.pill, backgroundColor: theme.colors.scoreAccent, flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.cardInset },
  playButtonText: { color: theme.colors.ink, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  track: { minHeight: theme.layout.soundMoodHeight, padding: theme.spacing.cardInset, flexDirection: 'row', gap: theme.spacing.cardInset, alignItems: 'center', borderWidth: 1, borderColor: theme.colors.mediaBorder, borderRadius: theme.radii.md, backgroundColor: theme.colors.heroMid },
  trackImage: { width: theme.layout.soundTrackArtworkSize, height: theme.layout.soundTrackArtworkSize, borderRadius: theme.radii.sm },
  trackCopy: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  trackTitle: { color: theme.colors.white, fontSize: theme.type.section, fontWeight: '600', lineHeight: 26, includeFontPadding: false },
  trackMeta: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 18, includeFontPadding: false },
  trackReason: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  trackPlay: { width: theme.spacing.lg, alignItems: 'center' },
  empty: { marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm, paddingVertical: theme.spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.cardInset },
  emptyText: { flexShrink: 1, fontSize: theme.type.caption, lineHeight: 22, color: theme.colors.subtle, includeFontPadding: false },
  loading: { minHeight: theme.layout.soundArtworkSize, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.cardInset, backgroundColor: theme.colors.heroMid, borderColor: theme.colors.scoreBorder, borderWidth: 1, borderRadius: theme.radii.md, padding: theme.spacing.md },
  loadingTitle: { color: theme.colors.white, fontSize: theme.type.body, lineHeight: 26, textAlign: 'center', includeFontPadding: false },
  loadingCaption: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, textAlign: 'center', includeFontPadding: false },
  errorBox: { backgroundColor: theme.colors.dangerSurface, borderRadius: theme.radii.md, padding: theme.spacing.md, gap: theme.spacing.md },
  errorHeading: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'flex-start' },
  errorText: { flex: 1, color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  retryButton: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, borderWidth: 1, borderColor: theme.colors.error, borderRadius: theme.radii.pill },
  retryText: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  credit: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 20, textAlign: 'center', includeFontPadding: false },
  pressed: { opacity: 0.75, transform: [{ scale: 0.985 }] },
});
