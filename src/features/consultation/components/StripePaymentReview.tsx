import React, { memo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { consultationModeLabel, formatConsultationPrice } from '@/features/consultation/constants/consultation';
import type { StripePaymentEstimate } from '@/features/consultation/services/stripePaymentPreviewService';
import { Button, IconButton } from '@/shared/ui/Controls';

interface StripePaymentReviewProps { estimate: StripePaymentEstimate; onClose: () => void; }
export const StripePaymentReview = memo(function StripePaymentReview({ estimate, onClose }: StripePaymentReviewProps) {
  return <ScreenModal visible animationType="slide" onRequestClose={onClose} statusBarTranslucent>
    <LinearGradient colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]} style={styles.screen}>
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safe}>
        <View style={styles.panel}>
          <View style={styles.header}><Text style={sharedStyles.sectionTitle}>결제 내용 확인</Text><IconButton icon="x" label="결제 미리보기 닫기" onPress={onClose}/></View>
          <ScrollView style={sharedStyles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <Text style={styles.brand}>Stripe</Text>
            <View style={styles.notice}><Feather name="info" size={20} color={theme.colors.scoreAccent}/><Text style={[sharedStyles.body, sharedStyles.flexText]}>결제 화면 미리보기입니다. Stripe API가 연결되지 않아 실제 결제는 진행되지 않습니다.</Text></View>
            <View style={styles.summary}>
              <Text style={styles.eyebrow}>OBLIGE · CONSULTATION</Text>
              <Text style={sharedStyles.title}>{estimate.categoryName}</Text>
              <Text style={sharedStyles.body}>{consultationModeLabel(estimate.mode)} · {estimate.minutes}분 시간 상담권</Text>
              <View style={sharedStyles.divider}/>
              <View style={sharedStyles.between}><Text style={sharedStyles.body}>분당 기본 요금</Text><Text style={sharedStyles.body}>{formatConsultationPrice(estimate.rate)}</Text></View>
              <Text style={sharedStyles.subtle}>요금 × {estimate.minutes}분 · {estimate.currency}</Text>
              <Text style={styles.amount}>{formatConsultationPrice(estimate.amount)}</Text>
              <Text style={sharedStyles.subtle}>예상 금액이며 확정 결제 금액이 아닙니다.</Text>
            </View>
            <View style={sharedStyles.card}>
              <View style={sharedStyles.row}><Feather name="credit-card" size={22} color={theme.colors.scoreAccent}/><Text style={sharedStyles.sectionTitle}>신용·체크카드</Text></View>
              <Text style={sharedStyles.body}>Stripe Checkout 연결 예정</Text>
              <Text style={sharedStyles.subtle}>연동 후 Stripe의 결제 화면에서 카드 정보를 입력합니다. 현재 화면에서는 카드번호·유효기간·CVC를 수집하거나 저장하지 않습니다.</Text>
            </View>
            <View style={styles.notice}><Feather name="shield" size={20} color={theme.colors.scoreAccent}/><Text style={[sharedStyles.subtle, sharedStyles.flexText]}>아직 전문가나 일정이 확정되지 않았습니다. 결제 연동 시 서버에서 요금을 확인하며, 결제 확인 전에는 상담권·잔액·상담 권한을 생성하지 않습니다.</Text></View>
            <Button disabled icon="lock" label="Stripe 결제 · API 연결 후 이용" onPress={onClose}/>
            <Button secondary label="선택 내용 수정하기" onPress={onClose}/>
          </ScrollView>
        </View>
      </SafeAreaView>
    </LinearGradient>
  </ScreenModal>;
});
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0 }, safe: { flex: 1, alignItems: 'center' }, panel: { flex: 1, minHeight: 0, width: '100%', maxWidth: theme.layout.homeMaxWidth },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.spacing.pageInset }, content: { padding: theme.spacing.pageInset, paddingBottom: theme.spacing.xl, gap: theme.spacing.lg },
  brand: { color: theme.colors.scoreAccent, fontSize: theme.type.score, lineHeight: 48, fontWeight: '700', includeFontPadding: false },
  notice: { flexDirection: 'row', gap: theme.spacing.cardInset, padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.expertSurface },
  summary: { padding: theme.spacing.lg, gap: theme.spacing.cardInset, borderWidth: 1, borderColor: theme.colors.gold, borderRadius: theme.radii.lg, backgroundColor: theme.colors.scoreSurface },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 1, lineHeight: 20, includeFontPadding: false }, amount: { color: theme.colors.scoreAccent, fontSize: theme.type.score, lineHeight: 52, fontWeight: '600', includeFontPadding: false },
});
