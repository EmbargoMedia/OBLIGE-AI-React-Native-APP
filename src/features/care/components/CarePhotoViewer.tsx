import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import type { CareGalleryValue } from '@/features/care/hooks/useCareGallery';
import { CareFacilityImage } from '@/features/care/components/CareFacilityImage';
import { IconButton } from '@/shared/ui/Controls';
interface CarePhotoViewerProps { gallery: CareGalleryValue; onClose: () => void; }
// Replaces the existing detail window; never creates a nested native modal.
export const CarePhotoViewer = memo(function CarePhotoViewer({ gallery, onClose }: CarePhotoViewerProps) {
  return <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.screen}>
    <View style={styles.top}><Text style={[s.body, s.flex]}>시설 사진</Text><Text accessibilityLiveRegion="polite" style={s.small}>{gallery.index + 1} / {gallery.images.length}</Text><IconButton icon="x" label="전체화면 사진 닫기" onPress={onClose}/></View>
    <View style={styles.stage}>{gallery.activePhoto ? <CareFacilityImage key={gallery.activePhoto.id} contentFit="contain" photo={gallery.activePhoto} style={styles.image}/> : null}</View>
    <View style={styles.bottom}><View style={styles.controls}><IconButton icon="chevron-left" label="이전 사진" onPress={gallery.previous} disabled={gallery.images.length < 2}/><Text accessibilityLiveRegion="polite" style={[s.body, styles.caption]}>{gallery.activePhoto?.label ?? '시설 참고 사진'}</Text><IconButton icon="chevron-right" label="다음 사진" onPress={gallery.next} disabled={gallery.images.length < 2}/></View><Text style={styles.notice}>참고 사진 · 실제 기관 사진 아님</Text></View>
  </SafeAreaView>;
});
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, backgroundColor: theme.colors.background },
  top: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingHorizontal: theme.spacing.md, flexShrink: 0 },
  stage: { flex: 1, minHeight: theme.layout.controlHeight, padding: theme.spacing.sm },
  image: { flex: 1, width: '100%' }, bottom: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.sm, flexShrink: 0 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }, caption: { flex: 1, minWidth: 0, textAlign: 'center' },
  notice: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: theme.spacing.lg, textAlign: 'center', includeFontPadding: false },
});
