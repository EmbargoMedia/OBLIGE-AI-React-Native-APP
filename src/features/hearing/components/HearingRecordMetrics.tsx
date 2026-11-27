import React, { memo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { hearingMetricNotice, hearingCalibrationNotice, hearingCalibrationRequirements, hearingCalibrationFrequencyNotice, hearingCognitionNotice, hearingClinicalStatusNotice } from '@/features/hearing/constants/hearingMetrics';
import type { HearingRecordMetrics as RecordMetrics } from '@/features/hearing/services/hearingRecordMetricService';
import { HearingProgress } from '@/features/hearing/components/HearingTestUI';

interface HearingRecordMetricsProps { metrics: RecordMetrics; }
export const HearingRecordOverview = memo(function HearingRecordOverview({ metrics }: HearingRecordMetricsProps) {
  return <View style={s.card}>
      <Text style={s.kicker}>RECORD METRICS · 비진단 기록 지표</Text>
      <Text accessibilityRole="header" style={s.section}>통합 기록 완료율</Text>
      <Text accessibilityLabel={`통합 기록 완료율 ${metrics.combined.percentage === null ? '산정 불가' : `${metrics.combined.percentage}퍼센트`}. 건강 점수가 아닙니다.`} style={styles.value}>{metrics.combined.percentage === null ? '—' : `${metrics.combined.percentage}%`}</Text>
      <HearingProgress label={`문진 + 소리 · ${metrics.combined.count}개 기록`} current={metrics.combined.count} total={metrics.combined.total}/>
      <Text style={s.caption}>{metrics.combined.detail}</Text>
      <Text style={s.body}>{hearingMetricNotice}</Text>
    </View>;
});
export const HearingRecordMetrics = memo(function HearingRecordMetrics({ metrics }: HearingRecordMetricsProps) {
  const items = [metrics.survey, metrics.sound, ...(metrics.heard ? [metrics.heard] : []), ...metrics.ears];
  return <View style={s.stack}>
    <FlatList data={items} scrollEnabled={false} keyExtractor={item => item.id} contentContainerStyle={s.optionList} renderItem={({ item }) => <View style={s.card}>
      <Text style={s.section}>{item.label}</Text>
      <Text style={styles.smallValue}>{item.percentage === null ? '미산정' : `${item.percentage}%`}</Text>
      <Text style={s.body}>{item.count} / {item.total}개{item.percentage === null ? ' · 완료한 항목 없음' : ''}</Text>
      <Text style={s.caption}>{item.detail}</Text>
    </View>}/>
    <View style={s.card}>
      <View style={s.row}><Feather name="info" size={20} color={theme.colors.hearingAccent}/><Text style={[s.section, s.flex]}>응답 기반 확인 안내</Text></View>
      <Text style={s.section}>{metrics.status}</Text>
      <FlatList data={metrics.reasons} scrollEnabled={false} keyExtractor={item => item} contentContainerStyle={s.optionList} renderItem={({ item }) => <Text style={s.body}>{item}</Text>}/>
      <Text style={s.caption}>{hearingClinicalStatusNotice}</Text>
      <Text style={s.body}>{metrics.followUp}</Text>
    </View>
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.section}>기기 출력 검증 · 인지 검사 상태</Text>
      <Text style={s.body}>{hearingCalibrationNotice}</Text>
      <Text style={s.body}>{hearingCognitionNotice}</Text>
      <Text style={s.caption}>{hearingCalibrationFrequencyNotice}</Text>
      <Text style={s.caption}>{hearingCalibrationRequirements}</Text>
    </View>
  </View>;
});
const styles = StyleSheet.create({
  value: { color: theme.colors.hearingAccent, fontSize: theme.type.soundTimer, lineHeight: 72, fontWeight: '700', includeFontPadding: false },
  smallValue: { color: theme.colors.hearingText, fontSize: theme.type.title, lineHeight: 34, fontWeight: '600', includeFontPadding: false },
});
