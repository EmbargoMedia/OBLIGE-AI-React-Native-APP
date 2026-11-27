import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
import type { HomePhoto } from '@/features/home/services/homeService';

interface PhotoCardProps {
  label: string;
  photo: HomePhoto;
  selected: boolean;
  onPress: () => void;
  compact?: boolean;
  emphasis?: boolean;
}

export const PhotoCard = memo(function PhotoCard({ label, photo, selected, onPress, compact = false, emphasis = false }: PhotoCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.card, compact ? styles.compact : null, selected ? styles.selected : null, pressed ? styles.pressed : null]}
    >
      <Image
        source={photo.source ?? { uri: photo.uri }}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        contentPosition="center"
        transition={250}
        cachePolicy="memory-disk"
        accessible={false}
      />
      <View pointerEvents="none" style={[StyleSheet.absoluteFillObject, styles.wash]} />
      <LinearGradient
        colors={[theme.colors.photoOverlayStart, theme.colors.photoOverlayMid, theme.colors.photoOverlayEnd]}
        locations={[0, 0.42, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
      <View style={styles.caption}>
        <Text style={[styles.label, emphasis ? styles.emphasis : null]}>{label}</Text>
        <View style={[styles.selectionLine, selected ? styles.selectionVisible : null]} />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.layout.healthCardHeight,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: theme.colors.photoBorder,
    backgroundColor: theme.colors.photoFallback,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  compact: { minHeight: theme.layout.chipHeight },
  selected: { borderColor: theme.colors.photoSelected },
  pressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  wash: { backgroundColor: theme.colors.photoWash },
  caption: { alignItems: 'center', paddingHorizontal: theme.spacing.xs, paddingTop: theme.spacing.lg, paddingBottom: theme.spacing.sm, gap: theme.spacing.sm },
  label: { width: '100%', flexShrink: 1, color: theme.colors.white, fontSize: theme.type.body, fontWeight: '600', lineHeight: 24, letterSpacing: -0.5, textAlign: 'center', includeFontPadding: false },
  emphasis: { color: theme.colors.white },
  selectionLine: { width: theme.spacing.lg, height: 2, borderRadius: theme.radii.pill, backgroundColor: theme.colors.transparent },
  selectionVisible: { backgroundColor: theme.colors.photoSelected },
});
