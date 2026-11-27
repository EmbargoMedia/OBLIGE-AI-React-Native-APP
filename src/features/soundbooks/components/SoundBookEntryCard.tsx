import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { wellbeingCollectionArtwork } from '@/features/sound/constants/wellbeing';
import { useSoundBookNavigation } from '@/features/soundbooks/hooks/useSoundBooks';
import { soundBookStyles as s } from '@/features/soundbooks/constants/soundBookStyles';
import { soundBookCollectionTitle, soundBookCollectionKicker } from '@/features/soundbooks/constants/soundBooks';

interface SoundBookEntryCardProps {}
export const SoundBookEntryCard = memo(function SoundBookEntryCard(_props: SoundBookEntryCardProps) {
  const navigation = useSoundBookNavigation();
  return <Pressable accessibilityRole="button" accessibilityLabel={`${soundBookCollectionTitle} 열기`} onPress={navigation.openShelf} style={({ pressed }) => [styles.card, pressed ? s.pressed : null]}>
    <Image source={wellbeingCollectionArtwork.spa} transition={200} contentFit="cover" style={StyleSheet.absoluteFillObject}/>
    <LinearGradient pointerEvents="none" colors={[theme.colors.mediaScrim, theme.colors.mediaShade, theme.colors.heroMid]} style={StyleSheet.absoluteFillObject}/>
    <View style={styles.copy}><Text style={s.kicker}>{soundBookCollectionKicker}</Text><Text style={styles.title}>{soundBookCollectionTitle}</Text><Text style={styles.caption}>한 권의 책, 나만의 쉼.</Text></View>
    <View style={styles.arrow}><Feather name="arrow-up-right" size={21} color={theme.colors.scoreAccent}/></View>
  </Pressable>;
});
const styles = StyleSheet.create({
  card: { minHeight: theme.layout.soundHeroHeight, padding: theme.spacing.md, overflow: 'hidden', borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.heroMid, justifyContent: 'flex-end' },
  copy: { gap: theme.spacing.xs, paddingRight: theme.spacing.xl },
  title: { color: theme.colors.white, fontSize: theme.type.mediaTitle, fontWeight: '600', lineHeight: 28, includeFontPadding: false },
  caption: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  arrow: { position: 'absolute', top: theme.spacing.cardInset, right: theme.spacing.cardInset, width: theme.layout.controlHeight, height: theme.layout.controlHeight, backgroundColor: theme.colors.mediaShade, borderRadius: theme.radii.pill, alignItems: 'center', justifyContent: 'center' },
});
