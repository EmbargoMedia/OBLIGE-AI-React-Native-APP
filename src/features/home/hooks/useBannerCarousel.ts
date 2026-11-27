import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import type { HomeBanner } from '@/features/home/services/homeService';

export function useBannerCarousel(count: number) {
  const listRef = useRef<FlatList<HomeBanner>>(null);
  const [width, setWidth] = useState(335);
  const [index, setIndex] = useState(0);
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    setWidth(Math.max(1, event.nativeEvent.layout.width || 335));
  }, []);
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: index * width, animated: false });
  }, [width]);
  const goTo = useCallback((position: number) => {
    const next = Math.min(Math.max(0, position), Math.max(0, count - 1));
    setIndex(next);
    listRef.current?.scrollToOffset({ offset: next * width, animated: true });
  }, [count, width]);
  const onScrollEnd = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.min(Math.max(0, count - 1), Math.max(0, Math.round(event.nativeEvent.contentOffset.x / width))));
  }, [count, width]);
  return { listRef, width, index, onLayout, goTo, onScrollEnd };
}
