import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, type FlatList, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { soundBookScrollRates } from '@/features/soundbooks/constants/soundBookReader';

export interface SoundBookScrollTarget { bookId: string; pageIndex: number; index: number; request: number; }
export function useSoundBookReadingScroll(bookId: string, pageIndex: number, pageCount: number, goToPage: (index: number) => void, target: SoundBookScrollTarget | null = null) {
  const list = useRef<FlatList<string>>(null);
  const offset = useRef(0);
  const contentHeight = useRef(0);
  const viewportHeight = useRef(1);
  const [autoScroll, setAutoScroll] = useState(false);
  const [scrollRate, setScrollRate] = useState<number>(soundBookScrollRates[1]);
  const [scrollAttempt, setScrollAttempt] = useState(0);
  const targetAttempts = useRef(0);
  const targetMatches = Boolean(target && target.bookId === bookId && target.pageIndex === pageIndex);
  useEffect(() => { offset.current = 0; list.current?.scrollToOffset({ offset: 0, animated: false }); }, [bookId, pageIndex]);
  useEffect(() => { targetAttempts.current = 0; }, [target?.request]);
  const onScrollToIndexFailed = useCallback((info: { index: number; averageItemLength: number; highestMeasuredFrameIndex: number }) => {
    if (!targetMatches || info.index !== target?.index || targetAttempts.current >= 10) return;
    // FlatList needs measured variable-height rows. Approximate once, then
    // retry the exact index after it renders; never treat this offset as exact.
    list.current?.scrollToOffset({ offset: Math.max(0, info.averageItemLength * info.index), animated: false });
    setScrollAttempt(value => value + 1);
  }, [targetMatches, target]);
  useEffect(() => {
    if (!targetMatches || !target) return;
    const timer = setTimeout(() => {
      if (!list.current || targetAttempts.current >= 10) return;
      targetAttempts.current += 1;
      try { list.current.scrollToIndex({ index: target.index, animated: false, viewPosition: 0 }); }
      catch { if (targetAttempts.current < 10) setScrollAttempt(value => value + 1); }
    }, 120);
    return () => clearTimeout(timer);
  }, [bookId, pageIndex, target, targetMatches, scrollAttempt]);
  useFocusEffect(useCallback(() => () => setAutoScroll(false), []));
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') setAutoScroll(false); });
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!autoScroll) return;
    let previous = Date.now();
    let bottomSince = 0;
    const timer = setInterval(() => {
      if (contentHeight.current <= 0) return;
      const now = Date.now();
      const elapsed = Math.min(100, Math.max(0, now - previous)); previous = now;
      const maximum = Math.max(0, contentHeight.current - viewportHeight.current);
      if (offset.current >= maximum - 1) {
        if (!bottomSince) bottomSince = now;
        if (now - bottomSince >= 2500) {
          if (pageIndex < pageCount - 1) goToPage(pageIndex + 1);
          else setAutoScroll(false);
        }
        return;
      }
      bottomSince = 0;
      offset.current = Math.min(maximum, offset.current + scrollRate * elapsed / 1000);
      list.current?.scrollToOffset({ offset: offset.current, animated: false });
    }, 50);
    return () => clearInterval(timer);
  }, [autoScroll, scrollRate, pageIndex, pageCount, goToPage]);
  const onScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => { offset.current = Math.max(0, event.nativeEvent.contentOffset.y); }, []);
  const onContentSizeChange = useCallback((_width: number, height: number) => { contentHeight.current = Math.max(0, height); }, []);
  const onLayout = useCallback((event: LayoutChangeEvent) => { viewportHeight.current = Math.max(1, event.nativeEvent.layout.height); }, []);
  const stop = useCallback(() => setAutoScroll(false), []);
  const toggle = useCallback(() => setAutoScroll(value => !value), []);
  const changeRate = useCallback((rate: number) => { if (soundBookScrollRates.some(value => value === rate)) setScrollRate(rate); }, []);
  return { list, autoScroll, scrollRate, toggle, stop, changeRate, onScroll, onContentSizeChange, onLayout, onScrollToIndexFailed };
}
