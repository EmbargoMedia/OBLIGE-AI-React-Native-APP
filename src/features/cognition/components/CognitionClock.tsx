import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { theme } from '@/shared/theme/theme';
import type { ClockStroke } from '@/features/cognition/constants/cognition';
import { useClockDrawing } from '@/features/cognition/hooks/useClockDrawing';
interface ClockPathsProps { strokes: ClockStroke[]; }
const ClockPaths = memo(function ClockPaths({ strokes }: ClockPathsProps) {
  return <>{strokes.map((stroke, index) => <Path key={index} d={stroke.length === 1 ? `M${stroke[0].x} ${stroke[0].y} l0.1 0.1` : stroke.map((point, position) => `${position ? 'L' : 'M'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ')} fill="none" stroke={theme.colors.clockInk} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>)}</>;
});
interface CognitionClockProps { strokes: ClockStroke[]; onStroke?: (stroke: ClockStroke) => void; onDrawingChange?: (value: boolean) => void; readOnly?: boolean; }
const ignoreStroke = (_stroke: ClockStroke) => undefined;
const ignoreDrawing = (_value: boolean) => undefined;
export const CognitionClock = memo(function CognitionClock({ strokes, onStroke = ignoreStroke, onDrawingChange = ignoreDrawing, readOnly = false }: CognitionClockProps) {
  const drawing = useClockDrawing(onStroke, onDrawingChange, readOnly);
  return <View style={styles.outer}><View onLayout={drawing.onLayout} {...drawing.panHandlers} accessible={readOnly} accessibilityLabel={readOnly ? '직접 그린 시계 · 전문가 평가 전' : '시계 그리기 영역. 손가락이나 마우스로 숫자와 바늘을 그리세요.'} style={styles.canvas}>
    <Svg pointerEvents="none" width="100%" height="100%" viewBox="0 0 320 320"><Circle cx="160" cy="160" r="144" fill="none" stroke={theme.colors.clockRule} strokeWidth="1.5"/><ClockPaths strokes={strokes}/><ClockPaths strokes={drawing.activeStroke.length ? [drawing.activeStroke] : []}/></Svg>
  </View></View>;
});
const styles = StyleSheet.create({ outer: { width: '100%', maxWidth: 400, alignSelf: 'center' }, canvas: { width: '100%', aspectRatio: 1, backgroundColor: theme.colors.clockPaper, borderRadius: theme.radii.md, overflow: 'hidden' } });
