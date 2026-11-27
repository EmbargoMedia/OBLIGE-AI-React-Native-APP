import React from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { formatBillingMoney, formatBillingDate, paymentStatusLabels } from '@/features/consultation/constants/billing';
import { useConsultationReceipt } from '@/features/consultation/hooks/useConsultationReceipt';
import { MemberOnly } from '@/core/auth/components/MemberOnly';
import { ExpertPageHeader } from '@/features/consultation/components/ExpertConsultationUI';
import { BillingHero, BillingBadge } from '@/features/consultation/components/BillingUI';
import { Button, InfoState } from '@/shared/ui/Controls';
interface ConsultationReceiptScreenProps { }
export function ConsultationReceiptScreen(_props: ConsultationReceiptScreenProps) { return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}><MemberOnly feature="결제 상세 · PDF 영수증"><ReceiptContent/></MemberOnly></SafeAreaView>; }
interface ReceiptContentProps { }
function ReceiptContent(_props: ReceiptContentProps) {
  const receipt = useConsultationReceipt();
  const payment = receipt.payment;
  return <ScrollView style={sharedStyles.scroll} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}><ExpertPageHeader title="결제 상세 · PDF 영수증" onBack={receipt.back}/>
    {receipt.loading ? <InfoState loading title="결제 상세를 확인하는 중"/> : payment ? <>
      <BillingHero eyebrow="OBLIGE · PAYMENT DETAILS" title="결제 상세" description={payment.description}><View style={styles.badges}><BillingBadge label={paymentStatusLabels[payment.status]}/>{payment.is_test ? <BillingBadge label="테스트 결제 · 실제 과금 아님" test/> : null}</View><Text style={styles.amount}>{formatBillingMoney(payment.amount_krw)}</Text></BillingHero>
      <View style={sharedStyles.card}><View style={sharedStyles.between}><Text style={sharedStyles.subtle}>결제 제공 업체</Text><Text style={sharedStyles.body}>Stripe</Text></View><View style={sharedStyles.between}><Text style={sharedStyles.subtle}>결제일</Text><Text style={sharedStyles.body}>{payment.paid_at ? formatBillingDate(payment.paid_at) : '결제 미완료'}</Text></View><View style={sharedStyles.between}><Text style={sharedStyles.subtle}>요청일</Text><Text style={sharedStyles.body}>{formatBillingDate(payment.created_at)}</Text></View><View style={sharedStyles.between}><Text style={sharedStyles.subtle}>결제 금액</Text><Text style={sharedStyles.body}>{formatBillingMoney(payment.amount_krw)}</Text></View><View style={sharedStyles.between}><Text style={sharedStyles.subtle}>환불 금액</Text><Text style={sharedStyles.body}>{formatBillingMoney(payment.refunded_amount_krw)}</Text></View><View style={sharedStyles.divider}/><Text style={sharedStyles.subtle}>거래 번호</Text><Text selectable style={styles.transaction}>{payment.provider_payment_id}</Text></View>
      <View style={styles.pdfCard}><View style={sharedStyles.row}><Feather name="file-text" size={28} color={theme.colors.scoreAccent}/><Text style={sharedStyles.sectionTitle}>PDF 영수증</Text></View><Text style={sharedStyles.body}>{receipt.receiptReady ? '발급된 영수증을 기기에 보관할 수 있습니다.' : '이 결제의 PDF 영수증이 아직 발급되지 않았습니다.'}</Text>{receipt.receiptReady ? <Text style={sharedStyles.subtle}>{Platform.OS === 'web' ? '브라우저에서 PDF를 내려받습니다.' : Platform.OS === 'android' ? '저장할 폴더를 선택해 주세요.' : '공유 메뉴에서 “파일에 저장”을 선택해 주세요.'}</Text> : null}<Button label={receipt.receiptReady ? '영수증 PDF 저장' : 'PDF 영수증 발급 대기'} icon="download" busy={receipt.busy} disabled={!receipt.receiptReady} onPress={() => void receipt.savePdf()}/></View>
    </> : <><BillingHero eyebrow="OBLIGE · PAYMENT DETAILS" title="결제 상세 · PDF 영수증" description={receipt.connected ? '선택한 결제 기록이 없습니다.' : '방문자 · 영수증 UI 둘러보기'}/><View style={sharedStyles.card}><Text style={sharedStyles.sectionTitle}>연결된 결제 기록 없음</Text><Text style={sharedStyles.body}>{receipt.connected ? '결제 내역에서 실제 거래를 선택해 주세요.' : '화면은 로그인 없이 볼 수 있습니다. 본인 거래와 발급된 영수증은 로그인 후 표시되며 방문자에게 실제 거래 정보는 제공하지 않습니다.'}</Text></View><View style={styles.pdfCard}><Text style={sharedStyles.sectionTitle}>PDF 영수증</Text><Text style={sharedStyles.body}>확인된 결제와 서버에서 발급한 영수증이 있어야 다운로드할 수 있습니다. 임의의 영수증은 생성하지 않습니다.</Text><Button label="연결된 영수증 없음" icon="download" disabled onPress={() => undefined}/></View></>}
    {receipt.error ? <InfoState error title={payment ? '영수증을 저장하지 못했습니다' : '결제 상세를 불러오지 못했습니다'} description={receipt.error} onRetry={() => void receipt.reload()}/> : null}
    {receipt.notice ? <View accessibilityLiveRegion="polite" style={sharedStyles.card}><View style={sharedStyles.row}><Feather name="info" size={20} color={theme.colors.success}/><Text style={[sharedStyles.body, sharedStyles.flexText]}>{receipt.notice}</Text></View></View> : null}
    <Button secondary label="결제 내역으로 돌아가기" onPress={receipt.back}/>
  </ScrollView>;
}
const styles = StyleSheet.create({ amount: { color: theme.colors.scoreAccent, fontSize: theme.type.score, fontWeight: '600', lineHeight: 52, includeFontPadding: false }, badges: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }, transaction: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 24, includeFontPadding: false }, pdfCard: { borderWidth: 1, borderColor: theme.colors.gold, padding: theme.spacing.lg, gap: theme.spacing.md, borderRadius: theme.radii.lg, backgroundColor: theme.colors.expertSurface } });
