import { useCallback, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import { useKeyboardState } from '@/shared/hooks/useKeyboardState';

export function useHeaderLayout() {
  const { height } = useAppViewport();
  const { keyboardVisible } = useKeyboardState();
  const [headerWidth, setHeaderWidth] = useState(375);
  const compact = height < 500 || keyboardVisible;
  const inset = compact ? theme.spacing.cardInset : theme.spacing.md;
  const available = headerWidth - inset * 2;
  const logoWidth = Math.max(1, Math.min(compact ? theme.layout.compactLogoWidth : theme.layout.logoWidth, available));
  const onLayout = useCallback((event: LayoutChangeEvent) => setHeaderWidth(Math.max(1, event.nativeEvent.layout.width)), []);
  return { compact, logoWidth, onLayout };
}
