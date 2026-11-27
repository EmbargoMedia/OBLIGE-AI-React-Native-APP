import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
interface WellnessConsentChoiceProps { value: boolean; onChange: (value: boolean) => void; disabled?: boolean; }
export const WellnessConsentChoice = memo(function WellnessConsentChoice({ value, onChange, disabled = false }: WellnessConsentChoiceProps) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel="내 계정에 건강 기록 저장 동의" accessibilityState={{ checked: value, disabled }} disabled={disabled} onPress={() => onChange(!value)} style={({ pressed }) => [styles.choice, pressed ? s.pressed : null, disabled ? styles.disabled : null]}><View style={[styles.box, value ? styles.checked : null]}>{value ? <Feather name="check" color={theme.colors.white} size={18}/> : null}</View><Text style={[s.body, s.flex]}>[선택] 내 계정에 건강 기록 저장에 동의합니다.</Text></Pressable>;
});
const styles = StyleSheet.create({ choice: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.sm }, box: { width: theme.spacing.lg, height: theme.spacing.lg, borderRadius: theme.spacing.xs, borderWidth: 1, borderColor: theme.colors.subtle, alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primaryLight }, disabled: { opacity: 0.5 } });
