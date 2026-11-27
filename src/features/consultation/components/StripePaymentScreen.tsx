import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { consultationMinutes, consultationModeLabel, formatConsultationPrice, type ConsultationMode } from '@/features/consultation/constants/consultation';
import { useStripePaymentPreview } from '@/features/consultation/hooks/useStripePaymentPreview';
import type { ConsultationCategory } from '@/features/consultation/services/expertConsultationService';
import { Button, InfoState, SegmentedTabs } from '@/shared/ui/Controls';
import { ExpertPageHeader } from '@/features/consultation/components/ExpertConsultationUI';
import { StripePaymentReview } from '@/features/consultation/components/StripePaymentReview';

interface StripePaymentScreenProps { }
export function StripePaymentScreen(_props: StripePaymentScreenProps) {
  const payment = useStripePaymentPreview();
  const renderCategory = useCallback(({ item }: { item: ConsultationCategory }) => {
    const selected = payment.selectedCategory?.code === item.code;
    const rate = payment.mode === 'chat' ? item.chat_rate_krw : item.video_rate_krw;
    return <Pressable accessibilityRole="radio" accessibilityLabel={`${item.name}, ${consultationModeLabel(payment.mode)}, 분당 ${formatConsultationPrice(rate)}`} accessibilityState={{ selected }} onPress={() => payment.changeCategory(item.code)} style={({ pressed }) => [styles.category, selected ? styles.categorySelected : null, pressed ? sharedStyles.pressed : null]}>
      <View style={styles.categoryText}><Text style={sharedStyles.sectionTitle}>{item.name}</Text><Text style={sharedStyles.subtle}>{consultationModeLabel(payment.mode)} · 기본 요금</Text></View>
      <View style={styles.categoryPrice}><Text style={styles.rate}>{formatConsultationPrice(rate)}<Text style={sharedStyles.subtle}> / 분</Text></Text><Feather name={selected ? 'check-circle' : 'circle'} size={20} color={selected ? theme.colors.scoreAccent : theme.colors.subtle}/></View>
    </Pressable>;
  }, [payment.selectedCategory?.code, payment.mode, payment.changeCategory]);
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}>
    <FlatList<ConsultationCategory> style={sharedStyles.scroll} data={payment.loading || payment.error ? [] : payment.categories} keyExtractor={item => item.code} renderItem={renderCategory} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}
      ListHeaderComponent={<View style={styles.header}>
        <ExpertPageHeader title="Stripe 결제" onBack={payment.back}/>
        <LinearGradient colors={[theme.colors.expertPanelStart, theme.colors.expertPanelEnd]} style={styles.hero}>
          <View style={sharedStyles.between}><Text style={styles.brand}>Stripe</Text><View style={styles.badge}><Text style={styles.badgeText}>API 미연결</Text></View></View>
          <Text style={styles.eyebrow}>OBLIGE · PRIVATE CONSULTATION</Text>
          <Text style={sharedStyles.title}>나를 위한 상담 시간</Text>
          <Text style={sharedStyles.body}>분야와 시간을 선택하고 결제 화면을 미리 확인하세요.</Text>
          <View style={styles.total}><Text style={sharedStyles.subtle}>선택한 상담권 예상 금액</Text><Text style={styles.amount}>{payment.estimate ? formatConsultationPrice(payment.estimate.amount) : payment.loading ? '요금 확인 중' : '요금 표시 불가'}</Text><Text style={sharedStyles.subtle}>{payment.estimate ? `${payment.estimate.categoryName} · ${consultationModeLabel(payment.mode)} · ${payment.minutes}분` : '등록된 기본 요금으로 계산합니다.'}</Text></View>
        </LinearGradient>
        <View style={styles.notice}><Feather name="info" size={18} color={theme.colors.scoreAccent}/><Text style={[sharedStyles.subtle, sharedStyles.flexText]}>화면 미리보기 · 실제 결제, 카드 등록 또는 상담권 구매는 진행되지 않습니다.</Text></View>
        <Text style={styles.section}>01 · 상담 방식</Text>
        <SegmentedTabs<ConsultationMode> value={payment.mode} onChange={payment.changeMode} options={[{ value: 'chat', label: '채팅 상담' }, { value: 'video', label: '화상상담' }]}/>
        <Text style={styles.section}>02 · 상담 시간</Text>
        <SegmentedTabs value={String(payment.minutes)} onChange={payment.changeMinutes} options={consultationMinutes}/>
        <Text style={styles.section}>03 · 전문 분야</Text>
        {payment.loading ? <InfoState loading title="기본 요금을 불러오는 중"/> : payment.error ? <InfoState error title="요금을 확인해 주세요" description={payment.error} onRetry={payment.retry}/> : null}
      </View>}
      ListEmptyComponent={!payment.loading && !payment.error ? <InfoState title="등록된 상담 분야가 없습니다" description="관리자가 활성화한 분야와 요금이 표시됩니다." onRetry={payment.retry}/> : null}
      ListFooterComponent={<View style={styles.footer}>
        <View style={styles.paymentCard}>
          <View style={sharedStyles.row}><Feather name="credit-card" size={22} color={theme.colors.scoreAccent}/><View style={sharedStyles.flexText}><Text style={sharedStyles.sectionTitle}>신용·체크카드</Text><Text style={sharedStyles.subtle}>Stripe Checkout · 연결 예정</Text></View><Feather name="lock" size={20} color={theme.colors.scoreAccent}/></View>
          <Text style={sharedStyles.body}>카드 정보 입력은 연동 후 Stripe에서</Text>
          <Text style={sharedStyles.subtle}>현재는 카드 정보를 받지 않습니다. 저장된 카드나 결제 내역도 생성되지 않습니다.</Text>
        </View>
        <View style={sharedStyles.card}><Text style={sharedStyles.sectionTitle}>결제 전 확인</Text><Text style={sharedStyles.body}>분야별 기본 요금 × 선택한 시간으로 예상 금액을 계산합니다.</Text><Text style={sharedStyles.subtle}>실제 전문가의 별도 요금과 상담 일정은 아직 반영되지 않습니다. 상담 연장은 별도 확인이 필요하며 자동 결제되지 않습니다.</Text></View>
        {!payment.estimate && !payment.loading && !payment.error && payment.selectedCategory ? <InfoState error title="이 분야의 요금을 확인해 주세요" description="유효한 기본 요금이 등록되어야 예상 금액을 표시할 수 있습니다." onRetry={payment.retry}/> : null}
        <Button label="결제 내용 확인" icon="arrow-right" disabled={!payment.estimate} onPress={payment.openReview}/>
        <Text style={styles.disclaimer}>미리보기 확인만 진행되며 금액이 청구되지 않습니다.</Text>
      </View>}/>
    {payment.reviewVisible && payment.estimate ? <StripePaymentReview estimate={payment.estimate} onClose={payment.closeReview}/> : null}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  content: { padding: theme.spacing.pageInset, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl }, header: { gap: theme.spacing.md, marginBottom: theme.spacing.md },
  hero: { padding: theme.spacing.lg, gap: theme.spacing.cardInset, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.gold }, brand: { color: theme.colors.scoreAccent, fontSize: theme.type.score, lineHeight: 48, fontWeight: '700', includeFontPadding: false },
  badge: { paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.sm, backgroundColor: theme.colors.expertBadge, borderRadius: theme.radii.pill }, badgeText: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, fontWeight: '600', includeFontPadding: false },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 1, lineHeight: 20, includeFontPadding: false }, total: { gap: theme.spacing.sm, borderTopWidth: 1, borderColor: theme.colors.scoreBorder, paddingTop: theme.spacing.md },
  amount: { color: theme.colors.scoreAccent, fontSize: theme.type.title, lineHeight: 36, fontWeight: '700', includeFontPadding: false }, notice: { flexDirection: 'row', gap: theme.spacing.sm, padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.expertSurface },
  section: { color: theme.colors.scoreAccent, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', includeFontPadding: false, marginTop: theme.spacing.sm },
  category: { minHeight: theme.layout.controlHeight, padding: theme.spacing.md, gap: theme.spacing.sm, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.scoreSurface, marginBottom: theme.spacing.sm }, categorySelected: { borderColor: theme.colors.gold, backgroundColor: theme.colors.panelStart },
  categoryText: { gap: theme.spacing.xs }, categoryPrice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }, rate: { color: theme.colors.scoreAccent, fontSize: theme.type.section, lineHeight: 28, fontWeight: '600', flexShrink: 1, includeFontPadding: false },
  footer: { gap: theme.spacing.md, marginTop: theme.spacing.md }, paymentCard: { padding: theme.spacing.lg, gap: theme.spacing.md, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.expertSurface }, disclaimer: { textAlign: 'center', color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 24, includeFontPadding: false },
});
