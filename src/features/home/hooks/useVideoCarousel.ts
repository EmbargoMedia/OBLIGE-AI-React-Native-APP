import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { getLoopingVideos, type HomeVideo } from '@/features/home/services/homeService';

export function useVideoCarousel(videos: HomeVideo[]) {
  const listRef = useRef<FlatList<HomeVideo>>(null);
  const [viewportWidth, setViewportWidth] = useState(335);
  const cardWidth = Math.max(1, Math.min(viewportWidth, Math.max(200, (viewportWidth - theme.spacing.cardInset) * 0.62)));
  const stride = cardWidth + theme.spacing.cardInset;
  const padding = videos.length > 1 ? 2 : 0;
  const items = useMemo(() => getLoopingVideos(videos), [videos]);
  const position = useRef(padding);
  const offset = useRef(padding * stride);
  const dragging = useRef(false);
  const momentum = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const settle = useCallback(() => {
    clearTimer();
    if (!videos.length) return;
    const physical = Math.round(Math.max(0, offset.current) / stride);
    const normal = videos.length > 1
      ? ((physical - padding) % videos.length + videos.length) % videos.length + padding
      : 0;
    position.current = normal;
    if (normal !== physical) {
      offset.current = normal * stride;
      listRef.current?.scrollToOffset({ offset: offset.current, animated: false });
    }
  }, [clearTimer, videos.length, padding, stride]);
  const scheduleSettle = useCallback(() => {
    clearTimer();
    timer.current = setTimeout(settle, 180);
  }, [clearTimer, settle]);
  useEffect(() => {
    position.current = padding;
    offset.current = padding * stride;
    const frame = requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: offset.current, animated: false });
    });
    return () => { cancelAnimationFrame(frame); clearTimer(); };
  }, [padding, stride, clearTimer]);
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    setViewportWidth(Math.max(1, event.nativeEvent.layout.width || 335));
  }, []);
  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    offset.current = event.nativeEvent.contentOffset.x;
    if (!dragging.current && !momentum.current) scheduleSettle();
  }, [scheduleSettle]);
  const onScrollBeginDrag = useCallback(() => { dragging.current = true; clearTimer(); }, [clearTimer]);
  const onScrollEndDrag = useCallback(() => { dragging.current = false; scheduleSettle(); }, [scheduleSettle]);
  const onMomentumScrollBegin = useCallback(() => { momentum.current = true; clearTimer(); }, [clearTimer]);
  const onMomentumScrollEnd = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    momentum.current = false;
    offset.current = event.nativeEvent.contentOffset.x;
    settle();
  }, [settle]);
  const move = useCallback((direction: number) => {
    if (videos.length < 2) return;
    clearTimer();
    const current = ((position.current - padding) % videos.length + videos.length) % videos.length + padding;
    position.current = current + direction;
    offset.current = position.current * stride;
    listRef.current?.scrollToOffset({ offset: offset.current, animated: true });
    scheduleSettle();
  }, [videos.length, padding, stride, clearTimer, scheduleSettle]);
  const previous = useCallback(() => move(-1), [move]);
  const next = useCallback(() => move(1), [move]);
  return { listRef, items, cardWidth, stride, onLayout, onScroll, onScrollBeginDrag, onScrollEndDrag, onMomentumScrollBegin, onMomentumScrollEnd, previous, next };
}
