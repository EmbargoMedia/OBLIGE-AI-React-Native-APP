import React, { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
import { useHome } from '@/features/home/hooks/useHome';
import { useAppNavigation } from '@/core/shell/hooks/useAppNavigation';
import type { HomePhoto, ServiceCategory } from '@/features/home/services/homeService';
import { PhotoCard } from '@/features/home/components/PhotoCard';
import { HealthCard } from '@/features/home/components/HealthCard';
import { HealthHappinessScore } from '@/features/wellness/components/HealthHappinessScore';
import { AdBannerCarousel } from '@/features/home/components/AdBannerCarousel';
import { HomeVideos } from '@/features/home/components/HomeVideos';
import { VideoPreviewModal } from '@/features/home/components/VideoPreviewModal';
import { MedicalWellnessDisclaimer } from '@/shared/ui/MedicalWellnessDisclaimer';
interface ServiceTileProps { label: string; value: ServiceCategory; photo: HomePhoto; selected: boolean; onSelect: (category: ServiceCategory) => void; }
function ServiceTile({ label, value, photo, selected, onSelect }: ServiceTileProps) {
  return <PhotoCard label={label} photo={photo} selected={selected} onPress={() => onSelect(value)} compact />;
}
export function HomeScreen() {
  const { greetingName, category, setCategory, health, selectHealth, notice, preview, openBanner, photos, media, healthScore, healthSummary, openScore, selectedVideo, openVideo, closeVideo } = useHome();
  const navigation = useAppNavigation();
  const scrollRef = useRef<ScrollView>(null);
  return <View style={styles.safe}>
        <ScrollView ref={scrollRef} style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <Text accessibilityRole="header" style={styles.greeting}>안녕, {greetingName}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="나의행복건강점수 페이지 열기, 검사·걸음·수면 대시보드" onPress={openScore} style={({ pressed }) => [styles.scoreAction, pressed ? styles.pressed : null]}><HealthHappinessScore score={healthScore} summary={healthSummary}/></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="LUNE AI 건강 상담 시작하기, 청력 · 이명 · 인지기능 · 건강관리" onPress={navigation.consultation} style={({ pressed }) => [styles.agent, pressed ? styles.pressed : null]}>
              <LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} locations={[0, 0.72, 1]} style={styles.agentSurface}>
                <View style={styles.agentCopy}>
                  <Text style={styles.agentText}>LUNE AI 건강 상담 시작하기</Text>
                  <Text style={styles.agentCaption}>청력 · 이명 · 인지기능 · 건강관리</Text>
                </View>
                <Feather name="chevron-right" color={theme.colors.white} size={21}/>
              </LinearGradient>
            </Pressable>
          </View>
          <AdBannerCarousel banners={media.banners} onPreview={openBanner}/>
          <View style={styles.healthSection}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>나를 위한 청력인지건강</Text>
            <View style={styles.healthRow}>
              <HealthCard label="청력테스트" photo={photos.healthPhotos.hearing} selected={health === 'hearing'} onPress={() => selectHealth('hearing', '청력테스트')}/>
              <HealthCard label="인지체크" photo={photos.healthPhotos.cognition} selected={health === 'cognition'} onPress={() => selectHealth('cognition', '인지체크')}/>
            </View>
            <MedicalWellnessDisclaimer compact/>
          </View>
          <HomeVideos videos={media.videos} onPlay={openVideo}/>
          <View style={styles.serviceSection}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>더 많은 서비스 경험</Text>
            <View style={styles.chipRow}>
              <ServiceTile label="청력병원" value="hospital" photo={photos.servicePhotos.hospital} selected={category === 'hospital'} onSelect={setCategory}/>
              <ServiceTile label="청력센터" value="center" photo={photos.servicePhotos.center} selected={category === 'center'} onSelect={setCategory}/>
              <ServiceTile label="복지지원" value="support" photo={photos.servicePhotos.support} selected={category === 'support'} onSelect={setCategory}/>
            </View>
          </View>
        </ScrollView>
      {notice ? <View pointerEvents="none" style={styles.notice}><Text accessibilityLiveRegion="polite" style={styles.noticeText}>{notice}</Text></View> : null}
      {selectedVideo ? <VideoPreviewModal key={selectedVideo.id} video={selectedVideo} onClose={closeVideo}/> : null}
  </View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, minHeight: 0, minWidth: 0 }, scroll: { flex: 1, minHeight: 0 }, content: { paddingHorizontal: theme.spacing.pageInset, paddingBottom: theme.spacing.pageInset },
  hero: { alignItems: 'center' },
  scoreAction: { width: '100%', minHeight: theme.layout.controlHeight },
  greeting: { width: '100%', marginTop: theme.spacing.cardInset, color: theme.colors.white, fontSize: theme.type.title, lineHeight: 32, fontWeight: '600', includeFontPadding: false },
  agent: { width: '100%', minHeight: theme.layout.agentHeight, borderRadius: theme.radii.pill, overflow: 'hidden', backgroundColor: theme.colors.heroStart, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  agentSurface: { width: '100%', minHeight: theme.layout.agentHeight, paddingHorizontal: theme.spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  agentCopy: { flex: 1, minWidth: 0, alignItems: 'center', gap: theme.spacing.xs, paddingVertical: theme.spacing.cardInset },
  agentText: { color: theme.colors.white, textAlign: 'center', fontSize: theme.type.section, fontWeight: '600', lineHeight: 26, includeFontPadding: false },
  agentCaption: { color: theme.colors.mediaMuted, textAlign: 'center', fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  healthSection: { marginTop: theme.spacing.sm, gap: theme.spacing.sm },
  sectionTitle: { color: theme.colors.text, fontSize: theme.type.section, fontWeight: '400', lineHeight: 26, letterSpacing: -0.5, includeFontPadding: false },
  healthRow: { flexDirection: 'row', gap: theme.spacing.sm },
  serviceSection: { marginTop: theme.spacing.lg, gap: theme.spacing.md },
  chipRow: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.xs },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  notice: { flexShrink: 0, marginHorizontal: theme.spacing.pageInset, marginBottom: theme.spacing.sm, padding: theme.spacing.cardInset, backgroundColor: theme.colors.surfaceRaised, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radii.sm },
  noticeText: { color: theme.colors.text, fontSize: theme.type.caption, lineHeight: 21, textAlign: 'center' },
});
