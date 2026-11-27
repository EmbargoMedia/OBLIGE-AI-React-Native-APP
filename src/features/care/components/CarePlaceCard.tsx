import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import type { CarePlace } from '@/features/care/constants/careLounge';
import { carePhotoLimit } from '@/features/care/constants/careCuration';
import { useCarePlaceView } from '@/features/care/hooks/useCarePlaceView';
import { CareFacilityImage } from '@/features/care/components/CareFacilityImage';
import { CareFavoriteButton } from '@/features/care/components/CareFavoriteButton';
interface CarePlaceCardProps { place: CarePlace; onPress: () => void; }
export const CarePlaceCard = memo(function CarePlaceCard({ place, onPress }: CarePlaceCardProps) {
  const cover = place.photos?.[0];
  const view = useCarePlaceView(place);
  return <View style={s.card}>
    {cover ? <Pressable accessibilityRole="button" accessibilityLabel={`${view.name}, 가상 기관 시설 참고 사진 보기`} onPress={onPress} style={({ pressed }) => [styles.cover, pressed ? s.pressed : null]}><CareFacilityImage compact photo={cover} style={styles.image}/><View pointerEvents="none" style={styles.photoBadge}><Feather name="image" size={16} color={theme.colors.white}/><Text style={styles.photoLabel}>{Math.min(carePhotoLimit, place.photos?.length ?? 0)}장 · 참고 사진</Text></View></Pressable> : null}
    <View style={styles.headingRow}><Pressable accessibilityRole="button" accessibilityLabel={`${view.name}, 가상 기관 상세 보기`} onPress={onPress} style={({ pressed }) => [styles.titleLink, pressed ? s.pressed : null]}><View style={s.flex}><Text style={s.kicker}>가상 기관</Text><Text style={s.heading}>{view.name}</Text></View><Feather name="chevron-right" size={20} color={theme.colors.scoreAccent}/></Pressable><CareFavoriteButton name={view.name} saved={view.saved} disabled={view.disabled} onPress={view.toggleFavorite}/></View>
    <View style={styles.tags}>{place.tags.map(tag => <View key={tag} style={styles.tag}><Text style={styles.tagLabel}>{tag}</Text></View>)}</View>
    <Text style={styles.disclaimer}>참고 사진 · 실제 기관 사진 아님{view.saved ? ' · 기기에 저장됨' : ''}</Text>
  </View>;
});
const styles = StyleSheet.create({
  cover: { height: theme.layout.postCardImageHeight, borderRadius: theme.radii.sm, overflow: 'hidden' }, image: { flex: 1, width: '100%' },
  photoBadge: { position: 'absolute', bottom: theme.spacing.sm, right: theme.spacing.sm, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, backgroundColor: theme.colors.mediaShade, borderRadius: theme.radii.pill, paddingVertical: theme.spacing.xs, paddingHorizontal: theme.spacing.cardInset },
  photoLabel: { color: theme.colors.white, fontSize: theme.type.caption, includeFontPadding: false },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }, titleLink: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  tag: { borderRadius: theme.radii.pill, paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.xs, backgroundColor: theme.colors.expertBadge },
  tagLabel: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: theme.spacing.lg, includeFontPadding: false },
  disclaimer: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: theme.spacing.lg, includeFontPadding: false },
});
