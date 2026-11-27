import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { consentItems, type ConsentChoices, type ConsentKey } from '@/core/privacy/constants/consents';
interface ConsentRowProps { item: typeof consentItems[number]; selected: boolean; disabled: boolean; onToggle: (key: ConsentKey) => void; onDetail: (key: ConsentKey) => void; }
const ConsentRow = memo(function ConsentRow({ item, selected, disabled, onToggle, onDetail }: ConsentRowProps) {
  return <View style={styles.row}>
    <Pressable accessibilityRole="checkbox" accessibilityLabel={`${item.required ? '필수' : '선택'} ${item.label}`} accessibilityState={{ checked: selected, disabled }} disabled={disabled} onPress={() => onToggle(item.key)} style={({ pressed }) => [styles.selection, pressed ? styles.pressed : null]}>
      <View style={[styles.box, selected ? styles.checked : null]}>{selected ? <Feather name="check" size={18} color={theme.colors.heroStart}/> : null}</View>
      <View style={styles.copy}><Text style={[styles.tag, item.required ? styles.required : null]}>{item.required ? '필수' : '선택'}</Text><Text style={styles.label}>{item.label}</Text></View>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`${item.label} 자세히 보기`} onPress={() => onDetail(item.key)} style={({ pressed }) => [styles.detail, pressed ? styles.pressed : null]}><Text style={styles.detailText}>자세히 보기</Text><Feather name="chevron-right" size={16} color={theme.colors.scoreAccent}/></Pressable>
  </View>;
});
interface ConsentChecklistProps { choices: ConsentChoices; all: boolean; disabled?: boolean; onToggle: (key: ConsentKey) => void; onToggleAll: () => void; onDetail: (key: ConsentKey) => void; }
export const ConsentChecklist = memo(function ConsentChecklist({ choices, all, disabled = false, onToggle, onToggleAll, onDetail }: ConsentChecklistProps) {
  return <View style={styles.list}>
    <Pressable accessibilityRole="checkbox" accessibilityLabel="선택 항목을 포함하여 모두 동의합니다" accessibilityState={{ checked: all, disabled }} disabled={disabled} onPress={onToggleAll} style={({ pressed }) => [styles.all, pressed ? styles.pressed : null]}><View style={[styles.box, all ? styles.checked : null]}>{all ? <Feather name="check" size={18} color={theme.colors.heroStart}/> : null}</View><Text style={styles.allLabel}>모두 동의합니다</Text></Pressable>
    <Text style={styles.hint}>전체 동의에는 선택 항목이 포함됩니다. 마케팅·광고 수신은 동의하지 않아도 기본 서비스를 이용할 수 있습니다.</Text>
    <ConsentRow item={consentItems[0]} selected={choices.privacy_collection} disabled={disabled} onToggle={onToggle} onDetail={onDetail}/>
    <ConsentRow item={consentItems[1]} selected={choices.third_party_provision} disabled={disabled} onToggle={onToggle} onDetail={onDetail}/>
    <ConsentRow item={consentItems[2]} selected={choices.marketing_collection} disabled={disabled} onToggle={onToggle} onDetail={onDetail}/>
    <ConsentRow item={consentItems[3]} selected={choices.advertising_email} disabled={disabled} onToggle={onToggle} onDetail={onDetail}/>
  </View>;
});
const styles = StyleSheet.create({
  list: { gap: theme.spacing.sm }, all: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md, backgroundColor: theme.colors.scoreSurface, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  allLabel: { flex: 1, color: theme.colors.text, fontSize: theme.type.section, fontWeight: '600', lineHeight: 28, includeFontPadding: false },
  box: { width: theme.spacing.lg, height: theme.spacing.lg, borderWidth: 1, borderColor: theme.colors.scoreAccent, borderRadius: theme.spacing.xs, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, checked: { backgroundColor: theme.colors.scoreAccent },
  hint: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 24, paddingHorizontal: theme.spacing.xs, marginBottom: theme.spacing.sm, includeFontPadding: false },
  row: { borderBottomWidth: 1, borderBottomColor: theme.colors.scoreBorder, paddingVertical: theme.spacing.sm },
  selection: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, minHeight: theme.layout.controlHeight, paddingVertical: theme.spacing.sm },
  copy: { flex: 1, gap: theme.spacing.xs, minWidth: 0 }, tag: { color: theme.colors.subtle, fontSize: theme.type.caption, includeFontPadding: false }, required: { color: theme.colors.scoreAccent },
  label: { color: theme.colors.text, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  detail: { marginLeft: theme.spacing.heroInset, minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, alignSelf: 'flex-start' },
  detailText: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, textDecorationLine: 'underline', includeFontPadding: false }, pressed: { opacity: 0.65 },
});
