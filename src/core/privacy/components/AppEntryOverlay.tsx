import React from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { AppModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useAppEntry } from '@/core/privacy/hooks/useAppEntry';
import { useBrandEntrance } from '@/core/privacy/hooks/useBrandEntrance';
import { BrandMark } from '@/shared/ui/BrandMark';
import { ConsentScreen } from '@/core/privacy/components/ConsentScreen';
import { InfoState } from '@/shared/ui/Controls';
interface BrandEntranceProps { onComplete: () => void; }
function BrandEntrance({ onComplete }: BrandEntranceProps) {
  const { opacity } = useBrandEntrance(onComplete);
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.splash}><Animated.View style={{ opacity }}><BrandMark width={theme.layout.logoWidth + theme.spacing.xxl}/></Animated.View></SafeAreaView>;
}
interface AppEntryOverlayProps { }
export function AppEntryOverlay(_props: AppEntryOverlayProps) {
  const entry = useAppEntry();
  const auth = useAuth();
  const visible = !auth.recoveryRequired && (entry.splashVisible || entry.loading || entry.needsConsent || Boolean(entry.error));
  return <AppModal visible={visible} animationType="none" statusBarTranslucent onRequestClose={() => undefined}>
    <View style={styles.screen}>
      {entry.splashVisible ? <BrandEntrance onComplete={entry.finishEntrance}/> : entry.loading ? <SafeAreaView style={styles.center}><InfoState loading title="오블리주를 준비하고 있습니다"/></SafeAreaView> : entry.needsConsent ? <ConsentScreen/> : <SafeAreaView style={styles.center}><InfoState error title="동의 기록을 확인해 주세요" description={entry.error} onRetry={() => void entry.refresh()}/></SafeAreaView>}
    </View>
  </AppModal>;
}
const styles = StyleSheet.create({ screen: { flex: 1, backgroundColor: theme.colors.footer }, splash: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.footer }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.heroStart, padding: theme.spacing.pageInset } });
