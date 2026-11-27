import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { useAuthCallbackScreen } from '@/core/auth/hooks/useAuthCallbackScreen';
import { BrandMark } from '@/shared/ui/BrandMark';
import { Button, InfoState } from '@/shared/ui/Controls';

interface AuthCallbackScreenProps { }
export function AuthCallbackScreen(_props: AuthCallbackScreenProps) {
  const callback = useAuthCallbackScreen();
  return <LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} style={styles.screen}>
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <BrandMark/>
        {callback.loading ? <InfoState loading title="인증 정보를 확인하고 있습니다"/> : <View style={styles.card}>
          <Feather name={callback.connected ? 'check-circle' : callback.needsConsent ? 'shield' : 'user-check'} size={32} color={theme.colors.scoreAccent}/>
          <Text accessibilityRole="header" style={styles.title}>{callback.connected ? '계정이 연결되었습니다' : callback.needsConsent ? '서비스 이용 동의 확인' : '소셜 로그인 · 계정 인증'}</Text>
          <Text style={styles.description}>{callback.connected ? '오블리주의 멤버 서비스를 이용할 수 있습니다.' : callback.needsConsent ? '소셜 계정 연결이 완료되었습니다. 필수 약관 동의를 완료하면 모든 멤버 서비스를 바로 이용할 수 있습니다.' : '인증이 완료되지 않았습니다. 로그인 화면에서 Apple 또는 Google 계정을 다시 선택해 주세요.'}</Text>
          {callback.error ? <Text accessibilityRole="alert" style={styles.error}>{callback.error}</Text> : null}
          <Button label={callback.connected ? '오블리주 시작하기' : callback.needsConsent ? '동의하고 계속하기' : '회원가입 · 로그인으로 이동'} onPress={callback.connected ? callback.continueToApp : callback.needsConsent ? callback.openConsent : callback.openLogin}/>
        </View>}
      </ScrollView>
    </SafeAreaView>
  </LinearGradient>;
}
const styles = StyleSheet.create({
  screen: { flex: 1 }, safe: { flex: 1, alignItems: 'center' },
  scroll: { flex: 1, width: '100%', maxWidth: theme.layout.homeMaxWidth },
  content: { flexGrow: 1, justifyContent: 'center', padding: theme.spacing.lg, gap: theme.spacing.xl },
  card: { gap: theme.spacing.lg, padding: theme.spacing.lg, backgroundColor: theme.colors.scoreSurface, borderColor: theme.colors.scoreBorder, borderWidth: 1, borderRadius: theme.radii.lg },
  title: { color: theme.colors.text, fontSize: theme.type.title, fontWeight: '600', lineHeight: 34, includeFontPadding: false },
  description: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  error: { color: theme.colors.error, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
});
