import React, { memo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import type { HearingSharePlatform } from '@/features/hearing/constants/hearingTest';
const targets: { value: HearingSharePlatform; label: string; icon?: React.ComponentProps<typeof FontAwesome>['name']; letter?: string }[] = [
  { value: 'kakao', label: '카카오톡', icon: 'comment' }, { value: 'naver', label: '네이버', letter: 'N' },
  { value: 'whatsapp', label: 'WhatsApp', icon: 'whatsapp' }, { value: 'wechat', label: 'WeChat', icon: 'wechat' },
];
interface HearingShareOptionsProps { enabled: boolean; busy: boolean; onShare: (platform: HearingSharePlatform) => void; }
export const HearingShareOptions = memo(function HearingShareOptions({ enabled, busy, onShare }: HearingShareOptionsProps) {
  return <FlatList data={targets} numColumns={2} scrollEnabled={false} keyExtractor={item => item.value} contentContainerStyle={s.optionList} columnWrapperStyle={styles.row} renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.label}로 결과 공유`} accessibilityState={{ disabled: !enabled || busy }} disabled={!enabled || busy} onPress={() => onShare(item.value)} style={({ pressed }) => [styles.target, pressed ? s.pressed : null, !enabled || busy ? s.disabled : null]}><View style={styles.mark}>{item.letter ? <Text style={styles.letter}>{item.letter}</Text> : <FontAwesome name={item.icon ?? 'comment'} size={28} color={theme.colors.hearingText}/>}</View><Text style={s.body}>{item.label}</Text></Pressable>}/>;
});
const styles = StyleSheet.create({
  row: { gap: theme.spacing.sm },
  target: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight + theme.spacing.xl, padding: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.hearingBorder, borderRadius: theme.radii.md, backgroundColor: theme.colors.hearingSurface, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  mark: { height: theme.spacing.xl, justifyContent: 'center', alignItems: 'center' },
  letter: { color: theme.colors.hearingText, fontSize: theme.type.title, fontWeight: '700', includeFontPadding: false },
});
