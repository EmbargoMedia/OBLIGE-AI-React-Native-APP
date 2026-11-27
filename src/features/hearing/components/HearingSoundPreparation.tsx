import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import type { useHearingTest } from '@/features/hearing/hooks/useHearingTest';
import { HearingCheck, HearingProgress } from '@/features/hearing/components/HearingTestUI';
import { HearingImagePanel } from '@/features/hearing/components/HearingImagePanel';
interface HearingSoundPreparationProps { test: ReturnType<typeof useHearingTest>; }
export const HearingSoundPreparation = memo(function HearingSoundPreparation({ test: t }: HearingSoundPreparationProps) {
  return <View style={s.stack}>
    <HearingImagePanel image="sound" hero><Text style={s.kicker}>05 / 06 · A MOMENT TO LISTEN</Text><Text accessibilityRole="header" style={s.title}>이제, 소리에 집중해 주세요</Text><Text style={s.caption}>문진 {t.questions.length}문항을 보관했습니다. 오른쪽과 왼쪽 귀, 각 7개 소리 응답을 함께 기록합니다.</Text><HearingProgress label="양쪽 귀 · 14개 항목" current={t.cursor?.completed ?? 14} total={14}/></HearingImagePanel>
    <View style={s.card}><Text style={s.section}>시작 전 세 가지만 확인하세요</Text>
      <HearingCheck label="L·R 방향이 맞는 스테레오 헤드폰을 착용하고 모노 오디오를 껐습니다." value={t.headphones} onChange={() => t.changeSetup('headphones', !t.headphones)}/>
      <HearingCheck label="조용한 공간에서 다른 앱의 음악·소리를 멈췄습니다." value={t.quiet} onChange={() => t.changeSetup('quiet', !t.quiet)}/>
      <HearingCheck label="기기 음량을 낮고 편안하게 고정했습니다. 들리지 않아도 음량은 높이지 않겠습니다." value={t.volumeReady} onChange={() => t.changeSetup('volumeReady', !t.volumeReady)}/>
    </View>
    <Text style={s.caption}>재생 → 반응 선택 → 다음 음역대로 자동 이동합니다. 40단계에서 각 귀의 음역대를 확인한 뒤, 들리지 않은 항목만 50·60·70단계에서 다시 확인합니다. 자동 소리 재생은 없습니다.</Text>
    <Text style={s.caption}>기기 재생 단계는 교정 후에만 dB HL 출력으로 표시할 수 있습니다. 현재 교정값은 미등록이며 개인 청력역치·난청 등급은 산정하지 않습니다. 상세 안내에서 교정 설계 예시와 성인 청력 참고표를 확인하세요.</Text>
    <Text style={s.caption}>통증·어지럼·이명 증가 시 즉시 중단하세요. 갑작스러운 청력 저하는 앱 테스트를 반복하지 말고 신속히 진료를 받으세요.</Text>
  </View>;
});
