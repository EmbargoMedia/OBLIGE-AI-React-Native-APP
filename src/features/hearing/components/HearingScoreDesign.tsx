import React, { memo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { hearingScoreDesignRows, hearingScoreDesignNotice, hearingScoreValidationNotice, hearingScorePendingLabel, hearingScorePendingDetail } from '@/features/hearing/constants/hearingScoreDesign';

interface HearingScoreDesignProps { compact?: boolean; }
export const HearingScoreDesign = memo(function HearingScoreDesign({ compact = false }: HearingScoreDesignProps) {
  if (compact) return <View style={[s.card, styles.pending]}>
    <View style={s.row}><Feather name="activity" size={20} color={theme.colors.hearingAccent}/><Text accessibilityRole="header" style={[s.section, s.flex]}>{hearingScorePendingLabel}</Text></View>
    <Text style={s.caption}>{hearingScorePendingDetail}</Text>
  </View>;
  return <View style={s.card}>
    <Text style={s.kicker}>HEARING SCORE · 제품 UX 설계안</Text>
    <Text accessibilityRole="header" style={s.section}>청력 점수 구간 · 상태 표시안</Text>
    <Text style={s.body}>{hearingScoreDesignNotice}</Text>
    <Text style={s.caption}>현재 내 결과가 아닌, 향후 점수 표시 기준안입니다.</Text>
    <View style={styles.table}>
      <View style={styles.row}>
        <Text style={[styles.range, styles.header]}>청력 점수</Text><Text style={[styles.status, styles.header]}>스크리닝 상태</Text><Text style={[styles.result, styles.header]}>결과 표시</Text>
      </View>
      <FlatList data={hearingScoreDesignRows} scrollEnabled={false} keyExtractor={item => item.id} renderItem={({ item }) => <View accessibilityLabel={`UX 설계안 ${item.range}점, ${item.status}, ${item.result}. 개인 검사 판정이 아닙니다.`} style={styles.row}>
        <Text style={[styles.range, styles.points]}>{item.range}</Text><Text style={styles.status}>{item.status}</Text><Text style={styles.result}>{item.result}</Text>
      </View>}/>
    </View>
    <View style={s.row}><Feather name="info" size={20} color={theme.colors.hearingAccent}/><Text style={[s.body, s.flex]}>개인 점수와 위험 상태는 알고리즘 검증 후 적용합니다.</Text></View>
    <Text style={s.caption}>{hearingScoreValidationNotice}</Text>
  </View>;
});
const styles = StyleSheet.create({
  pending: { borderColor: theme.colors.hearingAccent },
  table: { borderWidth: 1, borderColor: theme.colors.hearingBorder, borderRadius: theme.radii.sm, overflow: 'hidden', backgroundColor: theme.colors.hearingSurface },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.cardInset, borderBottomWidth: 1, borderBottomColor: theme.colors.hearingBorder },
  range: { flex: 0.9, minWidth: 0, color: theme.colors.hearingText, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  status: { flex: 1.4, minWidth: 0, color: theme.colors.hearingText, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  result: { flex: 1, minWidth: 0, color: theme.colors.hearingText, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  header: { color: theme.colors.hearingAccent, fontWeight: '600' },
  points: { color: theme.colors.hearingAccent, fontWeight: '700' },
});
