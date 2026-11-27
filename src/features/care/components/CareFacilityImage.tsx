import React, { memo } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import type { CareFacilityPhoto } from '@/features/care/constants/careLounge';
import { useCarePhotoStatus } from '@/features/care/hooks/useCareGallery';
import { Button } from '@/shared/ui/Controls';
interface CareFacilityImageProps { photo: CareFacilityPhoto; style?: StyleProp<ViewStyle>; compact?: boolean; contentFit?: 'cover' | 'contain'; }
export const CareFacilityImage = memo(function CareFacilityImage({ photo, style, compact = false, contentFit = 'cover' }: CareFacilityImageProps) {
  const status = useCarePhotoStatus(photo.uri);
  return <View style={[styles.frame, style]}>{status.failed ? <View style={styles.fallback}><Feather name="image" size={24} color={theme.colors.scoreAccent}/>{compact ? null : <><Text style={styles.label}>사진을 불러오지 못했습니다</Text><Button secondary label="사진 다시 보기" onPress={status.retry}/></>}</View> : <Image key={`${photo.id}-${status.attempt}`} source={{ uri: photo.uri }} contentFit={contentFit} transition={200} onError={status.fail} style={StyleSheet.absoluteFillObject} accessibilityLabel={`${photo.label}, 해당 기관의 실제 사진이 아닙니다`}/>}</View>;
});
const styles = StyleSheet.create({
  frame: { backgroundColor: theme.colors.photoFallback, overflow: 'hidden', borderRadius: theme.radii.sm },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, padding: theme.spacing.sm },
  label: { color: theme.colors.subtle, fontSize: theme.type.body, textAlign: 'center', includeFontPadding: false },
});
