import React, { memo, useCallback } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { VideoView } from 'expo-video';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { useStockVideo } from '@/features/home/hooks/useStockVideo';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import type { HomeVideo } from '@/features/home/services/homeService';

interface VideoPreviewModalProps { video: HomeVideo; onClose: () => void; }
export const VideoPreviewModal = memo(function VideoPreviewModal({ video, onClose }: VideoPreviewModalProps) {
  const { player, status, error, pause } = useStockVideo(video.uri);
  const { width, height, fontScale } = useAppViewport();
  const playerHeight = Math.max(theme.layout.videoCardHeight * fontScale, Math.min(height * 0.55, Math.min(width, theme.layout.homeMaxWidth) * 0.75));
  const close = useCallback(() => { pause(); onClose(); }, [pause, onClose]);
  return <ScreenModal visible animationType="fade" onRequestClose={close} presentationStyle="fullScreen" supportedOrientations={['portrait', 'landscape-left', 'landscape-right']}>
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.screen}>
      <ScrollView style={sharedStyles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.heading}><Text style={styles.kicker}>OBLIGE · 샘플 영상</Text><Text accessibilityRole="header" style={styles.title}>{video.title}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="영상 닫기" onPress={close} style={({ pressed }) => [styles.close, pressed ? styles.pressed : null]}><Feather name="x" size={24} color={theme.colors.white}/></Pressable>
        </View>
        <View style={[styles.playerArea, { height: playerHeight }]}>
          <VideoView player={player} style={styles.video} contentFit="contain" nativeControls allowsFullscreen/>
          {status === 'loading' || status === 'idle' ? <View pointerEvents="none" style={styles.loading}><ActivityIndicator color={theme.colors.white} size="large"/><Text accessibilityLiveRegion="polite" style={[styles.body, styles.center]}>영상을 불러오는 중입니다.</Text></View> : null}
          {status === 'error' ? <View style={styles.error}><ScrollView style={sharedStyles.scroll} contentContainerStyle={styles.errorContent} nestedScrollEnabled showsVerticalScrollIndicator={false}>
            <Feather name="alert-circle" size={28} color={theme.colors.error}/><Text accessibilityRole="alert" style={styles.errorText}>{error || '영상을 불러오지 못했습니다. 잠시 후 다시 열어주세요.'}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="홈 화면으로 돌아가기" onPress={close} style={({ pressed }) => [styles.back, pressed ? styles.pressed : null]}><Text style={[styles.body, styles.center]}>홈 화면으로 돌아가기</Text></Pressable>
          </ScrollView></View> : null}
        </View>
        <View style={styles.footer}><Text style={styles.body}>{video.caption}</Text><Text style={styles.credit}>{video.credit}</Text><Text style={styles.credit}>무료 스톡 영상 · 의료·치료 콘텐츠가 아닙니다.</Text></View>
      </ScrollView>
    </SafeAreaView>
  </ScreenModal>;
});
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: theme.colors.background },
  content: { flexGrow: 1, width: '100%', maxWidth: theme.layout.homeMaxWidth, alignSelf: 'center' },
  header: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.pageInset, paddingVertical: theme.spacing.md },
  heading: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  kicker: { color: theme.colors.mediaMuted, fontSize: theme.type.small, letterSpacing: 1, includeFontPadding: false },
  title: { color: theme.colors.white, fontSize: theme.type.mediaTitle, fontWeight: '600', lineHeight: 28, includeFontPadding: false },
  close: { flexShrink: 0, width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.pill, backgroundColor: theme.colors.surfaceRaised },
  playerArea: { flexGrow: 1, flexShrink: 0, minHeight: theme.layout.videoCardHeight, overflow: 'hidden' },
  video: { height: '100%', width: '100%' },
  loading: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.lg, gap: theme.spacing.md, backgroundColor: theme.colors.mediaScrim },
  error: { ...StyleSheet.absoluteFillObject, backgroundColor: theme.colors.background },
  errorContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.md, padding: theme.spacing.lg },
  errorText: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, textAlign: 'center', includeFontPadding: false },
  back: { minHeight: theme.layout.controlHeight, paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.surfaceRaised, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.mediaBorder },
  footer: { flexShrink: 0, padding: theme.spacing.pageInset, gap: theme.spacing.sm },
  body: { fontSize: theme.type.body, color: theme.colors.white, lineHeight: 26, includeFontPadding: false },
  credit: { fontSize: theme.type.small, color: theme.colors.mediaMuted, lineHeight: 20, includeFontPadding: false },
  center: { textAlign: 'center' }, pressed: { opacity: 0.7 },
});
