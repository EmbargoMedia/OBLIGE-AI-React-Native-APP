import React, { memo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { useHealthChatMedia } from '@/features/consultation/hooks/useHealthChatMedia';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import { YouTubePlayer } from '@/shared/ui/YouTubePlayer';
import type { HealthChatContent } from '@/features/consultation/services/healthChatContentService';

interface HealthChatMediaCardProps { content: HealthChatContent; allowPlayback: boolean; autoplayAllowed: boolean; }
export const HealthChatMediaCard = memo(function HealthChatMediaCard({ content, allowPlayback, autoplayAllowed }: HealthChatMediaCardProps) {
  const media = useHealthChatMedia(allowPlayback);
  const viewport = useAppViewport();
  const isVideo = content.mediaType === 'youtube';
  const viewerWidth = Math.max(1, viewport.width - theme.spacing.lg * 2);
  const viewerHeight = Math.max(1, viewport.height - theme.layout.controlHeight - theme.spacing.xxl * 2);
  return <View style={styles.card}>
    {isVideo && content.videoId ? <View style={styles.videoArea}>
      {allowPlayback && !media.viewerOpen ? <YouTubePlayer videoId={content.videoId} title={content.title} autoplay={content.autoplay && autoplayAllowed} startSeconds={media.startSeconds} onTime={media.onTime}/> : <Pressable accessibilityRole="button" accessibilityLabel={`${content.title} 영상 전체화면으로 보기`} onPress={media.openViewer} style={({ pressed }) => [styles.videoPlaceholder, pressed ? styles.pressed : null]}><Feather name="play-circle" size={40} color={theme.colors.white}/></Pressable>}
    </View> : media.imageError ? <View accessibilityRole="alert" style={styles.imageError}>
      <Feather name="alert-circle" size={24} color={theme.colors.error}/><Text style={styles.errorText}>이미지를 불러오지 못했습니다.</Text><Pressable accessibilityRole="button" accessibilityLabel="이미지 다시 불러오기" onPress={media.retryImage} style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}><Text style={styles.actionText}>다시 시도</Text></Pressable>
    </View> : <Pressable accessibilityRole="button" accessibilityLabel={`${content.title} 이미지 확대`} onPress={media.openViewer} style={({ pressed }) => [styles.imageButton, pressed ? styles.pressed : null]}>
      <Image key={media.imageAttempt} source={{ uri: content.imageUrl }} transition={200} contentFit="contain" onError={media.failImage} style={styles.image} accessibilityLabel={content.title}/>
      <View pointerEvents="none" style={styles.expandBadge}><Feather name="maximize-2" size={18} color={theme.colors.white}/></View>
    </Pressable>}
    <View style={styles.caption}><Text style={styles.title}>{content.title}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={isVideo ? '영상 전체화면 보기' : '이미지 확대 보기'} onPress={media.openViewer} style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}><Feather name="maximize" size={20} color={theme.colors.white}/></Pressable>
    </View>
    {media.viewerOpen ? <ScreenModal visible animationType="fade" presentationStyle="fullScreen" supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} onRequestClose={media.closeViewer}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.viewer}>
        <View style={styles.viewerHeader}>
          <Text accessibilityRole="header" numberOfLines={2} style={styles.viewerTitle}>{content.title}</Text>
          {isVideo && Platform.OS !== 'web' ? <Pressable accessibilityRole="button" accessibilityLabel="영상 가로 또는 세로 화면 전환" onPress={() => void media.rotate()} style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}><Feather name="rotate-cw" size={22} color={theme.colors.white}/></Pressable> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="확대 화면 닫기" onPress={media.closeViewer} style={({ pressed }) => [styles.iconButton, pressed ? styles.pressed : null]}><Feather name="x" size={24} color={theme.colors.white}/></Pressable>
        </View>
        {media.orientationError ? <View accessibilityRole="alert" style={styles.orientationError}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={styles.errorText}>{media.orientationError}</Text></View> : null}
        {isVideo && content.videoId ? <View style={styles.fullVideo}><YouTubePlayer expanded videoId={content.videoId} title={content.title} autoplay startSeconds={media.startSeconds} onTime={media.onTime}/></View> : <View style={styles.imageViewer}>
          {media.imageError ? <View accessibilityRole="alert" style={styles.imageError}><Feather name="alert-circle" size={24} color={theme.colors.error}/><Text style={styles.errorText}>이미지를 불러오지 못했습니다.</Text><Pressable accessibilityRole="button" onPress={media.retryImage} style={({ pressed }) => [styles.action, pressed ? styles.pressed : null]}><Text style={styles.actionText}>다시 시도</Text></Pressable></View> : <ScrollView style={styles.imageScroll} contentContainerStyle={styles.zoomContent} showsVerticalScrollIndicator={false}>
            <View style={{ height: Math.max(1, viewerHeight * media.zoom) }}><ScrollView horizontal style={styles.horizontalImage} contentContainerStyle={styles.zoomContent} showsHorizontalScrollIndicator={false}>
              <Image key={media.imageAttempt} source={{ uri: content.imageUrl }} transition={200} contentFit="contain" onError={media.failImage} style={{ width: Math.max(1, viewerWidth * media.zoom), height: Math.max(1, viewerHeight * media.zoom) }} accessibilityLabel={content.title}/>
            </ScrollView></View>
          </ScrollView>}
          <View style={styles.zoomControls}>
            <Pressable accessibilityRole="button" accessibilityLabel="이미지 축소" accessibilityState={{ disabled: media.zoom <= 1 }} disabled={media.zoom <= 1} onPress={media.zoomOut} style={({ pressed }) => [styles.iconButton, media.zoom <= 1 ? styles.disabled : null, pressed ? styles.pressed : null]}><Feather name="minus" size={22} color={theme.colors.white}/></Pressable>
            <Text accessibilityLiveRegion="polite" style={styles.actionText}>{Math.round(media.zoom * 100)}%</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="이미지 확대" accessibilityState={{ disabled: media.zoom >= 3 }} disabled={media.zoom >= 3} onPress={media.zoomIn} style={({ pressed }) => [styles.iconButton, media.zoom >= 3 ? styles.disabled : null, pressed ? styles.pressed : null]}><Feather name="plus" size={22} color={theme.colors.white}/></Pressable>
          </View>
        </View>}
      </SafeAreaView>
    </ScreenModal> : null}
  </View>;
});
const styles = StyleSheet.create({
  card: { width: '100%', minWidth: 0, borderRadius: theme.radii.lg, overflow: 'hidden', backgroundColor: theme.colors.chatAssistant },
  videoArea: { minHeight: theme.layout.youtubeMinHeight, backgroundColor: theme.colors.chatAssistant },
  videoPlaceholder: { width: '100%', minHeight: theme.layout.youtubeMinHeight, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.chatAssistant },
  caption: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, paddingLeft: theme.spacing.md, paddingRight: theme.spacing.xs },
  title: { flex: 1, minWidth: 0, color: theme.colors.white, fontSize: theme.type.body, lineHeight: 26, fontWeight: '500', paddingVertical: theme.spacing.sm, includeFontPadding: false },
  imageButton: { margin: theme.spacing.md, borderRadius: theme.radii.md, overflow: 'hidden' },
  image: { width: '100%', aspectRatio: 4 / 3, backgroundColor: theme.colors.chatAssistant },
  expandBadge: { position: 'absolute', bottom: theme.spacing.sm, right: theme.spacing.sm, padding: theme.spacing.sm, borderRadius: theme.radii.sm, backgroundColor: theme.colors.mediaShade },
  iconButton: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.chatInput, flexShrink: 0 },
  viewer: { flex: 1, minHeight: 0, backgroundColor: theme.colors.background },
  viewerHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, gap: theme.spacing.sm, flexShrink: 0 },
  viewerTitle: { flex: 1, minWidth: 0, color: theme.colors.white, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  fullVideo: { flex: 1, minHeight: 0, width: '100%' },
  imageViewer: { flex: 1, minHeight: 0, paddingHorizontal: theme.spacing.lg },
  imageScroll: { flex: 1, minHeight: 0 },
  horizontalImage: { height: '100%', width: '100%' },
  zoomContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  zoomControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: theme.spacing.sm, gap: theme.spacing.lg },
  imageError: { minHeight: theme.layout.youtubeMinHeight, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.md, gap: theme.spacing.sm },
  errorText: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false, flexShrink: 1 },
  orientationError: { flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md, gap: theme.spacing.sm },
  action: { minHeight: theme.layout.controlHeight, justifyContent: 'center', alignItems: 'center', paddingHorizontal: theme.spacing.md, borderRadius: theme.radii.sm, backgroundColor: theme.colors.chatInput },
  actionText: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false },
  pressed: { opacity: 0.65 }, disabled: { opacity: 0.5 },
});
