import React, { memo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import type { CareGalleryValue } from '@/features/care/hooks/useCareGallery';
import { CareFacilityImage } from '@/features/care/components/CareFacilityImage';
import { IconButton } from '@/shared/ui/Controls';
interface CarePhotoGalleryProps { gallery: CareGalleryValue; }
export const CarePhotoGallery = memo(function CarePhotoGallery({ gallery }: CarePhotoGalleryProps) {
  if (!gallery.activePhoto) return null;
  return <View style={s.panel}>
    <View style={s.between}><Text style={s.kicker}>FACILITY GALLERY · SAMPLE</Text><Text accessibilityLiveRegion="polite" style={s.small}>{gallery.index + 1} / {gallery.images.length}</Text></View>
    <Text style={s.heading}>시설 둘러보기</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="시설 참고 사진 전체화면으로 확대" onPress={gallery.openViewer} style={({ pressed }) => [styles.main, pressed ? s.pressed : null]}><CareFacilityImage compact key={gallery.activePhoto.id} photo={gallery.activePhoto} style={styles.image}/><View pointerEvents="none" style={styles.expand}><Feather name="maximize-2" size={20} color={theme.colors.white}/><Text style={styles.expandLabel}>전체화면</Text></View></Pressable>
    <View style={s.row}><IconButton icon="chevron-left" label="이전 시설 예시 사진" onPress={gallery.previous} disabled={gallery.images.length < 2}/><Text style={[s.body, styles.caption]}>{gallery.activePhoto.label}</Text><IconButton icon="chevron-right" label="다음 시설 예시 사진" onPress={gallery.next} disabled={gallery.images.length < 2}/></View>
    <View style={styles.rail}><FlatList horizontal data={gallery.images} keyExtractor={item => item.id} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails} extraData={gallery.activePhoto.id} renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.label} 선택`} accessibilityState={{ selected: gallery.activePhoto?.id === item.id }} onPress={() => gallery.selectPhoto(item.id)} style={({ pressed }) => [styles.thumbnail, gallery.activePhoto?.id === item.id ? styles.selected : null, pressed ? s.pressed : null]}><CareFacilityImage compact photo={item} style={styles.thumbnailImage}/></Pressable>}/></View>
    <Text style={s.subtle}>참고 사진 · 실제 기관 사진 아님</Text>
  </View>;
});
const styles = StyleSheet.create({
  main: { width: '100%', aspectRatio: theme.layout.postImageAspect, overflow: 'hidden', borderRadius: theme.radii.sm },
  image: { flex: 1, width: '100%' },
  expand: { position: 'absolute', bottom: theme.spacing.sm, right: theme.spacing.sm, minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.cardInset, backgroundColor: theme.colors.mediaShade, borderRadius: theme.radii.pill },
  expandLabel: { color: theme.colors.white, fontSize: theme.type.caption, includeFontPadding: false },
  caption: { flex: 1, minWidth: 0, textAlign: 'center' },
  rail: { height: theme.layout.chatAttachmentSize + theme.spacing.sm, overflow: 'hidden' },
  thumbnails: { gap: theme.spacing.sm, alignItems: 'center' },
  thumbnail: { width: theme.layout.expertPortraitWidth, height: theme.layout.chatAttachmentSize + theme.spacing.sm, padding: theme.spacing.xs, borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.transparent },
  selected: { borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.expertBadge },
  thumbnailImage: { flex: 1, width: '100%' },
});
