import React, { memo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellbeingTimers } from '@/features/sound/constants/wellbeing';

interface SoundTimerOptionsProps { minutes: number | null; onChange: (minutes: number | null) => void; label?: string; }
export const SoundTimerOptions = memo(function SoundTimerOptions({ minutes, onChange, label = '쉬어갈 시간' }: SoundTimerOptionsProps) {
  return <View style={styles.block}>
    <View style={styles.labelRow}><Feather name="clock" size={14} color={theme.colors.scoreAccent}/><Text style={styles.label}>{label}</Text></View>
    <View style={styles.rail}>
      <FlatList horizontal data={wellbeingTimers} keyExtractor={item => item === null ? 'continuous' : String(item)} showsHorizontalScrollIndicator={false} style={styles.list} contentContainerStyle={styles.options} renderItem={({ item }) => {
        const selected = item === minutes;
        return <Pressable accessibilityRole="button" accessibilityLabel={item === null ? '연속 재생, 타이머 없음' : `${item}분 후 자동 종료`} accessibilityState={{ selected }} onPress={() => onChange(item)} style={({ pressed }) => [styles.option, selected ? styles.selected : null, pressed ? styles.pressed : null]}>
          {item === null ? <Feather name="repeat" size={16} color={selected ? theme.colors.scoreAccent : theme.colors.subtle}/> : null}
          <Text style={[styles.optionText, selected ? styles.selectedText : null]}>{item === null ? '계속' : `${item}분`}</Text>
        </Pressable>;
      }}/>
    </View>
  </View>;
});
const styles = StyleSheet.create({
  block: { gap: theme.spacing.sm },
  labelRow: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'center' },
  label: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  rail: { height: theme.layout.controlHeight },
  list: { flexGrow: 0 },
  options: { gap: theme.spacing.sm, alignItems: 'center' },
  option: { minWidth: 64, height: theme.layout.controlHeight, paddingHorizontal: theme.spacing.cardInset, borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.mediaBorder, backgroundColor: theme.colors.heroMid, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs },
  selected: { borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.panelEnd },
  optionText: { color: theme.colors.subtle, fontSize: theme.type.caption, fontWeight: '500', includeFontPadding: false },
  selectedText: { color: theme.colors.scoreAccent, fontWeight: '600' },
  pressed: { opacity: 0.65 },
});
