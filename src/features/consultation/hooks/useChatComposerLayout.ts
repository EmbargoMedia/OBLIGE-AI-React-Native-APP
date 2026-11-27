import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, type LayoutChangeEvent } from 'react-native';

// Keep the input tools scrollable in short windows without displacing the fixed navigation.
export function useChatComposerLayout() {
  const scrollRef = useRef<ScrollView>(null);
  const [screenHeight, setScreenHeight] = useState(500);
  const [contentHeight, setContentHeight] = useState(150);
  const height = Math.max(1, Math.min(contentHeight, screenHeight * 0.7));
  const onScreenLayout = useCallback((event: LayoutChangeEvent) => {
    setScreenHeight(Math.max(1, event.nativeEvent.layout.height));
  }, []);
  const onContentSizeChange = useCallback((_width: number, nextHeight: number) => {
    setContentHeight(Math.max(1, nextHeight));
  }, []);
  useEffect(() => {
    if (contentHeight <= height) return;
    const frame = requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: false }));
    return () => cancelAnimationFrame(frame);
  }, [contentHeight, height]);
  return { scrollRef, height, onScreenLayout, onContentSizeChange };
}
