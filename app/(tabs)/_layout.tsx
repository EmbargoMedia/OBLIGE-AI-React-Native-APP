import React from 'react';
import { StyleSheet, View } from 'react-native';
import { usePathname } from 'expo-router';
import Tabs from 'expo-router/tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SimpleLineIcons } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { NavigationScene } from '@/core/shell/components/NavigationScene';
import { AppHeader } from '@/core/shell/components/AppHeader';
import { HomeFooter } from '@/core/shell/components/HomeFooter';

export function TabLayout() {
  const pathname = usePathname();
  return <View style={styles.canvas}>
    <LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} locations={[0, 0.72, 1]} style={styles.app}>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
        <AppHeader reduceBottomSpacing={pathname === '/' || pathname === '/(tabs)'}/>
        <View style={styles.navigation}>
            <Tabs detachInactiveScreens screenLayout={({ children, navigation }) => <NavigationScene navigation={navigation}>{children}</NavigationScene>} screenOptions={{ headerShown: false, animation: 'none', lazy: true, freezeOnBlur: false, sceneStyle: { backgroundColor: theme.colors.heroStart, minHeight: 0, overflow: 'hidden' }, tabBarHideOnKeyboard: true, tabBarActiveTintColor: theme.colors.mediaMuted, tabBarInactiveTintColor: theme.colors.mediaMuted, tabBarLabelStyle: { fontSize: theme.type.caption, fontWeight: '400', lineHeight: 22, includeFontPadding: false } }} tabBar={({ state, navigation }) => {
              const name = state.routes[state.index]?.name;
              return <HomeFooter active={name === 'index' || name === 'consultation' || name === 'hearing-hospitals' || name === 'hearing-centers' || name === 'welfare-support' ? 'home' : name === 'sound' ? 'sound' : name === 'account' || name === 'consultation-settings' || name === 'stripe-payment' || name === 'consultation-wallet' || name === 'consultation-payments' || name === 'consultation-receipt' ? 'account' : 'community'} keepVisibleOnKeyboard={name === 'consultation'} onHome={() => navigation.navigate('index')} onSound={() => navigation.navigate('sound', { screen: 'index' })} onCommunity={() => navigation.navigate('community')} onAccount={() => navigation.navigate('account')}/>;
            }}>
              <Tabs.Screen name="index" options={{ title: '발견', tabBarIcon: ({ color }) => <SimpleLineIcons name="compass" size={theme.type.title} color={color}/> }}/>
              <Tabs.Screen name="sound" options={{ title: '무드에딧', tabBarIcon: ({ color }) => <SimpleLineIcons name="music-tone-alt" size={theme.type.title} color={color}/> }}/>
              <Tabs.Screen name="community" options={{ title: '라운지', tabBarIcon: ({ color }) => <SimpleLineIcons name="cup" size={theme.type.title} color={color}/> }}/>
              <Tabs.Screen name="account" options={{ title: '마이', tabBarIcon: ({ color }) => <SimpleLineIcons name="user" size={theme.type.title} color={color}/> }}/>
              <Tabs.Screen name="consultation" options={{ href: null, title: 'AI 건강 상담' }}/>
              <Tabs.Screen name="hearing-hospitals" options={{ href: null, title: '청력병원' }}/>
              <Tabs.Screen name="hearing-centers" options={{ href: null, title: '청력센터' }}/>
              <Tabs.Screen name="welfare-support" options={{ href: null, title: '복지지원' }}/>
              <Tabs.Screen name="search" options={{ href: null }}/>
              <Tabs.Screen name="notifications" options={{ href: null }}/>
              <Tabs.Screen name="messages" options={{ href: null }}/>
              <Tabs.Screen name="article" options={{ href: null, title: '청력 · 마음 저널' }}/>
              <Tabs.Screen name="experts" options={{ href: null, title: '전문가 라운지' }}/>
              <Tabs.Screen name="expert" options={{ href: null, title: '전문가 프로필' }}/>
              <Tabs.Screen name="expert-checkout" options={{ href: null, title: '상담 준비' }}/>
              <Tabs.Screen name="expert-chat" options={{ href: null, title: '채팅 상담' }}/>
              <Tabs.Screen name="expert-video" options={{ href: null, title: '화상상담' }}/>
              <Tabs.Screen name="expert-video-settings" options={{ href: null, title: '화상상담 설정' }}/>
              <Tabs.Screen name="expert-video-review" options={{ href: null, title: '요청 내용 확인' }}/>
              <Tabs.Screen name="consultation-settings" options={{ href: null, title: '상담 결제 설정' }}/>
              <Tabs.Screen name="stripe-payment" options={{ href: null, title: 'Stripe 결제' }}/>
              <Tabs.Screen name="consultation-wallet" options={{ href: null, title: '잔액 · 상담권 · 잔여 시간' }}/>
              <Tabs.Screen name="consultation-payments" options={{ href: null, title: '결제 내역 · 영수증' }}/>
              <Tabs.Screen name="consultation-receipt" options={{ href: null, title: '결제 상세 · PDF 영수증' }}/>

            </Tabs>
        </View>
      </SafeAreaView>
    </LinearGradient>
  </View>;
}
export default TabLayout;
const styles = StyleSheet.create({
  canvas: { flex: 1, minHeight: 0, backgroundColor: theme.colors.background, alignItems: 'center' },
  app: { flex: 1, minHeight: 0, width: '100%', maxWidth: theme.layout.homeMaxWidth, overflow: 'hidden' },
  safe: { flex: 1, minHeight: 0, minWidth: 0 },
  navigation: { flex: 1, minHeight: 0, minWidth: 0, overflow: 'hidden' },
});
