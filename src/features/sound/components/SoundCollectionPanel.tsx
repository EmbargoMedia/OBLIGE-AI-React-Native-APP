import React, { memo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellbeingCollectionArtwork } from '@/features/sound/constants/wellbeing';
import { formatSoundTime, type WellbeingCollection, type WellbeingTrack } from '@/features/sound/services/wellbeingService';

interface SoundCollectionPanelProps { collection: WellbeingCollection; tracks: WellbeingTrack[]; onPlay: (index?: number) => void; }
export const SoundCollectionPanel = memo(function SoundCollectionPanel({ collection, tracks, onPlay }: SoundCollectionPanelProps) {
  return <View style={styles.panel}>
    <View style={styles.heading}><Text accessibilityRole="header" style={styles.headingText}>컬렉션 수록곡</Text></View>
    <LinearGradient colors={[theme.colors.heroEnd, theme.colors.heroMid, theme.colors.heroStart]} style={styles.overview}>
      <Image source={wellbeingCollectionArtwork[collection.id]} contentFit="cover" transition={200} style={styles.image}/>
      <View style={styles.copy}><Text style={styles.english}>{collection.english}</Text><Text style={styles.title}>{collection.title}</Text><Text style={styles.meta}>{tracks.length}곡 · {formatSoundTime(tracks.reduce((total, track) => total + track.durationSeconds, 0))}</Text></View>
    </LinearGradient>
    <Text style={styles.description}>{collection.description}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${collection.title} 컬렉션 전체 듣기`} onPress={() => onPlay(0)} style={({ pressed }) => [styles.playAll, pressed ? styles.pressed : null]}><Feather name="play" size={17} color={theme.colors.scoreAccent}/><Text style={styles.playAllText}>컬렉션 전체 듣기</Text></Pressable>
    <FlatList data={tracks} scrollEnabled={false} keyExtractor={item => item.id} renderItem={({ item, index }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.subtitle}, ${item.title}, 음악 듣기`} onPress={() => onPlay(index)} style={({ pressed }) => [styles.track, pressed ? styles.pressed : null]}>
      <Text style={styles.index}>{String(index + 1).padStart(2, '0')}</Text><View style={styles.trackCopy}><Text style={styles.trackTitle}>{item.subtitle}</Text><Text style={styles.trackMeta}>{item.title} · {formatSoundTime(item.durationSeconds)}</Text></View><Feather name="play" size={17} color={theme.colors.scoreAccent}/>
    </Pressable>}/>
    <Text style={styles.credit}>Chris Zabriskie · Cylinders · CC BY 4.0</Text>
  </View>;
});
const styles = StyleSheet.create({
  panel: { gap: theme.spacing.cardInset, paddingTop: theme.spacing.sm },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  headingText: { color: theme.colors.white, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  overview: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.cardInset, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  image: { width: theme.layout.soundMoodHeight, height: theme.layout.soundMoodHeight, borderRadius: theme.radii.sm },
  copy: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  english: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 18, letterSpacing: 1, includeFontPadding: false },
  title: { color: theme.colors.white, fontSize: theme.type.title, lineHeight: 32, fontWeight: '600', includeFontPadding: false },
  meta: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  description: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  playAll: { borderWidth: 1, borderColor: theme.colors.scoreAccent, minHeight: theme.layout.controlHeight, borderRadius: theme.radii.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  playAllText: { color: theme.colors.scoreAccent, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  track: { minHeight: theme.layout.agentHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.cardInset, borderBottomWidth: 1, borderColor: theme.colors.mediaBorder },
  index: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, fontVariant: ['tabular-nums'], includeFontPadding: false },
  trackCopy: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  trackTitle: { color: theme.colors.white, fontSize: theme.type.body, lineHeight: 24, fontWeight: '500', includeFontPadding: false },
  trackMeta: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  credit: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
  pressed: { opacity: 0.7 },
});
