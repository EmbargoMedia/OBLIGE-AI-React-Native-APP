import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import type { useHearingTest } from '@/features/hearing/hooks/useHearingTest';
import { useHearingSoundProgress } from '@/features/hearing/hooks/useHearingSoundProgress';
import { HearingButton, HearingProgress } from '@/features/hearing/components/HearingTestUI';
import { HearingSoundPreparation } from '@/features/hearing/components/HearingSoundPreparation';
import { HearingInfantSoundStep } from '@/features/hearing/components/HearingInfantSoundStep';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
interface HearingSoundStepProps { test: ReturnType<typeof useHearingTest>; }
export const HearingSoundStep = memo(function HearingSoundStep({ test: t }: HearingSoundStepProps) {
  const progress = useHearingSoundProgress(t.tones);
  const cursor = t.cursor;
  if (t.profile.participant === 'infant') return <HearingInfantSoundStep test={t}/>;
  if (!t.soundStarted) return <HearingSoundPreparation test={t}/>;
  if (!cursor) return null;
  return <View style={s.stack}>
    <View style={s.hero}><Text style={s.kicker}>05 / 06 · LISTEN, AT YOUR PACE</Text><Text style={s.title}>들리는 순간을 기록하세요</Text><HearingProgress label="소리 응답" current={progress.completed} total={progress.total}/></View>
    <HearingImagePanel image="sound" contentStyle={styles.stage}>
      <View style={s.row}><Feather name="headphones" size={20} color={theme.colors.hearingText}/><Text style={s.body}>{cursor.ear === 'right' ? '오른쪽 귀 · RIGHT' : '왼쪽 귀 · LEFT'}</Text></View>
      <Text accessibilityLabel={`${cursor.frequency} 헤르츠`} style={styles.frequency}>{cursor.frequency.toLocaleString('ko-KR')}<Text style={styles.unit}> Hz</Text></Text>
      <Text style={s.kicker}>ROUND {Math.floor((cursor.level - 40) / 10) + 1} / 4 · 재생 단계 {cursor.level}</Text>
      <Text style={[s.caption, styles.center]}>40 · 50 · 60 · 70은 기기 단계입니다. 교정된 청력역치가 아닙니다.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t.playing ? '소리 재생 중, 중지하기' : `${cursor.ear === 'right' ? '오른쪽' : '왼쪽'} 귀 ${cursor.frequency}Hz 소리 재생`} onPress={t.playing ? t.stop : () => void t.play()} style={({ pressed }) => [styles.play, pressed ? styles.playPressed : null]}><Feather name={t.playing ? 'square' : 'play'} size={32} color={theme.colors.hearingText}/></Pressable>
      <Text accessibilityLiveRegion="polite" style={[s.caption, styles.center]}>{t.playing ? '약 1초 재생 중 · 누르면 중지합니다' : t.listened ? '재생 완료 · 들림 여부를 선택해 주세요' : '버튼을 누르면 소리가 재생됩니다'}</Text>
      {t.error ? <View style={s.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text accessibilityLiveRegion="polite" style={[s.error, s.flex]}>{t.error}</Text></View> : null}
      <View style={styles.responses}><HearingButton label="들려요" icon="check" disabled={!t.listened || t.playing} onPress={() => t.respond(true)}/><HearingButton label="들을 수 없어요" secondary icon="x" disabled={!t.listened || t.playing} onPress={() => t.respond(false)}/></View>
    </HearingImagePanel>
    <Text accessibilityLiveRegion="polite" style={s.caption}>반응을 선택하면 다음 귀·음역대로 자동 이동합니다. 이번 단계에서 들리지 않은 항목만 다음 라운드(50 → 60 → 70)에서 확인합니다. 남은 항목이 하나면 같은 음역대의 다음 단계가 표시됩니다. 소리는 재생 버튼을 누를 때만 나옵니다.</Text>
    <Text style={s.caption}>들리지 않아도 기기 음량을 높이지 마세요. 통증·어지럼·이명 증가 시 즉시 중단하세요.</Text>
    <HearingButton secondary label="재생 환경 다시 확인" icon="settings" onPress={t.reviewSoundSetup}/>
  </View>;
});
const styles = StyleSheet.create({
  stage: { alignItems: 'center', paddingVertical: theme.spacing.lg, gap: theme.spacing.lg },
  frequency: { color: theme.colors.hearingText, fontSize: theme.type.soundTimer, lineHeight: 72, fontWeight: '600', includeFontPadding: false },
  unit: { fontSize: theme.type.title, color: theme.colors.hearingSubtle },
  play: { width: theme.layout.soundPlaySize, height: theme.layout.soundPlaySize, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.hearingSubtle, backgroundColor: theme.colors.hearingRaised, justifyContent: 'center', alignItems: 'center' },
  playPressed: { opacity: 0.7, transform: [{ scale: 0.96 }] }, responses: { width: '100%', gap: theme.spacing.sm }, center: { textAlign: 'center' },
});
