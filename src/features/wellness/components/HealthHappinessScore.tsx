import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { theme } from '@/shared/theme/theme';

interface HealthHappinessScoreProps { score: number | null; summary?: string; }
export const HealthHappinessScore = memo(function HealthHappinessScore({ score, summary }: HealthHappinessScoreProps) {
  const hasScore = score !== null;
  return <View style={styles.card} accessibilityLabel={hasScore ? `나의행복건강점수 ${score}점, 100점 만점, 비진단 응답 활동 참고 지수` : '나의행복건강점수, 통합 점수 산정 대기'}>
    {/* <Image source={require('@/assets/resort-stillness.webp')} contentFit="cover" transition={200} style={StyleSheet.absoluteFillObject} accessible={false}/> */}
    <LinearGradient pointerEvents="none" colors={[theme.colors.hearingImageTop, theme.colors.hearingImageShade, theme.colors.heroMid]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFillObject}/>
    <View style={styles.summary}>
      <View style={styles.labelRow}>
        <Feather name="heart" size={16} color={theme.colors.scoreAccent}/>
        <Text accessibilityRole="header" style={styles.label}>나의행복건강점수</Text>
      </View>
      <Text style={styles.caption}>{summary ?? (hasScore ? '나를 위한 건강의 기록' : '검사 · 걸음 · 수면 기록 보기')}</Text>
      <View style={styles.linkRow}><Text style={styles.link}>나의 건강 대시보드 보기</Text><Feather name="arrow-right" size={16} color={theme.colors.scoreAccent}/></View>
    </View>
    <View style={styles.scoreColumn}><View style={styles.valueRow}>
      <Text style={styles.value}>{hasScore ? score : '—'}</Text>
      <Text style={styles.unit}>/ 100</Text>
    </View><Text style={styles.caption}>{hasScore ? '참고 점수' : '검사 대기'}</Text></View>
  </View>;
});

const styles = StyleSheet.create({
  card: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.lg, marginTop: theme.spacing.lg / 2, marginBottom: theme.spacing.md, borderRadius: theme.radii.md, overflow: 'hidden', backgroundColor: theme.colors.heroStart, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  summary: { flex: 1, minWidth: 0, gap: theme.spacing.sm },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  label: { flexShrink: 1, fontSize: theme.type.body, fontWeight: '500', color: theme.colors.white, includeFontPadding: false },
  caption: { fontSize: theme.type.caption, lineHeight: 22, color: theme.colors.mediaMuted, includeFontPadding: false },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  link: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, fontWeight: '600', lineHeight: 22, includeFontPadding: false, flexShrink: 1 },
  scoreColumn: { flexShrink: 0, alignItems: 'flex-end', gap: theme.spacing.xs },
  valueRow: { flexShrink: 0, flexDirection: 'row', alignItems: 'baseline', gap: theme.spacing.xs },
  value: { fontSize: theme.type.score, lineHeight: 48, fontWeight: '600', color: theme.colors.scoreAccent, includeFontPadding: false },
  unit: { fontSize: theme.type.small, color: theme.colors.mediaMuted, includeFontPadding: false },
});
