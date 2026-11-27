import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
import { MedicalWellnessDisclaimer } from '@/shared/ui/MedicalWellnessDisclaimer';
interface WellnessDashboardHeroProps { score: number | null; status: string; }
export const WellnessDashboardHero = memo(function WellnessDashboardHero({ score, status }: WellnessDashboardHeroProps) {
  return <View style={styles.hero}>
    {/* <Image source={require('@/assets/resort-stillness.webp')} transition={200} contentFit="cover" contentPosition="center" style={StyleSheet.absoluteFillObject} accessible={false}/> */}
    <LinearGradient pointerEvents="none" colors={[theme.colors.hearingImageTop, theme.colors.hearingImageShade, theme.colors.heroMid]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFillObject}/>
    <View style={styles.content}>
      <View style={styles.signature}><View style={styles.rule}/><Text style={styles.brand}>OBLIGE · PERSONAL WELLNESS</Text></View>
      <View style={styles.copy}><Text style={styles.kicker}>MY HAPPINESS HEALTH SCORE</Text><Text accessibilityRole="header" style={styles.title}>나의행복건강점수</Text><Text style={styles.description}>청력테스트와 인지체크, 두 결과를 한 점수로</Text></View>
      <View style={styles.scoreLine}><View style={styles.score}><Text accessibilityLiveRegion="polite" accessibilityLabel={score === null ? '행복건강점수, 두 검사 완료 결과 필요' : `행복건강점수 ${score}점, 비진단 응답 활동 참고 지수`} style={styles.value}>{score === null ? '—' : score}</Text><Text style={styles.unit}>/ 100</Text></View><View style={styles.status}><Text style={styles.statusTitle}>비진단 · 서비스 참고 점수</Text><Text style={styles.description}>{status}</Text></View></View>
      <MedicalWellnessDisclaimer compact/>
    </View>
  </View>;
});
const styles = StyleSheet.create({
  hero: { minWidth: 0, minHeight: theme.layout.hearingWelcomeHeight + theme.spacing.xxl * 2, overflow: 'hidden', borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.heroStart },
  content: { padding: theme.spacing.lg, flexGrow: 1, justifyContent: 'space-between', gap: theme.spacing.xl },
  signature: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  rule: { width: theme.spacing.lg, height: 1, backgroundColor: theme.colors.scoreAccent },
  brand: { color: theme.colors.mediaMuted, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1.5, includeFontPadding: false, flexShrink: 1 },
  copy: { gap: theme.spacing.sm },
  kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1.5, includeFontPadding: false },
  title: { color: theme.colors.white, fontSize: theme.type.title, fontWeight: '600', lineHeight: 36, includeFontPadding: false },
  description: { color: theme.colors.hearingSubtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  scoreLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.mediaBorder, paddingTop: theme.spacing.md },
  score: { flexDirection: 'row', alignItems: 'baseline', gap: theme.spacing.sm },
  value: { color: theme.colors.scoreAccent, fontSize: theme.type.soundTimer, lineHeight: 64, fontWeight: '600', includeFontPadding: false },
  unit: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  status: { gap: theme.spacing.xs, flexShrink: 1 },
  statusTitle: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '600', lineHeight: 26, includeFontPadding: false },
});
