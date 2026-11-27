import React, { memo } from 'react';
import { StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
interface HearingBackgroundProps { compact?: boolean; }
// Same colors and stops as the home canvas; absolute positioning keeps the
// gradient stationary behind scrolling, keyboard handling and safe-area padding.
export const HearingBackground = memo(function HearingBackground({ compact = false }: HearingBackgroundProps) {
  return <LinearGradient pointerEvents="none" accessible={false} colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} locations={compact ? [0, 0.35, 1] : [0, 0.72, 1]} style={StyleSheet.absoluteFillObject}/>;
});
