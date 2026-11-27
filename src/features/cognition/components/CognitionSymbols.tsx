import React, { memo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon, Rect } from 'react-native-svg';
import { theme } from '@/shared/theme/theme';
import { cognitionSymbolNames, type CognitionSymbol } from '@/features/cognition/constants/cognition';
interface CognitionShapeProps { symbol: CognitionSymbol; size?: number; }
export const CognitionShape = memo(function CognitionShape({ symbol, size = 40 }: CognitionShapeProps) {
  const color = theme.colors.scoreAccent;
  return <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false}>
    {symbol === 'circle' ? <Circle cx="24" cy="24" r="17" fill="none" stroke={color} strokeWidth="3"/> : null}
    {symbol === 'square' ? <Rect x="8" y="8" width="32" height="32" rx="2" fill="none" stroke={color} strokeWidth="3"/> : null}
    {symbol === 'triangle' ? <Polygon points="24,5 43,40 5,40" fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round"/> : null}
    {symbol === 'diamond' ? <Polygon points="24,3 43,24 24,45 5,24" fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round"/> : null}
    {symbol === 'star' ? <Path d="M24 3 L30 17 L45 19 L34 29 L37 44 L24 36 L11 44 L14 29 L3 19 L18 17 Z" fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round"/> : null}
    {symbol === 'hexagon' ? <Polygon points="14,5 34,5 45,24 34,43 14,43 3,24" fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round"/> : null}
  </Svg>;
});
interface CognitionSequenceProps { symbols: CognitionSymbol[]; missing?: boolean; large?: boolean; }
export const CognitionSequence = memo(function CognitionSequence({ symbols, missing = false, large = false }: CognitionSequenceProps) {
  return <View style={styles.sequenceOuter}><FlatList horizontal data={symbols} keyExtractor={(item, index) => `${item}-${index}`} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.sequence} renderItem={({ item }) => <View accessible accessibilityLabel={cognitionSymbolNames[item]} style={[styles.sequenceShape, large ? styles.largeShape : null]}><CognitionShape symbol={item} size={large ? 56 : 32}/></View>} ListFooterComponent={missing ? <View style={styles.sequenceShape}><Text accessibilityLabel="빈칸" style={styles.question}>?</Text></View> : null}/></View>;
});
interface CognitionChoicesProps { options: CognitionSymbol[]; selected: CognitionSymbol[]; multiple?: boolean; onSelect: (value: CognitionSymbol) => void; }
export const CognitionChoices = memo(function CognitionChoices({ options, selected, multiple = false, onSelect }: CognitionChoicesProps) {
  return <FlatList data={options} scrollEnabled={false} numColumns={2} keyExtractor={item => item} columnWrapperStyle={styles.choiceRow} contentContainerStyle={styles.choices} renderItem={({ item }) => {
    const active = selected.includes(item);
    return <Pressable accessibilityRole={multiple ? 'checkbox' : 'radio'} accessibilityLabel={cognitionSymbolNames[item]} accessibilityState={{ checked: active }} onPress={() => onSelect(item)} style={({ pressed }) => [styles.choice, active ? styles.selected : null, pressed ? styles.pressed : null]}><CognitionShape symbol={item}/><Text style={styles.choiceText}>{cognitionSymbolNames[item]}{active ? ' · 선택' : ''}</Text></Pressable>;
  }}/>;
});
const styles = StyleSheet.create({
  sequenceOuter: { minHeight: 80, paddingVertical: theme.spacing.sm }, sequence: { alignItems: 'center', gap: theme.spacing.xs },
  sequenceShape: { minWidth: 40, height: 64, justifyContent: 'center', alignItems: 'center' }, largeShape: { minWidth: 72, height: 80 },
  question: { color: theme.colors.white, fontSize: theme.type.title, fontWeight: '600' }, choices: { gap: theme.spacing.sm }, choiceRow: { gap: theme.spacing.sm },
  choice: { flex: 1, minHeight: 104, borderWidth: 1, borderColor: theme.colors.hearingBorder, backgroundColor: theme.colors.hearingSurface, borderRadius: theme.radii.md, gap: theme.spacing.sm, padding: theme.spacing.cardInset, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: theme.colors.hearingSelected, borderColor: theme.colors.scoreAccent }, choiceText: { color: theme.colors.white, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false, textAlign: 'center' }, pressed: { opacity: 0.7 },
});
