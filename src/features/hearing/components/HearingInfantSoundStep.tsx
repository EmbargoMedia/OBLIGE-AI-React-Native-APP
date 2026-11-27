import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { infantReactionLabels, hearingFrequencies } from '@/features/hearing/constants/hearingTest';
import type { useHearingTest } from '@/features/hearing/hooks/useHearingTest';
import { HearingCheck, HearingProgress } from '@/features/hearing/components/HearingTestUI';
import { HearingButton as Button } from '@/features/hearing/components/HearingTestUI';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';

interface HearingInfantSoundStepProps { test: ReturnType<typeof useHearingTest>; }
export const HearingInfantSoundStep = memo(function HearingInfantSoundStep({ test: t }: HearingInfantSoundStepProps) {
  const completed = t.infantSoundRows.filter(item => item.completed).length;
  return <View style={s.stack}>
    <HearingImagePanel image="sound" hero>
      <Text style={s.kicker}>05 / 06 · CAREGIVER SOUND OBSERVATION</Text>
      <Text accessibilityRole="header" style={s.title}>영유아 · 보호자 소리 관찰</Text>
      <Text style={s.caption}>문진 5문항과 함께 아이의 실제 반응을 기록합니다. 소리는 자동 재생되지 않습니다.</Text>
      <HearingProgress label="소리 관찰 진행률" current={completed} total={hearingFrequencies.length}/>
      <Text style={s.caption}>보호자 관찰 기록입니다. 반응 유무로 정상 청력이나 난청을 판단하지 않습니다.</Text>
    </HearingImagePanel>
    {!t.soundStarted ? <>
      <View style={s.card}>
        <Text accessibilityRole="header" style={s.section}>시작 전 · 보호자 확인</Text>
        <HearingCheck label="아이에게 헤드폰을 씌우지 않고, 귀 가까이가 아닌 스피커로 관찰합니다." value={t.headphones} onChange={() => t.changeSetup('headphones', !t.headphones)}/>
        <HearingCheck label="조용한 공간에서 보호자가 곁에 있으며, 다른 음악·소리를 멈췄습니다." value={t.quiet} onChange={() => t.changeSetup('quiet', !t.quiet)}/>
        <HearingCheck label="기기 음량을 낮고 편안한 수준으로 고정했습니다. 무반응이어도 음량을 높이거나 반응을 강요하지 않겠습니다." value={t.volumeReady} onChange={() => t.changeSetup('volumeReady', !t.volumeReady)}/>
        <Text style={s.caption}>앱은 실제 음압이나 스피커 연결을 측정하지 않습니다. 기기 음량을 사전에 확인하고, 아이가 놀라거나 불편해하면 즉시 종료하세요.</Text>
      </View>
      <View style={s.card}>
        <Text style={s.section}>7개 소리 · 낮은 고정 재생 설정</Text>
        <Text style={s.body}>{hearingFrequencies.map(value => value.toLocaleString('ko-KR')).join(' / ')} Hz</Text>
        <Text style={s.caption}>좌우 귀를 나누거나 40→70단계로 높이지 않습니다. 각 소리는 약 1초이며, 보호자가 중앙 재생 버튼을 눌렀을 때만 재생됩니다.</Text>
        <Text style={s.body}>‘반응을 관찰했어요’, ‘반응을 관찰하지 못했어요’, ‘판단하기 어려워요’ 중 실제 관찰을 선택하세요. 7개 항목 기록 후 통합 결과로 자동 이동합니다.</Text>
      </View>
    </> : t.infantCursor !== null ? <HearingImagePanel image="sound" contentStyle={styles.stage}>
      <Text style={s.kicker}>SPEAKER · 귀별 판정 없음</Text>
      <Text style={styles.frequency}>{t.infantCursor.toLocaleString('ko-KR')} Hz</Text>
      <Text style={s.caption}>낮은 고정 설정 · 반응이 없어도 음량을 높이지 않습니다.</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t.playing ? '소리 중지' : `${t.infantCursor}Hz 관찰 소리 재생`} onPress={t.playing ? t.stop : () => void t.play()} style={({ pressed }) => [styles.play, pressed ? s.pressed : null]}>
        <Feather name={t.playing ? 'square' : 'play'} size={32} color={theme.colors.hearingAccent}/>
      </Pressable>
      <Text accessibilityLiveRegion="polite" style={s.caption}>{t.playing ? '약 1초 재생 중 · 중지할 수 있습니다.' : t.listened ? '재생 완료 · 보호자의 실제 관찰을 선택하세요.' : '재생 버튼을 누르면 소리가 나옵니다.'}</Text>
      {t.error ? <View style={s.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={[s.error, s.flex]}>{t.error}</Text></View> : null}
      <View style={styles.responses}>
        <Button label={infantReactionLabels.observed} disabled={!t.listened || t.playing} onPress={() => t.respondInfant('observed')}/>
        <Button secondary label={infantReactionLabels.not_observed} disabled={!t.listened || t.playing} onPress={() => t.respondInfant('not_observed')}/>
        <Button secondary label={infantReactionLabels.uncertain} disabled={!t.listened || t.playing} onPress={() => t.respondInfant('uncertain')}/>
      </View>
      <Button secondary label="재생 환경 다시 확인" icon="settings" onPress={t.reviewSoundSetup}/>
    </HearingImagePanel> : null}
    <View style={s.card}>
      <View style={s.row}><Feather name="alert-circle" size={20} color={theme.colors.error}/><Text style={s.section}>불편하면 즉시 중단</Text></View>
      <Text style={s.body}>아이가 놀라거나 울거나 불편해하면 중지하고 테스트를 종료하세요. 소리에 대한 반응은 아이의 상태·주변 소음·기기 출력 등에 영향을 받으므로 이 기능으로 청력을 판정하지 않습니다.</Text>
      <Text style={s.caption}>소리 반응이나 언어 발달이 걱정된다면 이 기록과 관계없이 소아청력 전문기관에 문의하세요.</Text>
    </View>
  </View>;
});
const styles = StyleSheet.create({
  stage: { alignItems: 'center', paddingVertical: theme.spacing.lg, gap: theme.spacing.md },
  frequency: { color: theme.colors.hearingText, fontSize: theme.type.score, fontWeight: '600', includeFontPadding: false },
  play: { width: theme.layout.soundPlaySize, height: theme.layout.soundPlaySize, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.hearingAccent, backgroundColor: theme.colors.hearingSurface, justifyContent: 'center', alignItems: 'center' },
  responses: { width: '100%', gap: theme.spacing.sm },
});
