import React, { memo } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { hearingSharePlatforms, type HearingSharePlatform } from '@/features/hearing/constants/hearingTest';
import { IconButton } from '@/shared/ui/Controls';
import { HearingButton as Button } from '@/features/hearing/components/HearingTestUI';
import { HearingCheck } from '@/features/hearing/components/HearingTestUI';
import { useHearingShareConsent } from '@/features/hearing/hooks/useHearingShareConsent';
interface HearingShareSheetProps { visible: boolean; busy: boolean; notice: string; error: string; onClose: () => void; onShare: (platform: HearingSharePlatform) => void; }
export const HearingShareSheet = memo(function HearingShareSheet({ visible, busy, notice, error, onClose, onShare }: HearingShareSheetProps) {
  const consent = useHearingShareConsent(visible);
  return <ScreenModal visible={visible} transparent animationType="fade" supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} onRequestClose={onClose}><SafeAreaView edges={['top', 'bottom']} style={s.overlay}><View style={[s.sheet, { height: '90%' }]}><View style={s.between}><Text style={s.section}>청력테스트 결과 공유</Text><IconButton icon="x" label="공유 닫기" disabled={busy} onPress={onClose}/></View><Text style={s.caption}>이름·생년월일·이메일은 제외하지만 건강 관련 응답 기록입니다. 수신자와 공개 범위를 확인해 주세요. 앱에서 자동 게시하지 않습니다.</Text><HearingCheck label="건강 관련 결과 기록을 선택한 외부 서비스로 공유하거나 복사하는 것에 동의합니다." value={consent.accepted} disabled={busy} onChange={consent.toggle}/><Text style={s.caption}>외부 메신저 실행 전 앱 설치 여부를 안전하게 확인합니다. 미설치 시 클립보드 복사 또는 기기 공유 메뉴로 이어집니다.</Text><FlatList style={s.list} data={hearingSharePlatforms} keyExtractor={item => item.value} contentContainerStyle={s.optionList} showsVerticalScrollIndicator={false} renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.label}로 결과 공유`} disabled={!consent.accepted || busy} onPress={() => onShare(item.value)} style={({ pressed }) => [s.choice, pressed ? s.pressed : null, !consent.accepted || busy ? s.disabled : null]}><Feather name={item.icon} size={20} color={theme.colors.hearingAccent}/><Text style={s.optionText}>{item.label}</Text></Pressable>}/>{notice ? <Text accessibilityLiveRegion="polite" style={s.caption}>{notice}</Text> : null}{error ? <Text accessibilityLiveRegion="polite" style={s.error}>{error}</Text> : null}<Button secondary label="닫기" disabled={busy} onPress={onClose}/></View></SafeAreaView></ScreenModal>;
});
