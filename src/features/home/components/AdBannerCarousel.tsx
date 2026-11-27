import React, { memo, useCallback } from 'react';
import { FlatList, ListRenderItemInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { theme } from '@/shared/theme/theme';
import { useBannerCarousel } from '@/features/home/hooks/useBannerCarousel';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import type { HomeBanner } from '@/features/home/services/homeService';

interface BannerSlideProps { item: HomeBanner; width: number; height: number; compact: boolean; onPreview: (bannerId: string) => void; }
const BannerSlide = memo(function BannerSlide({ item, width, height, compact, onPreview }: BannerSlideProps) {
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={`샘플 광고 콘텐츠 읽기, ${item.title.replace('\n', ' ')}`}
    onPress={() => onPreview(item.id)}
    style={({ pressed }) => [styles.slide, compact ? styles.compactSlide : null, { width, height }, pressed ? styles.pressed : null]}
  >
    <Image source={{ uri: item.photo.uri }} style={StyleSheet.absoluteFillObject} contentFit="cover" transition={200} cachePolicy="memory-disk" accessible={false}/>
    <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, styles.shade]}/>
    <View style={styles.bannerTop}>
      <Text numberOfLines={1} style={styles.eyebrow}>{item.eyebrow}</Text>
      <View style={styles.badge}><Text style={styles.badgeText}>샘플 광고</Text></View>
    </View>
    <View style={styles.copy}>
      <Text numberOfLines={compact ? 1 : 2} style={[styles.title, compact ? styles.compactTitle : null]}>{compact ? item.title.replace(/\n/g, ' ') : item.title}</Text>
      {!compact ? <Text style={styles.caption}>{item.caption}</Text> : null}
    </View>
  </Pressable>;
});

interface PaginationDotProps { position: number; active: boolean; onSelect: (index: number) => void; }
const PaginationDot = memo(function PaginationDot({ position, active, onSelect }: PaginationDotProps) {
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={`${position + 1}번째 광고 보기`}
    accessibilityState={{ selected: active }}
    hitSlop={6}
    onPress={() => onSelect(position)}
    style={({ pressed }) => [styles.dotButton, pressed ? styles.pressed : null]}
  ><View style={[styles.dot, active ? styles.activeDot : null]}/></Pressable>;
});

interface AdBannerCarouselProps { banners: HomeBanner[]; onPreview: (bannerId: string) => void; compact?: boolean; embedded?: boolean; }
export const AdBannerCarousel = memo(function AdBannerCarousel({ banners, onPreview, compact = false, embedded = false }: AdBannerCarouselProps) {
  const { listRef, width, index, onLayout, goTo, onScrollEnd } = useBannerCarousel(banners.length);
  const { fontScale } = useAppViewport();
  const baseHeight = compact ? theme.layout.bannerHeight / 2 : theme.layout.bannerHeight;
  const height = Math.max(1, baseHeight * fontScale);
  const renderItem = useCallback(({ item }: ListRenderItemInfo<HomeBanner>) => <BannerSlide item={item} width={width} height={height} compact={compact} onPreview={onPreview}/>, [width, height, compact, onPreview]);
  const getItemLayout = useCallback((_: unknown, position: number) => ({ length: width, offset: width * position, index: position }), [width]);
  if (!banners.length) return null;
  return <View style={[styles.section, embedded ? styles.embeddedSection : null]}>
    <View style={[styles.viewport, { height }]}>
      <FlatList
        onLayout={onLayout}
        ref={listRef}
        data={banners}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        onMomentumScrollEnd={onScrollEnd}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        extraData={width}
        style={[styles.list, { height }]}
      />
    </View>
    <View style={styles.controls}>
      <Pressable accessibilityRole="button" accessibilityLabel="이전 광고" onPress={() => goTo((index + banners.length - 1) % banners.length)} style={({ pressed }) => [styles.arrow, pressed ? styles.pressed : null]}>
        <Feather name="chevron-left" size={18} color={theme.colors.white}/>
      </Pressable>
      <View style={styles.pagination}>
        <PaginationDot position={0} active={index === 0} onSelect={goTo}/>
        <PaginationDot position={1} active={index === 1} onSelect={goTo}/>
        <PaginationDot position={2} active={index === 2} onSelect={goTo}/>
        <PaginationDot position={3} active={index === 3} onSelect={goTo}/>
        <PaginationDot position={4} active={index === 4} onSelect={goTo}/>
      </View>
      <Text accessibilityLiveRegion="polite" accessibilityLabel={`광고 ${index + 1}, 전체 ${banners.length}개`} style={styles.counter}>{index + 1}/{banners.length}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="다음 광고" onPress={() => goTo((index + 1) % banners.length)} style={({ pressed }) => [styles.arrow, pressed ? styles.pressed : null]}>
        <Feather name="chevron-right" size={18} color={theme.colors.white}/>
      </Pressable>
    </View>
  </View>;
});

const styles = StyleSheet.create({
  section: { marginTop: theme.spacing.lg },
  embeddedSection: { marginTop: 0 },
  viewport: { height: theme.layout.bannerHeight, borderRadius: theme.radii.sm, overflow: 'hidden', backgroundColor: theme.colors.photoFallback, borderWidth: 1, borderColor: theme.colors.mediaBorder },
  list: { flexGrow: 0, flexShrink: 0, width: '100%' },
  slide: { justifyContent: 'space-between', padding: theme.spacing.md, backgroundColor: theme.colors.photoFallback },
  compactSlide: { padding: theme.spacing.sm },
  compactTitle: { fontSize: theme.type.section, lineHeight: 26 },
  shade: { backgroundColor: theme.colors.mediaShade },
  bannerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  eyebrow: { color: theme.colors.mediaMuted, fontSize: theme.type.small, letterSpacing: 1, fontWeight: '500', includeFontPadding: false, flexShrink: 1 },
  badge: { flexShrink: 0, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.pill, backgroundColor: theme.colors.mediaScrim, borderWidth: 1, borderColor: theme.colors.mediaBorder },
  badgeText: { color: theme.colors.white, fontSize: theme.type.small, includeFontPadding: false },
  copy: { gap: theme.spacing.xs, paddingBottom: theme.spacing.xs },
  title: { fontSize: theme.type.mediaTitle, fontWeight: '600', lineHeight: 26, color: theme.colors.white, includeFontPadding: false },
  caption: { fontSize: theme.type.caption, lineHeight: 20, color: theme.colors.white, includeFontPadding: false },
  controls: { minHeight: theme.layout.controlHeight, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  arrow: { flexShrink: 0, width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center' },
  pagination: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  dotButton: { flex: 1, maxWidth: theme.spacing.xl, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 6, height: 6, borderRadius: theme.radii.pill, backgroundColor: theme.colors.photoBorder },
  activeDot: { backgroundColor: theme.colors.photoSelected },
  counter: { flexShrink: 0, fontSize: theme.type.small, color: theme.colors.mediaMuted, marginLeft: theme.spacing.xs, includeFontPadding: false },
  pressed: { opacity: 0.7 },
});
