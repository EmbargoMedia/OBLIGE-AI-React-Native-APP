import React, { memo } from 'react';
import { useWellnessNavigation } from '@/features/wellness/hooks/useWellnessNavigation';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { hearingConsentItems, type HearingConsents } from '@/features/hearing/constants/hearingTest';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { HearingCheck, HearingButton } from '@/features/hearing/components/HearingTestUI';
import { MedicalWellnessDisclaimer } from '@/shared/ui/MedicalWellnessDisclaimer';
interface HearingConsentStepProps { consents: HearingConsents; onToggle: (key: keyof HearingConsents) => void; onDetails: () => void; }
export const HearingConsentStep = memo(function HearingConsentStep({ consents, onToggle, onDetails }: HearingConsentStepProps) {
  const navigation = useWellnessNavigation();
  return <View style={s.stack}>
    <View style={styles.welcome}>
      {/* <Image source={require('@/assets/resort-stillness.webp')} transition={200} contentFit="cover" style={StyleSheet.absoluteFillObject} accessible={false}/> */}
      <LinearGradient colors={[theme.colors.hearingImageTop, theme.colors.hearingImageShade, theme.colors.hearingSurface]} style={styles.shade}>
        <Text style={s.kicker}>OBLIGE · PRIVATE WELLNESS</Text><Text accessibilityRole="header" style={s.title}>나를 위한, 조용한 청력 체크</Text>
        <Text style={s.body}>동의 · 문진 · 소리 · 나의 기록</Text>
      </LinearGradient>
    </View>
    <MedicalWellnessDisclaimer/>
    <HearingButton secondary label="나의 청력 기록 · 이전 결과 보기" icon="bookmark" onPress={navigation.openHearing}/>
    <View style={s.hero}><Text style={s.kicker}>01 / 06 · YOUR PRIVACY</Text><Text style={s.title}>먼저, 나의 정보에 대한 동의</Text><Text style={s.caption}>개인정보와 응답은 검사 중 임시로 처리합니다. 회원은 결과 화면에서 별도 동의 후 비공개 기록에 저장할 수 있습니다. 임상 진단이나 정상 판정은 제공하지 않습니다.</Text></View>
    <FlatList data={hearingConsentItems} scrollEnabled={false} keyExtractor={item => item.key} contentContainerStyle={s.optionList} renderItem={({ item }) => <HearingCheck label={item.label} value={consents[item.key]} onChange={() => onToggle(item.key)}/>}/>
    <HearingButton secondary label="개인정보 처리 · 동의서 전문" icon="file-text" onPress={onDetails}/>
    <Text style={s.caption}>선택 동의는 하지 않아도 진행할 수 있습니다. 연구 이용은 현재 수행하지 않습니다. 외부 공유는 결과 페이지에서 별도로 동의합니다.</Text>
  </View>;
});
const styles = StyleSheet.create({
  welcome: { minHeight: theme.layout.hearingWelcomeHeight, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.hearingBorder, backgroundColor: theme.colors.hearingSurface, overflow: 'hidden' },
  shade: { minHeight: theme.layout.hearingWelcomeHeight, justifyContent: 'flex-end', padding: theme.spacing.lg, gap: theme.spacing.sm },
});
