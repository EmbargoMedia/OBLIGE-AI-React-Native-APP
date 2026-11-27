import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { formatConsultationPrice, type ConsultationMode } from '@/features/consultation/constants/consultation';
import { getExpertPhotoUrl, type ConsultationExpert } from '@/features/consultation/services/expertConsultationService';
import type { IconName } from '@/shared/ui/Controls';

interface ConsultationPreviewNoticeProps { isTest?: boolean; }
export const ConsultationPreviewNotice = memo(function ConsultationPreviewNotice({ isTest = false }: ConsultationPreviewNoticeProps) {
  return <View style={styles.notice}><Feather name="info" size={16} color={theme.colors.scoreAccent}/><Text style={[sharedStyles.subtle, sharedStyles.flexText]}>{isTest ? '테스트 프로필 · 실제 전문가 아님. ' : ''}미리보기이며 전송·통화·결제는 실행되지 않습니다.</Text></View>;
});
interface ConsultationPreviewIdentityProps { expert: ConsultationExpert; mode: ConsultationMode; }
export const ConsultationPreviewIdentity = memo(function ConsultationPreviewIdentity({ expert, mode }: ConsultationPreviewIdentityProps) {
  const photoUrl = getExpertPhotoUrl(expert);
  return <View style={styles.identity}><View style={styles.photo}>{photoUrl ? <Image source={{ uri: photoUrl }} contentFit="cover" contentPosition="top" transition={200} style={StyleSheet.absoluteFillObject} accessibilityLabel={expert.is_test ? '프로필과 무관한 샘플 사진' : `${expert.display_name} 프로필`}/> : null}{/* require('@/assets/expert-test-avatar.webp') */}{expert.is_test ? <View style={styles.photoBadge}><Text style={styles.photoText}>샘플</Text></View> : null}</View><View style={sharedStyles.flexText}><Text style={styles.eyebrow}>{mode === 'chat' ? 'PRIVATE CHAT' : 'PRIVATE VIDEO'}</Text><Text style={styles.name}>{expert.display_name}</Text><Text style={sharedStyles.subtle} numberOfLines={2}>{expert.specialty}</Text></View></View>;
});
interface ConsultationPreviewEstimateProps { rate: number | null; amount: number | null; minutes: number; }
export const ConsultationPreviewEstimate = memo(function ConsultationPreviewEstimate({ rate, amount, minutes }: ConsultationPreviewEstimateProps) {
  return <View style={styles.estimate}><Text style={sharedStyles.subtle}>{minutes}분 예상 요금</Text><Text style={styles.price}>{amount === null ? '요금 확인 필요' : formatConsultationPrice(amount)}</Text><Text style={sharedStyles.subtle}>{rate === null ? '분당 요금 확인 필요' : `분당 ${formatConsultationPrice(rate)}`} · 실제 결제 없음</Text></View>;
});
interface ConsultationDevicePreferenceProps { icon: IconName; label: string; selected: boolean; onPress: () => void; }
export const ConsultationDevicePreference = memo(function ConsultationDevicePreference({ icon, label, selected, onPress }: ConsultationDevicePreferenceProps) {
  return <Pressable accessibilityRole="button" accessibilityLabel={`${label} 사용 희망 ${selected ? '켜짐' : '꺼짐'}, 실제 기기는 사용하지 않음`} accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [styles.device, selected ? styles.deviceSelected : null, pressed ? styles.pressed : null]}><Feather name={icon} size={22} color={selected ? theme.colors.scoreAccent : theme.colors.subtle}/><Text style={styles.deviceLabel}>{label}</Text><Text style={sharedStyles.subtle}>{selected ? '사용 희망' : '사용 안 함'}</Text></Pressable>;
});
const styles = StyleSheet.create({
  notice: { padding: theme.spacing.cardInset, flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm, borderRadius: theme.radii.sm, backgroundColor: theme.colors.panelStart },
  identity: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, paddingVertical: theme.spacing.sm },
  photo: { width: theme.layout.soundTrackArtworkSize, height: theme.layout.soundTrackArtworkSize, borderRadius: theme.radii.md, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.photoFallback },
  photoBadge: { position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center', backgroundColor: theme.colors.overlay },
  photoText: { color: theme.colors.white, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1, includeFontPadding: false },
  name: { color: theme.colors.text, fontSize: theme.type.body, fontWeight: '600', lineHeight: 26, includeFontPadding: false },
  estimate: { backgroundColor: theme.colors.scoreSurface, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.scoreBorder, padding: theme.spacing.lg, gap: theme.spacing.sm },
  price: { color: theme.colors.scoreAccent, fontSize: theme.type.score, lineHeight: 52, fontWeight: '600', includeFontPadding: false },
  device: { flex: 1, minHeight: theme.layout.controlHeight + theme.spacing.xxl, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.input, alignItems: 'center', justifyContent: 'center', padding: theme.spacing.cardInset, gap: theme.spacing.xs },
  deviceSelected: { borderColor: theme.colors.gold, backgroundColor: theme.colors.scoreSurface },
  deviceLabel: { color: theme.colors.text, fontSize: theme.type.body, lineHeight: 26, fontWeight: '600', includeFontPadding: false },
  pressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
});
