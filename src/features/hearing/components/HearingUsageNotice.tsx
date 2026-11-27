import React, { memo } from 'react';
import { Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { hearingUsagePolicy } from '@/features/hearing/constants/hearingUsage';
import type { useHearingUsageState } from '@/features/hearing/hooks/useHearingUsageState';
import { useHearingUsageView } from '@/features/hearing/hooks/useHearingUsageView';
interface HearingUsageNoticeProps { usage: ReturnType<typeof useHearingUsageState>; }
export const HearingUsageNotice = memo(function HearingUsageNotice({ usage }: HearingUsageNoticeProps) {
  const view = useHearingUsageView(usage);
  if (usage.previewMode) return <View style={s.card}>
    <View style={s.row}><Feather name="unlock" size={20} color={theme.colors.scoreAccent}/><Text style={[s.section, s.flex]}>배포 전 · 누구나 이용 가능</Text></View>
    <Text style={s.body}>{hearingUsagePolicy.notice}</Text>
    <Text style={s.caption}>{hearingUsagePolicy.calendarNotice}</Text>
    <Text style={s.caption}>{hearingUsagePolicy.storageNotice}</Text>
  </View>;
  return <View style={s.card}>
    <View style={s.row}><Feather name="calendar" size={20} color={theme.colors.scoreAccent}/><Text style={[s.section, s.flex]}>{view.countLabel}</Text></View>
    <Text style={s.body}>{hearingUsagePolicy.notice}</Text>
    <Text style={s.caption}>{hearingUsagePolicy.calendarNotice}</Text>
    {usage.admitted ? <Text accessibilityLiveRegion="polite" style={s.caption}>현재 테스트는 집계된 1회 이용으로 계속 진행할 수 있습니다. 초기화 후 새 테스트는 다음 주부터 이용할 수 있습니다.</Text> : null}
    <Text style={s.caption}>{hearingUsagePolicy.storageNotice}</Text>
  </View>;
});
