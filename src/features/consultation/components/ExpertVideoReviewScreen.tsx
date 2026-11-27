import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { formatConsultationPrice } from '@/features/consultation/constants/consultation';
import { useExpertSessionScreen } from '@/features/consultation/hooks/useExpertSessionScreen';
import { ExpertPageHeader } from '@/features/consultation/components/ExpertConsultationUI';
import { ConsultationPreviewIdentity, ConsultationPreviewNotice } from '@/features/consultation/components/ConsultationPreviewUI';
import { Button, InfoState } from '@/shared/ui/Controls';

interface ExpertVideoReviewScreenProps {}
export function ExpertVideoReviewScreen(_props: ExpertVideoReviewScreenProps) {
  const session = useExpertSessionScreen('video');
  const expert = session.expert;
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}>
    <View style={styles.top}><ExpertPageHeader title="요청 내용 확인" onBack={session.openVideoSettings}/></View>
    <ScrollView style={sharedStyles.scroll} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      {session.loading ? <InfoState loading title="상담 정보를 확인하는 중"/> : session.error || !expert ? <InfoState error title={session.error || '프로필을 확인해 주세요'} onRetry={session.retry}/> : <>
        <Text style={styles.eyebrow}>PRIVATE VIDEO · REQUEST PREVIEW</Text>
        <Text style={sharedStyles.title}>나의 상담 요청</Text>
        <ConsultationPreviewIdentity expert={expert} mode="video"/>
        <View style={styles.summary}><View style={sharedStyles.between}><Text style={sharedStyles.subtle}>희망 상담 시간</Text><Text style={sharedStyles.sectionTitle}>{session.draft.minutes}분</Text></View><View style={sharedStyles.between}><Text style={sharedStyles.subtle}>예상 요금</Text><Text style={styles.price}>{session.amount === null ? '확인 필요' : formatConsultationPrice(session.amount)}</Text></View><View style={sharedStyles.divider}/><Text style={sharedStyles.subtle}>상담 주제</Text><Text style={sharedStyles.body}>{session.draft.videoPurpose.trim() || '입력하지 않음'}</Text><View style={sharedStyles.divider}/><Text style={sharedStyles.subtle}>기기 사용 희망</Text><Text style={sharedStyles.body}>카메라 {session.draft.cameraPreferred ? '사용' : '사용 안 함'} · 마이크 {session.draft.microphonePreferred ? '사용' : '사용 안 함'}</Text></View>
        <ConsultationPreviewNotice isTest={expert.is_test}/>
        <Text style={sharedStyles.subtle}>아직 요청이 접수되지 않았습니다. 다음 화면에서도 실제 통화는 연결되지 않습니다.</Text>
        <Button label="화상 화면 미리보기" icon="video" onPress={session.openVideo}/>
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  top: { paddingHorizontal: theme.spacing.pageInset, paddingBottom: theme.spacing.sm },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1, includeFontPadding: false },
  summary: { padding: theme.spacing.lg, gap: theme.spacing.sm, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.scoreSurface },
  price: { color: theme.colors.scoreAccent, fontSize: theme.type.mediaTitle, fontWeight: '600', lineHeight: 30, includeFontPadding: false },
});
