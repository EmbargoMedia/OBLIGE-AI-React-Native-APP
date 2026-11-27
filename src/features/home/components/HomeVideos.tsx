import React, { memo, useCallback } from 'react';
import { FlatList, ListRenderItemInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { useVideoCarousel } from '@/features/home/hooks/useVideoCarousel';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import type { HomeVideo } from '@/features/home/services/homeService';

interface VideoCardProps { video: HomeVideo; width: number; height: number; onPlay: (video: HomeVideo) => void; }
const VideoCard = memo(function VideoCard({ video, width, height, onPlay }: VideoCardProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${video.title}, 샘플 영상 재생`} onPress={() => onPlay(video)} style={({ pressed }) => [styles.card, { width, height }, pressed ? styles.pressed : null]}>
    <Image source={{ uri: video.poster }} contentFit="cover" contentPosition="center" style={StyleSheet.absoluteFillObject} transition={200} cachePolicy="memory-disk" accessible={false}/>
    <LinearGradient colors={[theme.colors.photoOverlayStart, theme.colors.photoOverlayMid, theme.colors.photoOverlayEnd]} style={StyleSheet.absoluteFillObject} pointerEvents="none"/>
    <View style={styles.top}>
      <View style={styles.badge}><Text style={styles.badgeText}>샘플 영상</Text></View>
      <View style={styles.play}><Feather name="play" size={18} color={theme.colors.white}/></View>
    </View>
    <View style={styles.copy}>
      <Text style={styles.title}>{video.title}</Text>
      <Text style={styles.caption}>{video.caption}</Text>
      <View style={styles.watch}><Text style={styles.watchText}>영상 보기</Text><Feather name="arrow-up-right" size={14} color={theme.colors.white}/></View>
    </View>
  </Pressable>;
});

interface HomeVideosProps { videos: HomeVideo[]; onPlay: (video: HomeVideo) => void; }
export const HomeVideos = memo(function HomeVideos({ videos, onPlay }: HomeVideosProps) {
  const { listRef, items, cardWidth, stride, onLayout, onScroll, onScrollBeginDrag, onScrollEndDrag, onMomentumScrollBegin, onMomentumScrollEnd, previous, next } = useVideoCarousel(videos);
  const { fontScale } = useAppViewport();
  const height = Math.max(theme.layout.videoCardHeight, theme.layout.videoCardHeight * fontScale);
  const renderItem = useCallback(({ item }: ListRenderItemInfo<HomeVideo>) => <VideoCard video={item} width={cardWidth} height={height} onPlay={onPlay}/>, [cardWidth, height, onPlay]);
  const getItemLayout = useCallback((_: unknown, index: number) => ({ length: stride, offset: stride * index, index }), [stride]);
  if (!videos.length) return null;
  return <View style={styles.section}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>잠깐의 쉼, 영상으로</Text>
      {videos.length > 1 ? <View style={styles.navigation}>
        <Pressable accessibilityRole="button" accessibilityLabel="이전 쉼 영상" onPress={previous} style={({ pressed }) => [styles.arrow, pressed ? styles.pressed : null]}>
          <Feather name="chevron-left" size={20} color={theme.colors.white}/>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="다음 쉼 영상, 계속 넘겨보기" onPress={next} style={({ pressed }) => [styles.arrow, pressed ? styles.pressed : null]}>
          <Feather name="chevron-right" size={20} color={theme.colors.white}/>
        </Pressable>
      </View> : null}
    </View>
    <View style={[styles.rail, { height }]} onLayout={onLayout}>
      <FlatList
        ref={listRef}
        data={items}
        horizontal
        renderItem={renderItem}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        getItemLayout={getItemLayout}
        initialScrollIndex={videos.length > 1 ? 2 : 0}
        snapToInterval={stride}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        onScrollBeginDrag={onScrollBeginDrag}
        onScrollEndDrag={onScrollEndDrag}
        onMomentumScrollBegin={onMomentumScrollBegin}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        extraData={cardWidth}
        style={[styles.list, { height }]}
      />
    </View>
  </View>;
});

const styles = StyleSheet.create({
  section: { marginTop: theme.spacing.lg, gap: theme.spacing.sm },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.xs },
  sectionTitle: { flex: 1, minWidth: 0, color: theme.colors.white, fontSize: theme.type.section, lineHeight: 26, fontWeight: '400', letterSpacing: -0.5, includeFontPadding: false },
  navigation: { flexShrink: 0, flexDirection: 'row', alignItems: 'center' },
  arrow: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  rail: { height: theme.layout.videoCardHeight, overflow: 'hidden', borderRadius: theme.radii.sm },
  list: { flexGrow: 0, flexShrink: 0, width: '100%' },
  card: { marginRight: theme.spacing.cardInset, borderRadius: theme.radii.sm, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.mediaBorder, backgroundColor: theme.colors.photoFallback, justifyContent: 'space-between' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: theme.spacing.cardInset, gap: theme.spacing.xs },
  badge: { paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.pill, backgroundColor: theme.colors.mediaShade },
  badgeText: { color: theme.colors.white, fontSize: theme.type.small, includeFontPadding: false },
  play: { width: theme.spacing.xl, height: theme.spacing.xl, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.white, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.mediaScrim },
  copy: { padding: theme.spacing.cardInset, gap: theme.spacing.xs },
  title: { color: theme.colors.white, fontSize: theme.type.mediaTitle, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  caption: { color: theme.colors.white, fontSize: theme.type.caption, lineHeight: 21, includeFontPadding: false },
  watch: { marginTop: theme.spacing.sm, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  watchText: { color: theme.colors.white, fontSize: theme.type.small, includeFontPadding: false },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
});
