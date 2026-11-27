import React from 'react';
import { Stack } from 'expo-router';
import { theme } from '@/shared/theme/theme';
import { NavigationScene } from '@/core/shell/components/NavigationScene';

export function SoundLayout() {
  return <Stack screenLayout={({ children, navigation }) => <NavigationScene navigation={navigation}>{children}</NavigationScene>} screenOptions={{ headerShown: true, presentation: 'card', freezeOnBlur: false, headerTransparent: false, headerStyle: { backgroundColor: theme.colors.heroMid }, headerTintColor: theme.colors.white, headerTitleStyle: { fontSize: theme.type.section, fontWeight: '600' }, headerShadowVisible: false, contentStyle: { backgroundColor: theme.colors.heroStart, minHeight: 0, overflow: 'hidden' }, animation: 'none' }}>
    <Stack.Screen name="index" options={{ headerShown: false, title: '무드에딧' }}/>
    <Stack.Screen name="mood" options={{ title: '기분 선택' }}/>
    <Stack.Screen name="collections" options={{ title: '사운드 컬렉션' }}/>
    <Stack.Screen name="collection" options={{ title: '컬렉션 수록곡' }}/>
    <Stack.Screen name="recommendations" options={{ title: 'AI 음악 추천' }}/>
    <Stack.Screen name="player" options={{ title: '플레이어 · 종료 타이머' }}/>
  </Stack>;
}
export default SoundLayout;
