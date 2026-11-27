import React, { memo } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { Button, Field } from '@/shared/ui/Controls';
interface HearingButtonProps extends React.ComponentProps<typeof Button> {}
export const HearingButton = memo(function HearingButton(props: HearingButtonProps) { return <Button {...props} appearance="hearing"/>; });
interface HearingFieldProps extends React.ComponentProps<typeof Field> {}
export const HearingField = memo(function HearingField(props: HearingFieldProps) { return <Field {...props} appearance="hearing"/>; });
interface HearingCheckProps { label: string; value: boolean; onChange: () => void; disabled?: boolean; }
export const HearingCheck = memo(function HearingCheck({ label, value, onChange, disabled = false }: HearingCheckProps) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} disabled={disabled} onPress={onChange} style={({ pressed }) => [s.choice, value ? s.selected : null, pressed ? s.pressed : null, disabled ? s.disabled : null]}><View style={[s.checkbox, value ? s.checked : null]}>{value ? <Feather name="check" size={16} color={theme.colors.ink}/> : null}</View><Text style={s.optionText}>{label}</Text></Pressable>;
});
interface HearingChoicesProps { label: string; options: readonly string[]; value: string | readonly string[]; onChange: (value: string) => void; multiple?: boolean; }
export const HearingChoices = memo(function HearingChoices({ label, options, value, onChange, multiple = false }: HearingChoicesProps) {
  return <View style={s.stack}><Text style={s.section}>{label}</Text><FlatList data={options} scrollEnabled={false} keyExtractor={item => item} contentContainerStyle={s.optionList} renderItem={({ item }) => { const selected = multiple ? (value as readonly string[]).includes(item) : value === item; return <Pressable accessibilityRole={multiple ? 'checkbox' : 'radio'} accessibilityLabel={item} accessibilityState={multiple ? { checked: selected } : { selected, checked: selected }} onPress={() => onChange(item)} style={({ pressed }) => [s.choice, selected ? s.selected : null, pressed ? s.pressed : null]}><Feather name={selected ? 'check-circle' : 'circle'} size={20} color={selected ? theme.colors.hearingAccent : theme.colors.hearingSubtle}/><Text style={s.optionText}>{item}</Text></Pressable>; }}/></View>;
});
interface HearingProgressProps { label: string; current: number; total: number; }
export const HearingProgress = memo(function HearingProgress({ label, current, total }: HearingProgressProps) {
  const percentage = Math.min(100, Math.max(0, current / Math.max(1, total) * 100));
  return <View style={s.stack} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: total, now: current }}><View style={s.between}><Text style={s.caption}>{label}</Text><Text style={s.kicker}>{current}/{total}</Text></View><View style={s.track}><View style={[s.fill, { width: `${percentage}%` }]}/></View></View>;
});
