import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { IconButton } from '@/shared/ui/Controls';
import { formatConsultationPrice } from '@/features/consultation/constants/consultation';
import { useExpertProfile, useExpertPortrait } from '@/features/consultation/hooks/useExpertProfile';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import type { ConsultationCategory, ConsultationExpert } from '@/features/consultation/services/expertConsultationService';

interface ExpertPageHeaderProps { title: string; onBack: () => void; }
export const ExpertPageHeader = memo(function ExpertPageHeader({ title, onBack }: ExpertPageHeaderProps) {
  return <View style={styles.pageHeader}><IconButton icon="arrow-left" label="이전 화면" onPress={onBack}/><Text accessibilityRole="header" style={[sharedStyles.sectionTitle, sharedStyles.flexText]}>{title}</Text></View>;
});
interface ExpertHeroProps { title: string; description: string; }
export const ExpertHero = memo(function ExpertHero({ title, description }: ExpertHeroProps) {
  return <View style={styles.hero}>{/* <Image source={require('@/assets/resort-stillness.webp')} contentFit="cover" transition={200} style={StyleSheet.absoluteFillObject}/> */}<LinearGradient colors={[theme.colors.mediaShade, theme.colors.heroMid]} style={styles.heroInner}><Text style={styles.eyebrow}>OBLIGE · PRIVATE CONSULTATION</Text><Text style={sharedStyles.title}>{title}</Text><Text style={sharedStyles.subtle}>{description}</Text></LinearGradient></View>;
});
interface ExpertStageNoticeProps { compact?: boolean; }
export const ExpertStageNotice = memo(function ExpertStageNotice(_props: ExpertStageNoticeProps) {
  return <View style={styles.notice}><Feather name="info" size={16} color={theme.colors.scoreAccent}/><Text style={[sharedStyles.subtle, sharedStyles.flexText]}>화면 미리보기 · 실제 결제와 상담은 제공하지 않습니다.</Text></View>;
});
interface ExpertTestNoticeProps { detail?: boolean; }
export const ExpertTestNotice = memo(function ExpertTestNotice({ detail = false }: ExpertTestNoticeProps) {
  return <View style={styles.notice}><Feather name="info" size={18} color={theme.colors.scoreAccent}/><View style={sharedStyles.flexText}><Text style={styles.testTitle}>샘플 프로필 · 실제 전문가 아님</Text>{detail ? <Text style={styles.noticeText}>사진은 프로필과 무관한 샘플입니다. 소개·경력·자격·평점은 예시이며, 실제 상담과 결제는 제공하지 않습니다.</Text> : null}</View></View>;
});
interface ExpertPortraitProps { expert: ConsultationExpert; large?: boolean; variant?: 'card' | 'profile'; compact?: boolean; }
export const ExpertPortrait = memo(function ExpertPortrait({ expert, large = false, variant = 'card', compact = false }: ExpertPortraitProps) {
  const portrait = useExpertPortrait(expert);
  return <View style={[styles.portrait, variant === 'profile' ? styles.profilePortrait : null, compact ? styles.compactPortrait : null, large ? styles.portraitLarge : null]}>
    {portrait.photoUrl ? <Image source={{ uri: portrait.photoUrl }} style={StyleSheet.absoluteFillObject} contentFit="cover" contentPosition="top" transition={200} onError={portrait.onPhotoError} accessibilityLabel={portrait.photoUnavailable ? '프로필 사진을 불러올 수 없습니다.' : expert.is_test ? '샘플 이미지. 사진 속 인물은 등록 전문가가 아닙니다.' : `${expert.display_name} 프로필 사진`}/> : null}
    {/* require('@/assets/expert-test-avatar.webp') */}
    {expert.is_test || portrait.photoUnavailable ? <View style={styles.photoBadge}><Text style={styles.photoBadgeText}>{portrait.photoUnavailable ? '사진 미표시' : 'SAMPLE'}</Text></View> : null}
  </View>;
});
interface ExpertCredentialBadgeProps { expert: ConsultationExpert; }
export const ExpertCredentialBadge = memo(function ExpertCredentialBadge({ expert }: ExpertCredentialBadgeProps) {
  const profile = useExpertProfile(expert);
  return <View style={[styles.credential, profile.verified ? styles.credentialVerified : null]}><Feather name={profile.verified ? 'check-circle' : expert.is_test ? 'info' : 'shield'} size={12} color={profile.verified ? theme.colors.success : theme.colors.scoreAccent}/><Text style={[styles.credentialText, profile.verified ? styles.verifiedText : null]}>{profile.credentialLabel}</Text></View>;
});
interface ExpertStatusProps { expert: ConsultationExpert; }
export const ExpertStatus = memo(function ExpertStatus({ expert }: ExpertStatusProps) {
  const profile = useExpertProfile(expert);
  return <View style={[styles.status, profile.available ? styles.statusAvailable : null]}><View style={[styles.statusDot, profile.available ? styles.available : null]}/><Text style={[styles.statusText, profile.available ? styles.verifiedText : null]}>{profile.statusLabel}</Text></View>;
});
interface ExpertRatingProps { expert: ConsultationExpert; compact?: boolean; }
export const ExpertRating = memo(function ExpertRating({ expert, compact = false }: ExpertRatingProps) {
  const profile = useExpertProfile(expert);
  return <View style={styles.rating}><Feather name="star" size={14} color={theme.colors.scoreAccent}/><Text style={styles.ratingText}>{profile.ratingLabel}</Text>{!compact ? <Text style={styles.caption}>{profile.reviewLabel}</Text> : null}</View>;
});
interface ExpertPricePanelProps { chatRate: number | null; videoRate: number | null; isTest: boolean; }
export const ExpertPricePanel = memo(function ExpertPricePanel({ chatRate, videoRate, isTest }: ExpertPricePanelProps) {
  return <View style={styles.prices}><View style={styles.priceCell}><View style={styles.priceLabel}><Feather name="message-circle" size={16} color={theme.colors.scoreAccent}/><Text style={styles.caption}>채팅 상담</Text></View><Text style={styles.price}>{chatRate === null ? '확인 필요' : formatConsultationPrice(chatRate)}{chatRate !== null ? <Text style={styles.priceUnit}> / 분</Text> : null}</Text></View><View style={styles.priceCell}><View style={styles.priceLabel}><Feather name="video" size={16} color={theme.colors.scoreAccent}/><Text style={styles.caption}>화상 상담</Text></View><Text style={styles.price}>{videoRate === null ? '확인 필요' : formatConsultationPrice(videoRate)}{videoRate !== null ? <Text style={styles.priceUnit}> / 분</Text> : null}</Text></View>{isTest ? <Text style={[styles.caption, styles.fullWidth]}>예시 요금 · 실제 과금 없음</Text> : null}</View>;
});
interface ExpertCardProps { expert: ConsultationExpert; category?: ConsultationCategory; onPress: () => void; }
export const ExpertCard = memo(function ExpertCard({ expert, category, onPress }: ExpertCardProps) {
  const profile = useExpertProfile(expert, category);
  const viewport = useAppViewport();
  const compact = viewport.width < 360 || viewport.fontScale > 1.2;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${expert.display_name}, ${profile.categoryName}, ${profile.credentialLabel}, 프로필 상세 보기`} onPress={onPress} style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}>
    <LinearGradient colors={[theme.colors.expertPanelStart, theme.colors.expertPanelEnd]} style={styles.cardInner}>
      <View style={styles.cardIdentity}>
        <ExpertPortrait expert={expert} compact={compact}/>
        <View style={styles.cardCopy}>
          <Text style={styles.cardCategory}>{profile.categoryName}</Text>
          <Text style={styles.name}>{expert.display_name}</Text>
          <ExpertCredentialBadge expert={expert}/>
          <Text style={styles.caption} numberOfLines={1}>{profile.experienceLabel}</Text>
          <Text style={styles.qualification} numberOfLines={1}>{profile.qualificationSummary}</Text>
          <Text style={styles.specialty} numberOfLines={2}>{expert.specialty || profile.categoryName}</Text>
          <View style={styles.cardPrice}><Text style={styles.priceMode}>화상</Text><Text style={styles.cardPriceText}>{profile.videoPrice}{profile.videoRate !== null ? <Text style={styles.priceUnit}> / 분</Text> : null}</Text></View>
        </View>
      </View>
      <View style={styles.cardFooter}><ExpertStatus expert={expert}/><ExpertRating expert={expert} compact/><Feather name="chevron-right" size={18} color={theme.colors.scoreAccent}/></View>
      <View style={styles.bookingHint}><Feather name="calendar" size={16} color={theme.colors.scoreAccent}/><Text style={styles.caption}>예약 날짜·시간 선택 · Stripe 결제 UI</Text></View>
      {expert.is_test ? <Text style={styles.sampleCaption}>예시 경력·자격·평점 · 실제 상담 불가</Text> : null}
    </LinearGradient>
  </Pressable>;
});
const styles = StyleSheet.create({
  pageHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginLeft: -theme.spacing.sm },
  hero: { borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.lg, overflow: 'hidden' },
  heroInner: { padding: theme.spacing.lg, gap: theme.spacing.sm, minHeight: theme.layout.soundHeroHeight },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false, letterSpacing: 1 },
  notice: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, padding: theme.spacing.cardInset, borderRadius: theme.radii.sm, backgroundColor: theme.colors.expertSurface, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  testTitle: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '600', includeFontPadding: false },
  noticeText: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 23, includeFontPadding: false, marginTop: theme.spacing.xs },
  portrait: { width: theme.layout.expertCardPortraitWidth, height: theme.layout.expertCardPortraitHeight, borderRadius: theme.radii.sm, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.photoBorder, flexShrink: 0, backgroundColor: theme.colors.photoFallback },
  profilePortrait: { width: theme.layout.expertProfilePortraitWidth, height: theme.layout.expertProfilePortraitHeight },
  compactPortrait: { width: theme.layout.expertPortraitWidth, height: theme.layout.expertPortraitHeight + theme.spacing.lg },
  portraitLarge: { width: theme.layout.expertDetailPortrait, height: theme.layout.expertDetailPortrait, borderRadius: theme.radii.lg },
  photoBadge: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', backgroundColor: theme.colors.overlay, paddingVertical: theme.spacing.xs },
  photoBadgeText: { color: theme.colors.mediaMuted, fontSize: theme.type.small, letterSpacing: 1, fontWeight: '600', includeFontPadding: false },
  credential: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: theme.spacing.xs, backgroundColor: theme.colors.expertBadge, paddingVertical: theme.spacing.xs, paddingHorizontal: theme.spacing.sm, borderRadius: theme.radii.pill },
  credentialVerified: { backgroundColor: theme.colors.expertVerifiedSurface },
  credentialText: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 18, fontWeight: '600', flexShrink: 1, includeFontPadding: false },
  verifiedText: { color: theme.colors.success },
  rating: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: theme.spacing.xs },
  ratingText: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, fontWeight: '500', includeFontPadding: false, lineHeight: 22 },
  caption: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false, flexShrink: 1 },
  prices: { flexDirection: 'row', flexWrap: 'wrap', padding: theme.spacing.md, gap: theme.spacing.md, borderWidth: 1, borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.expertSurface, borderRadius: theme.radii.md },
  priceCell: { flexGrow: 1, flexShrink: 1, flexBasis: theme.layout.expertProfilePortraitWidth, minWidth: 0, gap: theme.spacing.sm },
  priceLabel: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  price: { fontSize: theme.type.mediaTitle, lineHeight: 30, fontWeight: '600', color: theme.colors.scoreAccent, includeFontPadding: false },
  priceUnit: { fontSize: theme.type.caption, fontWeight: '400', color: theme.colors.subtle },
  fullWidth: { width: '100%' },
  card: { borderWidth: 1, borderColor: theme.colors.expertBorder, borderRadius: theme.radii.md, backgroundColor: theme.colors.expertSurface, marginBottom: theme.spacing.md, overflow: 'hidden', shadowColor: theme.colors.expertShadow, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.16, shadowRadius: 8, elevation: 2 },
  cardInner: { padding: theme.spacing.cardInset, gap: theme.spacing.cardInset },
  cardIdentity: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.cardInset, minWidth: 0 },
  cardCopy: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  cardCategory: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 18, fontWeight: '500', includeFontPadding: false },
  name: { color: theme.colors.text, fontSize: theme.type.section, fontWeight: '600', lineHeight: 25, includeFontPadding: false },
  qualification: { color: theme.colors.mediaMuted, fontSize: theme.type.small, lineHeight: 18, includeFontPadding: false },
  specialty: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  cardPrice: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: theme.spacing.xs, paddingTop: theme.spacing.xs },
  priceMode: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, fontWeight: '500', includeFontPadding: false },
  cardPriceText: { color: theme.colors.scoreAccent, fontSize: theme.type.section, fontWeight: '700', lineHeight: 26, includeFontPadding: false },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, paddingTop: theme.spacing.cardInset, borderTopWidth: 1, borderColor: theme.colors.footerBorder },
  status: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs, backgroundColor: theme.colors.expertBadge, borderRadius: theme.radii.pill },
  statusAvailable: { backgroundColor: theme.colors.expertVerifiedSurface },
  statusText: { fontSize: theme.type.small, lineHeight: 18, color: theme.colors.scoreAccent, includeFontPadding: false },
  statusDot: { width: theme.spacing.xs, height: theme.spacing.xs, borderRadius: theme.radii.pill, backgroundColor: theme.colors.muted },
  available: { backgroundColor: theme.colors.success },
  bookingHint: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingTop: theme.spacing.xs },
  sampleCaption: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 18, includeFontPadding: false },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
});
