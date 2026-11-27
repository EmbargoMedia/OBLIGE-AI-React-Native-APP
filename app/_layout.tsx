import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import { AlertProvider } from '@/shared/contexts/AlertContext';
import { AuthProvider } from '@/core/auth/contexts/AuthContext';
import { AppEntryProvider } from '@/core/privacy/contexts/AppEntryContext';
import { ProfilePhotoDraftProvider } from '@/core/storage/ProfilePhotoDraftContext';
import { ConsultationBillingProvider } from '@/features/consultation/contexts/ConsultationBillingContext';
import { AppEntryOverlay } from '@/core/privacy/components/AppEntryOverlay';
import { OAuthCallbackHandler } from '@/core/auth/components/OAuthCallbackHandler';
import { PasswordRecoveryOverlay } from '@/core/auth/components/PasswordRecoveryOverlay';
import { CommunityProvider } from '@/features/community/contexts/CommunityContext';
import { ListeningProvider } from '@/features/community/contexts/ListeningContext';
import { ArticleActivityProvider } from '@/features/community/contexts/ArticleActivityContext';
import { ExpertConsultationProvider } from '@/features/consultation/contexts/ExpertConsultationContext';
import { ConsultationPreviewProvider } from '@/features/consultation/contexts/ConsultationPreviewContext';
import { ExpertBookingPreviewProvider } from '@/features/consultation/contexts/ExpertBookingPreviewContext';
import { HealthConsultationProvider } from '@/features/consultation/contexts/HealthConsultationContext';
import { WellbeingProvider } from '@/features/sound/contexts/WellbeingContext';
import { WellbeingLibraryProvider } from '@/features/sound/contexts/WellbeingLibraryContext';
import { SoundBookLibraryProvider } from '@/features/soundbooks/contexts/SoundBookLibraryContext';
import { HearingTestProvider } from '@/features/hearing/contexts/HearingTestContext';
import { WellnessProvider } from '@/features/wellness/contexts/WellnessContext';
import { DeviceHealthProvider } from '@/features/wellness/contexts/DeviceHealthContext';
import { CognitionProvider } from '@/features/cognition/contexts/CognitionContext';
import { hearingResultTitles } from '@/features/hearing/constants/hearingTest';
import { NavigationScene } from '@/core/shell/components/NavigationScene';
import { CareFavoritesProvider } from '@/features/care/contexts/CareFavoritesContext';
import { soundBookCollectionTitle } from '@/features/soundbooks/constants/soundBooks';
export function RootLayout() {
  return <AlertProvider><SafeAreaProvider><AuthProvider><ProfilePhotoDraftProvider><ConsultationBillingProvider><AppEntryProvider><ArticleActivityProvider><CommunityProvider><ListeningProvider><ExpertConsultationProvider><ExpertBookingPreviewProvider><ConsultationPreviewProvider><WellbeingProvider><WellbeingLibraryProvider><SoundBookLibraryProvider><CareFavoritesProvider><HealthConsultationProvider><WellnessProvider><CognitionProvider><DeviceHealthProvider><HearingTestProvider>
    <OAuthCallbackHandler/>
    <StatusBar style="light"/>
    <Stack screenLayout={({ children, navigation }) => <NavigationScene navigation={navigation}>{children}</NavigationScene>} screenOptions={{ headerShown: false, presentation: 'card', animation: 'none', freezeOnBlur: false, headerTransparent: false, contentStyle: { backgroundColor: theme.colors.heroStart, minHeight: 0, overflow: 'hidden' } }}>
      <Stack.Screen name="index"/>
      <Stack.Screen name="(tabs)"/>
      <Stack.Screen name="(auth)/membership" options={{ headerShown: false }}/>
      <Stack.Screen name="(auth)/auth" options={{ headerShown: false }}/>
      <Stack.Screen name="(account)/account-management" options={{ headerShown: true, title: '계정 관리', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.scoreAccent, headerShadowVisible: false }}/>
      <Stack.Screen name="(account)/account-withdrawal" options={{ headerShown: true, title: '회원 탈퇴', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.scoreAccent, headerShadowVisible: false }}/>
      <Stack.Screen name="(consultation)/expert-booking-confirm" options={{ headerShown: true, title: '상담 예약 · 결제 미리보기', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.scoreAccent, headerTitleStyle: { fontSize: theme.type.section, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(auth)/password-reset" options={{ headerShown: true, title: '비밀번호 재설정', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.scoreAccent, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-test" options={{ headerShown: true, title: '청력테스트', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingAccent, headerTitleStyle: { color: theme.colors.hearingAccent, fontSize: theme.type.section, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-consent-details" options={{ headerShown: true, title: '동의서 전문', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingText, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-profile" options={{ headerShown: true, title: '기본정보', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingText, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-devices" options={{ headerShown: true, title: '기기 이용', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingText, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-questionnaire" options={{ headerShown: true, title: '청력 문진', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingText, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-guide" options={{ headerShown: true, title: '검사 안내 · 출처', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingText, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-result-details" options={{ headerShown: true, title: '문진·소리 상세 기록', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingText, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-result-share" options={{ headerShown: true, title: '결과 보관 · 공유', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingText, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-sound-test" options={{ headerShown: true, title: '소리 테스트', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingAccent, headerTitleStyle: { color: theme.colors.hearingAccent, fontSize: theme.type.section, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-result-infant" options={{ headerShown: true, title: hearingResultTitles.infant, headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingAccent, headerTitleStyle: { color: theme.colors.hearingAccent, fontSize: theme.type.section, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-result-teen" options={{ headerShown: true, title: hearingResultTitles.teen, headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingAccent, headerTitleStyle: { color: theme.colors.hearingAccent, fontSize: theme.type.section, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-result-adult" options={{ headerShown: true, title: hearingResultTitles.adult, headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.hearingAccent, headerTitleStyle: { color: theme.colors.hearingAccent, fontSize: theme.type.section, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(wellness)/device-health-privacy" options={{ headerShown: true, title: '건강 정보 이용 안내', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.white, headerShadowVisible: false }}/>
      <Stack.Screen name="(wellness)/wellness-dashboard" options={{ headerShown: true, title: '나의행복건강점수', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.white, headerShadowVisible: false }}/>
      <Stack.Screen name="(hearing)/hearing-history" options={{ headerShown: true, title: '청력 기록', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.white, headerShadowVisible: false }}/>
      <Stack.Screen name="(cognition)/cognition-test" options={{ headerShown: true, title: '인지체크', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.white, headerShadowVisible: false }}/>
      <Stack.Screen name="(cognition)/cognition-history" options={{ headerShown: true, title: '인지 기록', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.white, headerShadowVisible: false }}/>
      <Stack.Screen name="(soundbooks)/soundbooks" options={{ headerShown: true, title: soundBookCollectionTitle, headerStyle: { backgroundColor: theme.colors.bookShelf }, headerTintColor: theme.colors.white, headerTitleStyle: { fontSize: theme.type.mediaTitle, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(soundbooks)/soundbook" options={{ headerShown: true, title: soundBookCollectionTitle, headerStyle: { backgroundColor: theme.colors.bookSurface }, headerTintColor: theme.colors.bookInk, headerTitleStyle: { fontSize: theme.type.mediaTitle, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(care)/care-favorites" options={{ headerShown: true, title: '청력 케어 즐겨찾기', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.white, headerShadowVisible: false }}/>
      <Stack.Screen name="(soundbooks)/soundbook-library" options={{ headerShown: true, title: `${soundBookCollectionTitle} · 내 서재`, headerStyle: { backgroundColor: theme.colors.bookShelf }, headerTintColor: theme.colors.white, headerTitleStyle: { fontSize: theme.type.mediaTitle, fontWeight: '600' }, headerShadowVisible: false }}/>
      <Stack.Screen name="(auth)/membership-plans" options={{ headerShown: true, title: '멤버십 상품 구성', headerStyle: { backgroundColor: theme.colors.heroStart }, headerTintColor: theme.colors.white, headerShadowVisible: false }}/>
      <Stack.Screen name="(community)/post-compose" options={{ headerShown: true, title: '질문 · 이야기 작성', headerStyle: { backgroundColor: theme.colors.background }, headerTintColor: theme.colors.scoreAccent, headerTitleStyle: { color: theme.colors.text, fontSize: theme.type.section, fontWeight: '600' }, headerShadowVisible: false }}/>
    </Stack>
  </HearingTestProvider></DeviceHealthProvider></CognitionProvider></WellnessProvider></HealthConsultationProvider></CareFavoritesProvider></SoundBookLibraryProvider></WellbeingLibraryProvider></WellbeingProvider></ConsultationPreviewProvider></ExpertBookingPreviewProvider></ExpertConsultationProvider></ListeningProvider></CommunityProvider></ArticleActivityProvider>
    <AppEntryOverlay/>
    <PasswordRecoveryOverlay/>
  </AppEntryProvider></ConsultationBillingProvider></ProfilePhotoDraftProvider></AuthProvider></SafeAreaProvider></AlertProvider>;
}
export default RootLayout;
