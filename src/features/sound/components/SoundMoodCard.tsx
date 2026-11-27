import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import type { WellbeingFeeling, WellbeingFeelingId } from '@/features/sound/services/wellbeingService';

const feelingIcons: Record<WellbeingFeelingId, React.ComponentProps<typeof Feather>['name']> = { calm: 'wind', happy: 'sun', tired: 'moon', anxious: 'cloud', stressed: 'activity', low: 'cloud-drizzle' };
interface SoundMoodCardProps { feeling: WellbeingFeeling; selected: boolean; onSelect: (feeling: WellbeingFeelingId) => void; }
export const SoundMoodCard = memo(function SoundMoodCard({ feeling, selected, onSelect }: SoundMoodCardProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${feeling.title}, ${feeling.caption}`} accessibilityState={{ selected }} onPress={() => onSelect(feeling.id)} style={({ pressed }) => [styles.card, selected ? styles.selected : null, pressed ? styles.pressed : null]}>
    <View style={styles.iconRow}><Feather name={feelingIcons[feeling.id]} size={22} color={selected ? theme.colors.scoreAccent : theme.colors.subtle}/>{selected ? <View style={styles.check}><Feather name="check" size={10} color={theme.colors.ink}/></View> : null}</View>
    <Text style={[styles.title, selected ? styles.selectedText : null]}>{feeling.title}</Text>
  </Pressable>;
});
const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 0, minHeight: theme.layout.agentHeight, borderWidth: 1, borderColor: theme.colors.mediaBorder, borderRadius: theme.radii.md, backgroundColor: theme.colors.heroMid, paddingVertical: theme.spacing.cardInset, paddingHorizontal: theme.spacing.sm, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm },
  selected: { backgroundColor: theme.colors.panelEnd, borderColor: theme.colors.scoreAccent },
  iconRow: { alignItems: 'center', justifyContent: 'center', width: theme.spacing.xl, height: theme.spacing.lg },
  check: { position: 'absolute', right: -theme.spacing.sm, top: -theme.spacing.xs, backgroundColor: theme.colors.scoreAccent, width: theme.spacing.md, height: theme.spacing.md, borderRadius: theme.radii.pill, alignItems: 'center', justifyContent: 'center' },
  title: { color: theme.colors.text, fontSize: theme.type.body, lineHeight: 24, fontWeight: '500', includeFontPadding: false },
  selectedText: { color: theme.colors.scoreAccent, fontWeight: '600' },
  pressed: { opacity: 0.7, transform: [{ scale: 0.97 }] },
});
