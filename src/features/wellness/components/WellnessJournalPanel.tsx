import React, { memo, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
const journalPhotos: Record<string, any> = {
  // hearing: require('@/assets/resort-focus.webp'),
  // cognition: require('@/assets/resort-meditation.webp'),
  // activity: require('@/assets/resort-pilates.webp'),
  // sleep: require('@/assets/resort-stillness.webp'),
};
type JournalPhotoKey = 'hearing' | 'cognition' | 'activity' | 'sleep';
interface WellnessJournalPanelProps { children: ReactNode; image?: JournalPhotoKey; style?: StyleProp<ViewStyle>; compact?: boolean; }
export const WellnessJournalPanel = memo(function WellnessJournalPanel({ children, image, style, compact = false }: WellnessJournalPanelProps) {
  return <View style={[styles.panel, style]}>
    {/* {image && journalPhotos[image] ? <Image source={journalPhotos[image]} transition={200} contentFit="cover" contentPosition="center" style={StyleSheet.absoluteFillObject} accessible={false}/> : null} */}
    <LinearGradient pointerEvents="none" colors={image ? [theme.colors.hearingImageTop, theme.colors.hearingImageShade, theme.colors.heroMid] : [theme.colors.panelStart, theme.colors.heroMid]} style={StyleSheet.absoluteFillObject}/>
    <View style={[styles.content, compact ? styles.compactContent : null]}>{children}</View>
  </View>;
});
const styles = StyleSheet.create({
  panel: { minWidth: 0, borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.lg, overflow: 'hidden', backgroundColor: theme.colors.scoreSurface },
  content: { padding: theme.spacing.lg, gap: theme.spacing.md },
  compactContent: { padding: theme.spacing.cardInset, gap: theme.spacing.xs },
});
