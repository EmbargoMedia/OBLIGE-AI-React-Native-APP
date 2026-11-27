import React, { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
const photos: Record<string, any> = {
  // welcome: require('@/assets/resort-stillness.webp'),
  // question: require('@/assets/resort-spa.webp'),
  // sound: require('@/assets/sound-meditate.webp'),
  // result: require('@/assets/resort-meditation.webp'),
  // profile: require('@/assets/resort-stillness.webp'),
  // devices: require('@/assets/resort-focus.webp'),
  // insight: require('@/assets/resort-yoga.webp'),
};
type PhotoKey = 'welcome' | 'question' | 'sound' | 'result' | 'profile' | 'devices' | 'insight';
interface HearingImagePanelProps { image: PhotoKey; children: ReactNode; hero?: boolean; contentStyle?: StyleProp<ViewStyle>; }
export const HearingImagePanel = memo(function HearingImagePanel({ image: _image, children, hero = false, contentStyle }: HearingImagePanelProps) {
  return <View style={styles.panel}>
    {/* <Image source={photos[image]} contentFit="cover" transition={200} style={StyleSheet.absoluteFillObject} accessible={false}/> */}
    <LinearGradient colors={[theme.colors.hearingImageTop, theme.colors.hearingImageShade, theme.colors.hearingSurface]} locations={[0, 0.5, 1]} style={[styles.content, hero ? styles.hero : null, contentStyle]}>{children}</LinearGradient>
  </View>;
});
const styles = StyleSheet.create({
  panel: { minWidth: 0, overflow: 'hidden', borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.hearingBorder, backgroundColor: theme.colors.hearingSurface },
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  hero: { minHeight: theme.layout.hearingWelcomeHeight, justifyContent: 'flex-end' },
});
