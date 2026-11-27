import React, { memo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import type { useHearingUsageState } from '@/features/hearing/hooks/useHearingUsageState';
import { useHearingUsageView } from '@/features/hearing/hooks/useHearingUsageView';
import { HearingUsageNotice } from '@/features/hearing/components/HearingUsageNotice';
import { InfoState } from '@/shared/ui/Controls';
import { HearingButton as Button } from '@/features/hearing/components/HearingTestUI';
interface HearingUsageGateProps { usage: ReturnType<typeof useHearingUsageState>; onMembership: () => void; onClose: () => void; }
export const HearingUsageGate = memo(function HearingUsageGate({ usage, onMembership, onClose }: HearingUsageGateProps) {
  const view = useHearingUsageView(usage);
  return <ScrollView style={s.list} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
    <View style={s.hero}><Text style={s.kicker}>OBLIGE · HEARING ROUTINE</Text><Text accessibilityRole="header" style={s.title}>청력테스트</Text><Text style={s.body}>주 1회, 나의 듣는 경험을 기록하는 시간</Text></View>
    {usage.loading ? <InfoState loading title="이용 횟수를 확인하는 중"/> : usage.error || !usage.status ? <InfoState error title="이용 기록을 확인해 주세요" description={usage.error} onRetry={() => void usage.refresh()}/> : <>
      <HearingUsageNotice usage={usage}/>
      <View style={s.card}>
        <View style={s.row}><Feather name={usage.status.requiresMembership ? 'lock' : 'calendar'} size={24} color={theme.colors.hearingAccent}/><Text style={[s.section, s.flex]}>{view.title}</Text></View>
        {usage.status.requiresMembership ? <><Text style={s.body}>비회원은 같은 달에 3회까지 이용할 수 있습니다. 4회째부터 회원가입 또는 로그인 후 이용해 주세요.</Text><Text style={s.caption}>비회원 월 이용 횟수 갱신일: {view.nextMonthLabel}</Text></> : null}
        {usage.status.weekUsed ? <Text style={s.body}>이번 주 1회를 이미 이용했습니다. 다음 테스트는 {view.nextWeekLabel}부터 시작할 수 있습니다. 회원가입해도 이번 주 이용 횟수는 유지됩니다.</Text> : null}
        {usage.status.requiresMembership ? <Button label="회원가입 · 로그인" icon="user" onPress={onMembership}/> : null}
      </View>
    </>}
    <Button secondary label="테스트 닫기" onPress={onClose}/>
  </ScrollView>;
});
