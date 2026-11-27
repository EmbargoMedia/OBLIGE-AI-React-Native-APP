import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { formatBillingMoney, formatBillingDate, paymentStatusLabels } from '@/features/consultation/constants/billing';
import { useBillingNavigation } from '@/features/consultation/hooks/useBillingNavigation';
import { canDownloadReceipt, type ConsultationPayment } from '@/features/consultation/services/consultationBillingService';
import { MemberOnly } from '@/core/auth/components/MemberOnly';
import { ExpertPageHeader } from '@/features/consultation/components/ExpertConsultationUI';
import { BillingHero, BillingBadge } from '@/features/consultation/components/BillingUI';
import { Button, InfoState } from '@/shared/ui/Controls';
interface ConsultationPaymentsScreenProps { }
export function ConsultationPaymentsScreen(_props: ConsultationPaymentsScreenProps) { return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}><MemberOnly feature="결제 내역 · 영수증"><PaymentsContent/></MemberOnly></SafeAreaView>; }
interface PaymentsContentProps { }
function PaymentsContent(_props: PaymentsContentProps) {
  const billing = useBillingNavigation(true);
  const renderItem = useCallback(({ item }: { item: ConsultationPayment }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.description}, ${paymentStatusLabels[item.status]}, 결제 상세 보기`} onPress={() => billing.openReceipt(item.id)} style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}><View style={sharedStyles.between}><Text style={[sharedStyles.sectionTitle, sharedStyles.flexText]}>{item.description}</Text><Feather name="chevron-right" size={20} color={theme.colors.scoreAccent}/></View><View style={styles.badges}><BillingBadge label={paymentStatusLabels[item.status]}/>{item.is_test ? <BillingBadge label="테스트 결제" test/> : null}</View><Text style={styles.amount}>{formatBillingMoney(item.amount_krw)}</Text>{item.refunded_amount_krw > 0 ? <Text style={sharedStyles.subtle}>환불 {formatBillingMoney(item.refunded_amount_krw)}</Text> : null}<View style={sharedStyles.between}><Text style={sharedStyles.subtle}>{formatBillingDate(item.paid_at ?? item.created_at)} · Stripe</Text><View style={sharedStyles.row}><Feather name="file-text" size={16} color={theme.colors.scoreAccent}/><Text style={styles.pdf}>{canDownloadReceipt(item) ? 'PDF 영수증' : '결제 상세'}</Text></View></View></Pressable>, [billing.openReceipt]);
  return <FlatList<ConsultationPayment> style={sharedStyles.scroll} data={billing.payments} keyExtractor={item => item.id} renderItem={renderItem} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false} refreshing={billing.refreshing && !billing.loading} onRefresh={() => void billing.refresh()}
    ListHeaderComponent={<View style={styles.header}><ExpertPageHeader title="결제 내역 · 영수증" onBack={billing.back}/><BillingHero eyebrow="OBLIGE · PAYMENT HISTORY" title="나의 결제 기록" description="결제 내역을 확인하고 PDF 영수증을 보관하세요."/><Text style={sharedStyles.subtle}>{billing.userId ? '결제 기록을 누르면 상세 내역과 발급된 영수증을 확인할 수 있습니다. 테스트 거래는 별도로 표시합니다.' : '방문자 · 결제 내역 UI 둘러보기. 실제 결제 기록과 영수증은 본인 계정 로그인 후에만 표시됩니다.'}</Text>{billing.error ? <InfoState error title="결제 기록을 불러오지 못했습니다" description={billing.error} onRetry={() => void billing.refresh()}/> : null}</View>}
    ListEmptyComponent={!billing.error ? <InfoState loading={billing.loading} title={billing.loading ? '결제 내역을 불러오는 중' : '아직 결제 내역이 없습니다'} description={billing.loading ? undefined : '실제 확인된 결제 기록과 서버에서 발급한 PDF 영수증이 표시됩니다.'}/> : null}
    ListFooterComponent={<View style={styles.footer}>{billing.offsets.payments !== null ? <Button secondary label="이전 결제 더 보기" busy={billing.moreBusy === 'payments'} disabled={billing.refreshing} onPress={() => void billing.loadMore('payments')}/> : null}<Button secondary label="잔액 · 상담권 보기" icon="clock" onPress={billing.openWallet}/></View>}/>;
}
const styles = StyleSheet.create({ header: { gap: theme.spacing.md, marginBottom: theme.spacing.md }, card: { backgroundColor: theme.colors.expertSurface, borderWidth: 1, borderColor: theme.colors.expertBorder, borderRadius: theme.radii.md, padding: theme.spacing.md, gap: theme.spacing.cardInset }, badges: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }, amount: { color: theme.colors.scoreAccent, fontSize: theme.type.title, lineHeight: 34, fontWeight: '600', includeFontPadding: false }, pdf: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false }, footer: { marginTop: theme.spacing.md, gap: theme.spacing.md }, pressed: { opacity: 0.7, transform: [{ scale: 0.985 }] } });
