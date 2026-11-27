import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { consultationPaymentMethods } from '@/features/consultation/constants/consultation';
import type { ConsultationPreferences } from '@/features/consultation/services/expertConsultationService';
interface AccountConsultationCardProps { preferences: ConsultationPreferences | null; connected: boolean; onPress: () => void; }
export const AccountConsultationCard = memo(function AccountConsultationCard({ preferences, connected, onPress }: AccountConsultationCardProps) {
  const method = consultationPaymentMethods.find(item => item.value === preferences?.payment_method)?.label;
  return <Pressable accessibilityRole="button" accessibilityLabel="상담 결제 설정 열기" onPress={onPress} style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}><View style={sharedStyles.between}><View style={[sharedStyles.row, sharedStyles.flexText]}><Feather name="credit-card" size={22} color={theme.colors.scoreAccent}/><Text style={sharedStyles.sectionTitle}>상담 결제 설정</Text></View><Feather name="chevron-right" size={20} color={theme.colors.scoreAccent}/></View><Text style={sharedStyles.body}>선불 충전 · 시간 상담권 · 분당 과금</Text>{connected && preferences ? <Text style={styles.preference}>저장된 선호 · {method} · {preferences.preferred_minutes}분</Text> : connected ? <Text style={sharedStyles.subtle}>결제 방식과 기본 시간을 설정하세요</Text> : null}</Pressable>;
});
const styles = StyleSheet.create({ card: { backgroundColor: theme.colors.scoreSurface, borderWidth: 1, borderColor: theme.colors.gold, borderRadius: theme.radii.md, padding: theme.spacing.md, gap: theme.spacing.sm }, preference: { color: theme.colors.scoreAccent, fontSize: theme.type.body, lineHeight: 26 }, pressed: { opacity: 0.7, transform: [{ scale: 0.985 }] } });
