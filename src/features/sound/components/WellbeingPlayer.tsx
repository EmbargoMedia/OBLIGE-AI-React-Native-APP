import React, { memo } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { theme } from '@/shared/theme/theme';
import { wellbeingArtwork, wellbeingVolumes } from '@/features/sound/constants/wellbeing';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import type { WellbeingPlaybackValue } from '@/features/sound/hooks/useWellbeingPlayback';
import { formatSoundTime } from '@/features/sound/services/wellbeingService';
import { SoundTimerOptions } from '@/features/sound/components/SoundTimerOptions';

interface WellbeingPlayerProps { player: WellbeingPlaybackValue; hideBackButton?: boolean; }
export const WellbeingPlayer = memo(function WellbeingPlayer({ player, hideBackButton = false }: WellbeingPlayerProps) {
  const { width } = useAppViewport();
  if (!player.track) return null;
  // Keep controls separated in landscape; the page scrolls rather than shrinking the timer.
  const size = Math.max(1, Math.min(theme.layout.soundRingMaxSize, width - theme.spacing.pageInset * 2));
  const radius = Math.max(1, size / 2 - theme.spacing.sm);
  const circumference = Math.PI * 2 * radius;
  const timed = player.minutes !== null;
  const timerProgress = timed ? (player.remaining ?? 0) / Math.max(1, (player.minutes ?? 1) * 60) : player.position / Math.max(1, player.duration);
  const progress = Math.max(0, Math.min(1, timerProgress));
  const trackProgress = Math.max(0, Math.min(1, player.position / Math.max(1, player.duration)));
  const busy = player.isLoading || player.isBuffering;
  const statusText = player.error ? '재생 버튼을 눌러 다시 시도해 주세요' : player.finished ? '오늘의 쉼을 마쳤어요' : busy ? '음악을 불러오는 중' : player.isPlaying ? timed && (player.remaining ?? 0) <= 10 ? '음량이 서서히 줄어들고 있어요' : '오롯이 나에게 집중하는 시간' : '잠시 멈춤';
  return <View style={styles.screen}>
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {hideBackButton ? <View style={styles.topRow}><Text style={styles.kicker}>LUNE SOUND</Text></View> : <View style={styles.topRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="이전 화면으로 돌아가기, 음악은 계속 재생됩니다" onPress={player.closePlayer} style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}><Feather name="chevron-left" size={22} color={theme.colors.white}/><Text style={styles.backText}>뒤로</Text></Pressable>
        <Text style={styles.kicker}>LUNE SOUND</Text>
      </View>}
      <View style={styles.heading}><Text accessibilityRole="header" style={styles.title}>{player.track.subtitle}</Text><Text style={styles.originalTitle}>{player.track.title}</Text><Text style={styles.artist}>{player.track.artist}</Text></View>
      <View style={styles.stage}>
        <View style={[styles.orbit, { width: size, height: size, borderRadius: size / 2 }]}>
          <Image source={wellbeingArtwork[player.track.artwork]} contentFit="cover" transition={200} style={styles.orbitArtwork}/>
          <LinearGradient pointerEvents="none" colors={[theme.colors.mediaShade, theme.colors.mediaScrim, theme.colors.heroMid]} style={StyleSheet.absoluteFillObject}/>
          <Svg pointerEvents="none" width={size} height={size} style={StyleSheet.absoluteFillObject}>
            <Circle cx={size / 2} cy={size / 2} r={radius} stroke={theme.colors.mediaBorder} strokeWidth={1.5} fill="none"/>
            <Circle cx={size / 2} cy={size / 2} r={radius} stroke={theme.colors.scoreAccent} strokeWidth={2} fill="none" strokeDasharray={`${circumference} ${circumference}`} strokeDashoffset={circumference * (1 - progress)} strokeLinecap="round" rotation={-90} originX={size / 2} originY={size / 2}/>
          </Svg>
          <View style={styles.timerCopy}>
            <Text style={styles.timerLabel}>{timed ? '남은 휴식 시간' : '연속 재생'}</Text>
            <Text accessibilityLabel={timed ? `남은 시간 ${formatSoundTime(player.remaining ?? 0)}` : `음악 재생 시간 ${formatSoundTime(player.position)}`} style={styles.countdown}>{formatSoundTime(timed ? player.remaining ?? 0 : player.position)}</Text>
          </View>
          <View style={styles.transport}>
            <Pressable accessibilityRole="button" accessibilityLabel="이전 음악" accessibilityState={{ disabled: player.isLoading || player.queue.length < 2 }} disabled={player.isLoading || player.queue.length < 2} onPress={() => void player.skip(-1)} style={({ pressed }) => [styles.transportSmall, pressed ? styles.pressed : null, player.isLoading ? styles.disabled : null]}><Feather name="skip-back" size={22} color={theme.colors.white}/></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={player.isLoading ? '음악을 불러오는 중' : player.isPlaying ? '음악 일시정지' : player.finished ? '휴식 다시 시작하기' : '음악 재생'} accessibilityState={{ disabled: player.isLoading }} disabled={player.isLoading} onPress={() => void player.togglePlayback()} style={({ pressed }) => [styles.mainControl, pressed ? styles.mainPressed : null]}>{busy ? <ActivityIndicator color={theme.colors.ink}/> : <Feather name={player.isPlaying ? 'pause' : 'play'} size={28} color={theme.colors.ink}/>}</Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="다음 음악" accessibilityState={{ disabled: player.isLoading || player.queue.length < 2 }} disabled={player.isLoading || player.queue.length < 2} onPress={() => void player.skip(1)} style={({ pressed }) => [styles.transportSmall, pressed ? styles.pressed : null, player.isLoading ? styles.disabled : null]}><Feather name="skip-forward" size={22} color={theme.colors.white}/></Pressable>
          </View>
        </View>
        <Text accessibilityLiveRegion="polite" style={[styles.status, player.finished ? styles.completed : null]}>{statusText}</Text>
      </View>
      <View style={styles.playbackRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="한 곡 반복 재생" accessibilityState={{ selected: player.repeat }} onPress={() => void player.toggleRepeat()} style={({ pressed }) => [styles.repeatButton, pressed ? styles.pressed : null]}><Feather name="repeat" size={17} color={player.repeat ? theme.colors.scoreAccent : theme.colors.subtle}/><Text style={[styles.repeatText, player.repeat ? styles.repeatSelected : null]}>한 곡 반복{player.repeat ? ' 켜짐' : ''}</Text></Pressable>
        <Text style={styles.queueCount}>{String(player.index + 1).padStart(2, '0')} / {String(player.queue.length).padStart(2, '0')}</Text>
      </View>
      <View style={styles.timeline}>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${trackProgress * 100}%` }]}/></View>
        <View style={styles.timeRow}><Text style={styles.timeText}>{formatSoundTime(player.position)}</Text><Text style={styles.timeText}>{formatSoundTime(player.duration)}</Text></View>
      </View>
      {player.error ? <View accessibilityLiveRegion="polite" style={styles.errorBox}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={styles.errorText}>{player.error}</Text></View> : null}
      <SoundTimerOptions minutes={player.minutes} onChange={player.setMinutes} label="자동 종료 타이머"/>
      <View style={styles.volumeSection}>
        <View style={styles.volumeHeading}><Feather name="volume-1" size={16} color={theme.colors.scoreAccent}/><Text style={styles.volumeLabel}>편안한 음량</Text></View>
        <View style={styles.volumeOptions}>
          <Pressable accessibilityRole="button" accessibilityLabel="음량 작게" accessibilityState={{ selected: player.volume === wellbeingVolumes[0].value }} onPress={() => void player.setVolume(wellbeingVolumes[0].value)} style={({ pressed }) => [styles.volumeOption, player.volume === wellbeingVolumes[0].value ? styles.volumeSelected : null, pressed ? styles.pressed : null]}><Text style={[styles.volumeText, player.volume === wellbeingVolumes[0].value ? styles.repeatSelected : null]}>작게</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="음량 보통" accessibilityState={{ selected: player.volume === wellbeingVolumes[1].value }} onPress={() => void player.setVolume(wellbeingVolumes[1].value)} style={({ pressed }) => [styles.volumeOption, player.volume === wellbeingVolumes[1].value ? styles.volumeSelected : null, pressed ? styles.pressed : null]}><Text style={[styles.volumeText, player.volume === wellbeingVolumes[1].value ? styles.repeatSelected : null]}>보통</Text></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="음량 조금 더" accessibilityState={{ selected: player.volume === wellbeingVolumes[2].value }} onPress={() => void player.setVolume(wellbeingVolumes[2].value)} style={({ pressed }) => [styles.volumeOption, player.volume === wellbeingVolumes[2].value ? styles.volumeSelected : null, pressed ? styles.pressed : null]}><Text style={[styles.volumeText, player.volume === wellbeingVolumes[2].value ? styles.repeatSelected : null]}>조금 더</Text></Pressable>
        </View>
        <Text style={styles.volumeHint}>편안하게 들리는 작은 음량으로 이용하세요.</Text>
      </View>
      <View style={styles.credits}>
        <Pressable accessibilityRole="link" accessibilityLabel="Chris Zabriskie 음원 출처 열기" onPress={() => void player.openCredits('source')} style={({ pressed }) => [styles.creditLink, pressed ? styles.pressed : null]}><Text style={styles.creditText}>Chris Zabriskie · Cylinders</Text><Feather name="external-link" size={12} color={theme.colors.subtle}/></Pressable>
        <Pressable accessibilityRole="link" accessibilityLabel="Creative Commons 저작자 표시 4.0 라이선스 열기" onPress={() => void player.openCredits('license')} style={({ pressed }) => [styles.creditLink, pressed ? styles.pressed : null]}><Text style={styles.creditText}>음원 라이선스 · CC BY 4.0</Text></Pressable>
      </View>
    </ScrollView>
  </View>;
});
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0 }, scroll: { flex: 1, minHeight: 0 },
  content: { paddingHorizontal: theme.spacing.pageInset, paddingBottom: theme.spacing.lg, gap: theme.spacing.md },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  backButton: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, paddingRight: theme.spacing.sm },
  backText: { color: theme.colors.subtle, fontSize: theme.type.caption, includeFontPadding: false },
  kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 2, fontWeight: '600', includeFontPadding: false },
  heading: { alignItems: 'center', gap: theme.spacing.xs },
  title: { color: theme.colors.white, fontSize: theme.type.title, fontWeight: '600', lineHeight: 32, includeFontPadding: false },
  originalTitle: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  artist: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  stage: { alignItems: 'center', gap: theme.spacing.md, paddingTop: theme.spacing.sm },
  orbit: { overflow: 'hidden', backgroundColor: theme.colors.heroMid, alignItems: 'center' },
  orbitArtwork: { ...StyleSheet.absoluteFillObject, opacity: 0.58 },
  timerCopy: { position: 'absolute', top: '23%', alignItems: 'center', gap: theme.spacing.sm },
  timerLabel: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, includeFontPadding: false },
  countdown: { color: theme.colors.white, fontSize: theme.type.soundTimer, lineHeight: 68, fontWeight: '600', fontVariant: ['tabular-nums'], letterSpacing: -2, includeFontPadding: false },
  transport: { position: 'absolute', bottom: theme.spacing.xl, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  transportSmall: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center' },
  mainControl: { width: theme.layout.soundPlaySize, height: theme.layout.soundPlaySize, borderRadius: theme.radii.pill, backgroundColor: theme.colors.scoreAccent, alignItems: 'center', justifyContent: 'center' },
  status: { color: theme.colors.subtle, textAlign: 'center', fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  completed: { color: theme.colors.success },
  playbackRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  repeatButton: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingRight: theme.spacing.cardInset },
  repeatText: { color: theme.colors.subtle, fontSize: theme.type.caption, includeFontPadding: false },
  repeatSelected: { color: theme.colors.scoreAccent },
  queueCount: { color: theme.colors.subtle, fontSize: theme.type.caption, fontVariant: ['tabular-nums'], includeFontPadding: false },
  timeline: { gap: theme.spacing.sm },
  progressTrack: { height: theme.spacing.xs, backgroundColor: theme.colors.mediaBorder, overflow: 'hidden', borderRadius: theme.radii.pill },
  progressFill: { height: '100%', backgroundColor: theme.colors.scoreAccent, borderRadius: theme.radii.pill },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  timeText: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 18, fontVariant: ['tabular-nums'], includeFontPadding: false },
  errorBox: { padding: theme.spacing.md, borderRadius: theme.radii.sm, backgroundColor: theme.colors.dangerSurface, gap: theme.spacing.sm, flexDirection: 'row', alignItems: 'flex-start' },
  errorText: { flex: 1, color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  volumeSection: { marginTop: theme.spacing.sm, gap: theme.spacing.sm },
  volumeHeading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  volumeLabel: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  volumeOptions: { flexDirection: 'row', gap: theme.spacing.sm },
  volumeOption: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.mediaBorder, backgroundColor: theme.colors.heroMid },
  volumeSelected: { backgroundColor: theme.colors.panelEnd, borderColor: theme.colors.scoreAccent },
  volumeText: { color: theme.colors.subtle, fontSize: theme.type.caption, fontWeight: '500', includeFontPadding: false },
  volumeHint: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  credits: { alignItems: 'center', marginTop: theme.spacing.sm },
  creditLink: { minHeight: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: theme.spacing.sm },
  creditText: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 18, includeFontPadding: false },
  disabled: { opacity: 0.4 }, pressed: { opacity: 0.6 }, mainPressed: { opacity: 0.75, transform: [{ scale: 0.96 }] },
});
