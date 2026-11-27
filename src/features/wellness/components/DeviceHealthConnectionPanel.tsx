import React, { memo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellnessStyles as s } from '@/shared/theme/wellnessStyles';
import { deviceHealthNames, deviceHealthReadNotice } from '@/features/wellness/constants/deviceHealth';
import { useDeviceHealth } from '@/features/wellness/hooks/useDeviceHealth';
import { useDeviceHealthNavigation } from '@/features/wellness/hooks/useDeviceHealthNavigation';
import { WellnessJournalPanel } from '@/features/wellness/components/WellnessJournalPanel';
import { Button, IconButton } from '@/shared/ui/Controls';
interface DeviceHealthConnectionPanelProps {}
export const DeviceHealthConnectionPanel = memo(function DeviceHealthConnectionPanel(_props: DeviceHealthConnectionPanelProps) {
  const health = useDeviceHealth(); const navigation = useDeviceHealthNavigation();
  const source = health.availability?.source;
  const provider = source ? deviceHealthNames[source] : 'Apple 건강 · 삼성 헬스';
  const status = health.busy ? '기기 기록을 확인하는 중' : health.hasData ? '기기 기록 불러옴' : health.enabled ? '읽기 요청 완료 · 기록 없음' : health.availability?.status === 'ready' ? '연결 전' : '설치 기기에서 연결';
  return <WellnessJournalPanel image="activity">
    <Text style={s.kicker}>CONNECTED WELLNESS / READ ONLY</Text>
    <View style={s.between}><View style={[s.row, s.flex]}><Feather name="smartphone" size={22} color={theme.colors.scoreAccent}/><Text accessibilityRole="header" style={[s.section, s.flex]}>{provider}</Text></View>{health.enabled ? <IconButton icon="refresh-cw" label="건강 앱 기록 다시 동기화" disabled={health.busy} onPress={() => void health.refresh()}/> : null}</View>
    <View style={styles.status}><View style={[styles.dot, health.hasData ? styles.activeDot : null]}/><Text accessibilityLiveRegion="polite" style={styles.statusText}>{status}</Text></View>
    <Text style={s.body}>{deviceHealthReadNotice}</Text>
    {health.snapshot ? <Text style={s.body}>최근 동기화 {new Date(health.snapshot.synced_at).toLocaleString('ko-KR')} · 앱이 열려 있는 동안 1분마다 갱신</Text> : health.availability ? <Text style={s.body}>{health.availability.message}</Text> : null}
    {!health.enabled ? <Button label={source ? `${provider} 연결하기` : '휴대폰 건강 앱 연결하기'} icon="link" busy={health.busy} onPress={() => void health.connect()}/> : <Button secondary label="읽기 권한 다시 확인" icon="shield" busy={health.busy} onPress={() => void health.connect()}/>}
    {health.error ? <View style={s.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text accessibilityRole="alert" style={[s.error, s.flex]}>{health.error}</Text></View> : null}
    {health.snapshot?.warnings.length ? <Text accessibilityRole="alert" style={s.error}>{health.snapshot.warnings.join('\n')}</Text> : null}
    <View style={styles.guide}>
      {source !== 'samsung_health' ? <><Text style={styles.guideTitle}>iPhone · Apple 건강</Text><Text style={s.body}>연결 버튼에서 걸음 수·수면 읽기를 선택하세요. 건강 앱의 프로필 → 앱 및 서비스에서 이 앱의 권한을 변경할 수 있습니다. Apple은 읽기 거부 상태를 앱에 공개하지 않아 기록 없음과 권한 거부를 구분할 수 없습니다.</Text></> : null}
      {source !== 'apple_health' ? <><Text style={styles.guideTitle}>Galaxy · 삼성 헬스</Text><Text style={s.body}>삼성 헬스 → 설정 → Health Connect에서 걸음 수·수면 공유를 켜고, 이 앱에는 읽기를 허용하세요. Galaxy Watch를 사용한다면 먼저 삼성 헬스와 동기화하세요. 다른 건강 앱의 기록은 섞지 않습니다.</Text></> : null}
      <Text style={s.body}>수면 기록은 워치나 건강 앱의 수면 데이터가 있어야 표시됩니다. 기록이 없으면 값을 만들거나 0시간으로 처리하지 않습니다.</Text>
    </View>
    {Platform.OS !== 'web' ? <Button secondary label={health.availability?.status === 'update_required' ? 'Health Connect 설치 · 업데이트' : '건강 앱 · 권한 설정 열기'} icon="settings" disabled={health.busy} onPress={() => void health.openSettings()}/> : null}
    <Button secondary label="건강 정보 이용 안내" icon="info" onPress={navigation.openPrivacy}/>
    {health.enabled ? <Button secondary label="연결 해제 · 앱의 가져온 기록 비우기" icon="x-circle" disabled={health.busy} onPress={health.disconnect}/> : null}
    {health.enabled ? <Text style={s.body}>연결 해제는 이 앱의 읽기와 표시를 중단합니다. 건강 앱의 원본 기록·권한은 삭제하지 않으며, 권한 철회는 건강 앱 설정에서 가능합니다.</Text> : null}
  </WellnessJournalPanel>;
});
const styles = StyleSheet.create({
  status: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  dot: { width: theme.spacing.sm, height: theme.spacing.sm, borderRadius: theme.radii.pill, backgroundColor: theme.colors.muted }, activeDot: { backgroundColor: theme.colors.success },
  statusText: { color: theme.colors.scoreAccent, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false, flexShrink: 1 },
  guide: { borderTopWidth: 1, borderTopColor: theme.colors.mediaBorder, paddingTop: theme.spacing.md, gap: theme.spacing.sm },
  guideTitle: { color: theme.colors.white, fontWeight: '600', fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
});
