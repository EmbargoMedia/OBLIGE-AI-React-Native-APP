import React, { memo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import type { HearingEarSummary } from '@/features/hearing/services/hearingSoundRecordService';
import { HearingProgress } from '@/features/hearing/components/HearingTestUI';

interface HearingEarResultCardProps { summary: HearingEarSummary; }
export const HearingEarResultCard = memo(function HearingEarResultCard({ summary }: HearingEarResultCardProps) {
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.section}>{summary.label} · 주파수별 응답</Text>
    <HearingProgress label={`${summary.label} 완료`} current={summary.completed} total={summary.total}/>
    <Text style={s.caption}>들림 응답 {summary.heard}개 · 4단계 모두 들리지 않음 {summary.notHeard}개</Text>
    <Text style={s.caption}>아래 상태는 재생 설정별 실제 응답 분류입니다. 실제 소리 크기나 귀별 임상 청력 기준을 나타내지 않으며 스크리닝 등급이 아닙니다.</Text>
    <FlatList data={summary.records} scrollEnabled={false} keyExtractor={item => item.id} contentContainerStyle={s.optionList} renderItem={({ item }) => <View style={styles.record}>
      <Text style={s.section}>{item.frequencyLabel}</Text>
      <Text style={s.kicker}>{item.responseStatus}</Text>
      <Text style={s.body}>{item.resultLabel}</Text>
      <View style={styles.stages}><FlatList data={item.stages} scrollEnabled={false} numColumns={2} keyExtractor={stage => stage.id} contentContainerStyle={s.optionList} columnWrapperStyle={styles.columns} renderItem={({ item: stage }) => <View accessibilityLabel={`${summary.label}, ${item.frequencyLabel}, ${stage.level}단계, ${stage.label}`} style={[styles.cell, stage.status === 'heard' ? styles.heard : null]}>
        <Text style={s.kicker}>{stage.level}단계</Text><Text style={stage.status === 'notTested' ? s.muted : s.body}>{stage.label}</Text>
      </View>}/></View>
    </View>}/>
  </View>;
});
const styles = StyleSheet.create({
  record: { gap: theme.spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.hearingBorder, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.sm },
  stages: { minWidth: 0 },
  columns: { gap: theme.spacing.sm },
  cell: { flex: 1, minWidth: 0, padding: theme.spacing.sm, gap: theme.spacing.xs, borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.hearingBorder, backgroundColor: theme.colors.hearingSurface },
  heard: { borderColor: theme.colors.hearingAccent, backgroundColor: theme.colors.hearingSurface },
});
