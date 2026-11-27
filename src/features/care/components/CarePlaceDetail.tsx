import React, { memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { theme } from '@/shared/theme/theme';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import type { CarePlace } from '@/features/care/constants/careLounge';
import { useCarePlaceDetail } from '@/features/care/hooks/useCarePlaceDetail';
import { IconButton } from '@/shared/ui/Controls';
import { CarePhotoGallery } from '@/features/care/components/CarePhotoGallery';
import { CarePhotoViewer } from '@/features/care/components/CarePhotoViewer';
import { CareFavoriteButton } from '@/features/care/components/CareFavoriteButton';
import { CareFavoritesStatus } from '@/features/care/components/CareFavoritesStatus';
interface CarePlaceDetailProps { place: CarePlace; onClose: () => void; }
export const CarePlaceDetail = memo(function CarePlaceDetail({ place, onClose }: CarePlaceDetailProps) {
  const detail = useCarePlaceDetail(place, onClose);
  const view = detail.presentation;
  return <ScreenModal visible onRequestClose={detail.close} onRouteBlur={onClose} presentationStyle="fullScreen">
    {detail.gallery.viewerOpen ? <CarePhotoViewer gallery={detail.gallery} onClose={detail.gallery.closeViewer}/> : <View style={styles.overlay}><LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} style={styles.canvas}><SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safe}>
      <View style={styles.top}><View style={s.flex}><Text style={s.kicker}>가상 기관</Text><Text accessibilityRole="header" style={s.heading}>{view.name}</Text></View><CareFavoriteButton name={view.name} saved={view.saved} disabled={view.disabled} onPress={view.toggleFavorite}/><IconButton icon="x" label="시설 사진 닫기" onPress={onClose}/></View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}><CareFavoritesStatus/><CarePhotoGallery gallery={detail.gallery}/><Text style={s.subtle}>{view.saved ? '이 기기 즐겨찾기에 저장됨 · 마이에서 다시 보기' : '하트를 눌러 이 기기 즐겨찾기에 담아 보세요.'}</Text></ScrollView>
    </SafeAreaView></LinearGradient></View>}
  </ScreenModal>;
});
const styles = StyleSheet.create({
  overlay: { flex: 1, minHeight: 0, backgroundColor: theme.colors.background, overflow: 'hidden', alignItems: 'center' }, canvas: { width: '100%', maxWidth: theme.layout.hearingMaxWidth, flex: 1, minHeight: 0 }, safe: { flex: 1, minHeight: 0 },
  top: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, padding: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.scoreBorder },
  scroll: { flex: 1, minHeight: 0 }, content: { padding: theme.spacing.pageInset, gap: theme.spacing.md, paddingBottom: theme.spacing.xl },
});
