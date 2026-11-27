import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { consultationMinutes } from '@/features/consultation/constants/consultation';
import { useConsultationCheckout } from '@/features/consultation/hooks/useConsultationCheckout';
import { Button, InfoState, SegmentedTabs } from '@/shared/ui/Controls';
import { ExpertPageHeader } from '@/features/consultation/components/ExpertConsultationUI';
import { ConsultationPreviewEstimate, ConsultationPreviewIdentity, ConsultationPreviewNotice } from '@/features/consultation/components/ConsultationPreviewUI';

interface ConsultationCheckoutScreenProps {}
export function ConsultationCheckoutScreen(_props: ConsultationCheckoutScreenProps) {
  const checkout = useConsultationCheckout();
  const expert = checkout.expert;
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}>
    <View style={styles.top}><ExpertPageHeader title="상담 준비" onBack={checkout.back}/></View>
    <ScrollView style={sharedStyles.scroll} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      {checkout.loading ? <InfoState loading title="상담 정보를 확인하는 중"/> : checkout.error || !expert ? <InfoState error title={checkout.error || '프로필을 확인해 주세요'} onRetry={checkout.retry}/> : <>
        <Text style={styles.eyebrow}>{checkout.mode === 'chat' ? 'CHAT' : 'VIDEO'} · SESSION PREPARATION</Text>
        <Text style={sharedStyles.title}>얼마나 이야기 나눌까요?</Text>
        <ConsultationPreviewIdentity expert={expert} mode={checkout.mode}/>
        <View style={styles.time}><Text style={sharedStyles.sectionTitle}>희망 상담 시간</Text><SegmentedTabs value={String(checkout.minutes)} onChange={checkout.changeMinutes} options={consultationMinutes}/></View>
        <ConsultationPreviewEstimate rate={checkout.rate} amount={checkout.amount} minutes={checkout.minutes}/>
        <ConsultationPreviewNotice isTest={expert.is_test}/>
        <View style={styles.action}><Button label={checkout.mode === 'chat' ? '채팅 화면으로' : '화상상담 설정으로'} icon="arrow-right" onPress={checkout.openPreview}/></View>
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  top: { paddingHorizontal: theme.spacing.pageInset, paddingBottom: theme.spacing.sm },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1, includeFontPadding: false },
  time: { gap: theme.spacing.cardInset, paddingVertical: theme.spacing.md },
  action: { paddingTop: theme.spacing.md },
});
