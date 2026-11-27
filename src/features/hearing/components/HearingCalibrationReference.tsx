import React, { memo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { hearingOutputExamples, hearingOutputExampleNotice, hearingThresholdReferenceRows, hearingThresholdReferenceNotice, hearingThresholdSourceNotice, hearingClinicalPendingNotice } from '@/features/hearing/constants/hearingClinicalReference';
interface HearingCalibrationReferenceProps { showPending?: boolean; }
export const HearingCalibrationReference = memo(function HearingCalibrationReference({ showPending = true }: HearingCalibrationReferenceProps) {
  return <View style={s.stack}>
    {showPending ? <View style={s.card}><Text style={s.kicker}>REFERENCE ONLY · 개인 판정에 미적용</Text><Text style={s.section}>교정과 전문검사가 먼저입니다</Text><Text style={s.body}>{hearingClinicalPendingNotice}</Text></View> : null}
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>검사 강도 · 4단계 설계 예시</Text>
      <Text style={s.body}>40 / 50 / 60 / 70</Text>
      <Text style={s.caption}>{hearingOutputExampleNotice}</Text>
      <View style={styles.row}><Text style={[styles.cell, styles.header]}>기기 단계</Text><Text style={[styles.cell, styles.header]}>교정된 출력 예시</Text><Text style={[styles.wide, styles.header]}>판정 시 참고 예시</Text></View>
      <FlatList data={hearingOutputExamples} scrollEnabled={false} keyExtractor={item => item.id} renderItem={({ item }) => <View style={styles.row}><Text style={styles.cell}>{item.stage}</Text><Text style={styles.cell}>{item.example}</Text><Text style={styles.wide}>{item.reference}</Text></View>}/>
      <Text style={s.caption}>위 표는 실제 측정 결과가 아닙니다. 기기 재생 단계와 실제 청력역치는 서로 다른 값입니다.</Text>
    </View>
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.title}>성인 청력 상태 · 참고 기준</Text>
      <Text style={s.caption}>{hearingThresholdReferenceNotice}</Text>
      <View style={styles.row}><Text style={[styles.cell, styles.header]}>실제 청력역치 (dB HL)</Text><Text style={[styles.cell, styles.header]}>청력 상태</Text></View>
      <FlatList data={hearingThresholdReferenceRows} scrollEnabled={false} keyExtractor={item => item.id} renderItem={({ item }) => <View style={styles.row}><Text style={styles.cell}>{item.range}</Text><Text style={styles.cell}>{item.status}</Text></View>}/>
      <Text style={s.caption}>{hearingThresholdSourceNotice}</Text>
    </View>
  </View>;
});
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, paddingVertical: theme.spacing.cardInset, borderBottomWidth: 1, borderBottomColor: theme.colors.hearingBorder },
  cell: { flex: 1, minWidth: 0, color: theme.colors.hearingText, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  wide: { flex: 1.3, minWidth: 0, color: theme.colors.hearingText, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  header: { fontWeight: '600', color: theme.colors.hearingSubtle },
});
