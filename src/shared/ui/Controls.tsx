import React, { memo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type StyleProp, type ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { useInputFocus } from '@/shared/hooks/useInputFocus';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
export type IconName = React.ComponentProps<typeof Feather>['name'];
interface ButtonProps { appearance?: 'default' | 'hearing'; label: string; onPress: () => void; busy?: boolean; disabled?: boolean; secondary?: boolean; destructive?: boolean; icon?: IconName; leftElement?: React.ReactNode; style?: StyleProp<ViewStyle>; }
export const Button = memo(function Button({ label, onPress, busy = false, disabled = false, secondary = false, destructive = false, icon, leftElement, style, appearance = 'default' }: ButtonProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress} style={({ pressed }) => [styles.button, secondary ? styles.secondary : null, destructive ? styles.destructive : null, appearance === 'hearing' ? styles.hearingButton : null, appearance === 'hearing' && !secondary ? styles.hearingPrimary : null, appearance === 'hearing' && destructive ? styles.hearingDestructive : null, disabled || busy ? styles.disabled : null, pressed ? styles.pressed : null, style]}>
    {busy ? <ActivityIndicator color={theme.colors.white}/> : leftElement ? leftElement : icon ? <Feather name={icon} size={18} color={theme.colors.white}/> : null}<Text style={styles.buttonLabel}>{label}</Text>
  </Pressable>;
});
interface IconButtonProps { icon: IconName; label: string; onPress: () => void; color?: string; disabled?: boolean; }
export const IconButton = memo(function IconButton({ icon, label, onPress, color = theme.colors.subtle, disabled = false }: IconButtonProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.iconButton, pressed || disabled ? styles.disabled : null]}><Feather name={icon} size={20} color={color}/></Pressable>;
});
interface FieldProps extends TextInputProps { appearance?: 'default' | 'hearing'; label: string; hideLabel?: boolean; containerStyle?: StyleProp<ViewStyle>; }
export const Field = memo(function Field({ label, hideLabel = false, style, containerStyle, multiline, onFocus, onBlur, appearance = 'default', ...props }: FieldProps) {
  const focus = useInputFocus(onFocus, onBlur);
  return <View style={[styles.fieldWrap, containerStyle]}>{hideLabel ? null : <Text style={[styles.fieldLabel, appearance === 'hearing' ? styles.hearingFieldLabel : null]}>{label}</Text>}<TextInput {...props} onFocus={focus.handleFocus} onBlur={focus.handleBlur} multiline={multiline} accessibilityLabel={label} placeholderTextColor={appearance === 'hearing' ? theme.colors.hearingSubtle : theme.colors.muted} selectionColor={appearance === 'hearing' ? theme.colors.hearingAccent : theme.colors.primaryLight} style={[styles.input, focus.focused ? styles.inputFocused : null, appearance === 'hearing' ? styles.hearingInput : null, appearance === 'hearing' && focus.focused ? styles.hearingInputFocused : null, multiline ? styles.multiline : null, style]}/></View>;
});
interface InfoStateProps { title: string; description?: string; loading?: boolean; error?: boolean; onRetry?: () => void; }
export const InfoState = memo(function InfoState({ title, description, loading = false, error = false, onRetry }: InfoStateProps) {
  return <View style={styles.info}>{loading ? <ActivityIndicator color={theme.colors.primaryLight}/> : <Feather name={error ? 'alert-circle' : 'feather'} color={error ? theme.colors.error : theme.colors.gold} size={28}/>}<Text accessibilityLiveRegion="polite" style={[sharedStyles.sectionTitle, styles.center, error ? sharedStyles.error : null]}>{title}</Text>{description ? <Text style={[sharedStyles.subtle, styles.center]}>{description}</Text> : null}{onRetry ? <Button label="다시 불러오기" secondary onPress={onRetry}/> : null}</View>;
});
interface TabsProps<T extends string> { value: T; onChange: (value: T) => void; options: { value: T; label: string }[]; }
export function SegmentedTabs<T extends string>({ value, onChange, options }: TabsProps<T>) {
  const { fontScale } = useAppViewport();
  const height = Math.max(theme.layout.controlHeight, theme.type.caption * 1.6 * fontScale + theme.spacing.lg);
  return <View style={[styles.tabsOuter, { height }]}><FlatList horizontal style={styles.tabsList} data={options} keyExtractor={item => item.value} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs} renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityState={{ selected: value === item.value }} onPress={() => onChange(item.value)} style={({ pressed }) => [styles.tab, { height }, value === item.value ? styles.tabSelected : null, pressed ? styles.pressed : null]}><Text style={[styles.tabLabel, value === item.value ? styles.selectedLabel : null]}>{item.label}</Text></Pressable>}/></View>;
}
const styles = StyleSheet.create({
  button: { minHeight: 48, borderRadius: theme.radii.pill, backgroundColor: theme.colors.primary, paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.cardInset, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, borderWidth: 1, borderColor: theme.colors.primaryLight },
  secondary: { backgroundColor: theme.colors.surfaceRaised, borderColor: theme.colors.border }, destructive: { backgroundColor: theme.colors.dangerSurface, borderColor: theme.colors.error },
  hearingButton: { backgroundColor: theme.colors.hearingSurface, borderColor: theme.colors.hearingBorder },
  hearingPrimary: { backgroundColor: theme.colors.hearingSelected, borderColor: theme.colors.hearingAccent, borderWidth: 1 },
  hearingDestructive: { borderColor: theme.colors.error },
  hearingInput: { backgroundColor: theme.colors.hearingRaised, color: theme.colors.hearingText, borderColor: theme.colors.hearingBorder },
  hearingInputFocused: { borderColor: theme.colors.hearingAccent, borderWidth: 1 },
  hearingFieldLabel: { color: theme.colors.hearingSubtle, fontSize: theme.type.body, lineHeight: 26 },
  buttonLabel: { color: theme.colors.white, fontWeight: '600', fontSize: theme.type.body, includeFontPadding: false, flexShrink: 1, textAlign: 'center' },
  disabled: { opacity: 0.5 }, pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
  iconButton: { flexShrink: 0, width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.pill },
  fieldWrap: { minWidth: 0, flexShrink: 0, gap: theme.spacing.sm }, fieldLabel: { color: theme.colors.subtle, fontSize: theme.type.caption, fontWeight: '500' },
  input: { minHeight: 48, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.input, borderRadius: theme.radii.sm, padding: theme.spacing.cardInset, color: theme.colors.text, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  inputFocused: { borderColor: theme.colors.primaryLight },
  multiline: { minHeight: 112, textAlignVertical: 'top' },
  info: { alignItems: 'center', paddingVertical: theme.spacing.xl, paddingHorizontal: theme.spacing.md, gap: theme.spacing.md }, center: { textAlign: 'center' },
  tabsOuter: { flexShrink: 0, minWidth: 0, overflow: 'hidden' }, tabsList: { flexGrow: 0, flexShrink: 0 }, tabs: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  tab: { minHeight: theme.layout.controlHeight, borderRadius: theme.radii.pill, paddingHorizontal: theme.spacing.md, justifyContent: 'center', borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.scoreSurface },
  tabSelected: { backgroundColor: theme.colors.surface, borderColor: theme.colors.gold }, tabLabel: { color: theme.colors.subtle, fontSize: theme.type.caption }, selectedLabel: { color: theme.colors.white, fontWeight: '600' },
});
