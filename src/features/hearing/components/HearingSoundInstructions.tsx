import React, { memo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { hearingFrequencies, hearingLevels } from '@/features/hearing/constants/hearingTest';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { theme } from '@/shared/theme/theme';
import { HearingCalibrationReference } from '@/features/hearing/components/HearingCalibrationReference';

interface HearingSoundInstructionsProps { questionCount: number; }
const instructions = [
  '각 재생 단계에서 오른쪽 귀의 주파수들을 먼저, 왼쪽 귀를 다음에 확인합니다.',
  '화면 중앙의 재생 버튼을 눌러 약 1초 동안 소리를 재생합니다.',
  '재생이 끝나면 실제 경험에 따라 ‘들려요’ 또는 ‘들을 수 없어요’를 선택합니다.',
  '반응을 선택하면 다음 귀·음역대로 자동 이동합니다. 소리는 다음 재생 버튼을 누를 때만 나옵니다.',
  '이번 단계의 음역대를 확인한 뒤, 들리지 않은 항목만 50 → 60 → 70단계에서 다시 확인합니다. 남은 항목이 하나면 같은 음역대의 다음 단계가 나옵니다. 기기 음량은 높이지 않습니다.',
];

export const HearingSoundInstructions = memo(function HearingSoundInstructions({ questionCount }: HearingSoundInstructionsProps) {
  return <View style={s.stack}>
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.section}>5-1. 검사 주파수</Text>
      <Text style={s.caption}>각 라운드에서 아래 주파수 순서로 확인합니다. 들림 응답을 마친 항목은 이후 라운드에서 제외합니다.</Text>
      <FlatList data={hearingFrequencies} scrollEnabled={false} keyExtractor={item => String(item)} contentContainerStyle={s.optionList} renderItem={({ item, index }) => <View style={styles.frequencyRow}>
        <Text style={s.kicker}>{String(index + 1).padStart(2, '0')}</Text><Text style={s.body}>{item.toLocaleString('ko-KR')} Hz</Text>
      </View>}/>
      <Text accessibilityRole="header" style={s.section}>5-2. 소리 재생 설정 · 4단계</Text>
      <View style={styles.levels}><FlatList horizontal data={hearingLevels} showsHorizontalScrollIndicator={false} keyExtractor={item => String(item)} contentContainerStyle={styles.levelContent} renderItem={({ item }) => <View style={styles.level}><Text style={s.body}>{item}</Text></View>}/></View>
      <Text style={s.body}>40 / 50 / 60 / 70은 앱의 소리 재생 설정 번호입니다. 실제 소리 크기나 임상 청력 기준을 나타내지 않습니다.</Text>
      <Text style={s.caption}>기기·헤드폰·고정 음량별 출력 검증 자료와 표준 교정값 검토 전입니다. 앱은 실제 출력을 자동 측정하거나 설정 번호를 귀별 청취 기준으로 변환하지 않습니다.</Text>
    </View>
    <HearingCalibrationReference/>
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.section}>5-3. 검사 진행 방법</Text>
      <FlatList data={instructions} scrollEnabled={false} keyExtractor={item => item} contentContainerStyle={s.optionList} renderItem={({ item, index }) => <Text style={s.body}>{index + 1}. {item}</Text>}/>
      <Text style={s.caption}>오른쪽 귀 7개 + 왼쪽 귀 7개 = 전체 14개 귀·주파수 항목입니다. 각 재생 단계의 응답을 기록하며, 들림 이후 재생하지 않은 단계는 ‘미실시’로 남습니다.</Text>
    </View>
    <View style={s.card}>
      <Text accessibilityRole="header" style={s.section}>완료 후 · 문진과 소리 반응 통합 결과</Text>
      <Text style={s.body}>문진 {questionCount}문항과 양쪽 귀 14개 항목을 모두 마치면 현재 연령의 전용 결과 페이지가 자동으로 열립니다.</Text>
      <Text style={s.caption}>문진 영역별 응답·개별 답변과 귀별·주파수별·재생 단계별 소리 응답을 함께 확인할 수 있습니다. 문진·소리 항목의 통합 기록 점수와 실제 들림 응답 비율을 표시합니다. 기록 점수는 완료 정도이며 건강 점수가 아닙니다. 청력 점수 구간은 별도 제품 UX 설계안으로 보관하며, 검증 전 개인 청력 점수·임상 위험 등급은 산정하지 않습니다.</Text>
    </View>
  </View>;
});
const styles = StyleSheet.create({
  frequencyRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xs, borderBottomWidth: 1, borderBottomColor: theme.colors.hearingBorder },
  levels: { height: theme.layout.controlHeight + theme.spacing.sm },
  levelContent: { alignItems: 'center', gap: theme.spacing.sm },
  level: { minWidth: theme.layout.controlHeight, minHeight: theme.layout.controlHeight, paddingHorizontal: theme.spacing.cardInset, justifyContent: 'center', alignItems: 'center', borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.hearingBorder, backgroundColor: theme.colors.hearingSurface },
});
