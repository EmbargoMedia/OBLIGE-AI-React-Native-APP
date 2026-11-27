import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { consultationPreviewLimits } from '@/features/consultation/services/consultationPreviewService';
import { useExpertSessionScreen } from '@/features/consultation/hooks/useExpertSessionScreen';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { ExpertPageHeader } from '@/features/consultation/components/ExpertConsultationUI';
import { ConsultationDevicePreference, ConsultationPreviewIdentity } from '@/features/consultation/components/ConsultationPreviewUI';
import { Button, Field, InfoState } from '@/shared/ui/Controls';

interface ExpertVideoSettingsScreenProps {}
export function ExpertVideoSettingsScreen(_props: ExpertVideoSettingsScreenProps) {
  const session = useExpertSessionScreen('video');
  const expert = session.expert;
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}><KeyboardScreen>
    <View style={styles.top}><ExpertPageHeader title="화상상담 설정" onBack={session.openPreparation}/></View>
    <ScrollView style={sharedStyles.scroll} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      {session.loading ? <InfoState loading title="프로필을 확인하는 중"/> : session.error || !expert ? <InfoState error title={session.error || '프로필을 확인해 주세요'} onRetry={session.retry}/> : <>
        <ConsultationPreviewIdentity expert={expert} mode="video"/>
        <View style={styles.block}><Text style={sharedStyles.title}>어떤 이야기를 나눌까요?</Text><Field label="상담 주제 (선택)" multiline value={session.draft.videoPurpose} onChangeText={session.changePurpose} maxLength={consultationPreviewLimits.text} placeholder="궁금한 점을 편안하게 적어 주세요."/></View>
        <View style={styles.block}><Text style={sharedStyles.sectionTitle}>카메라 · 마이크 사용 희망</Text><View style={styles.devices}><ConsultationDevicePreference icon={session.draft.cameraPreferred ? 'video' : 'video-off'} label="카메라" selected={session.draft.cameraPreferred} onPress={session.toggleCamera}/><ConsultationDevicePreference icon={session.draft.microphonePreferred ? 'mic' : 'mic-off'} label="마이크" selected={session.draft.microphonePreferred} onPress={session.toggleMicrophone}/></View><Text style={sharedStyles.subtle}>설정 미리보기입니다. 카메라·마이크를 켜거나 기기 권한을 요청하지 않습니다.</Text></View>
        <Button label="요청 내용 확인" icon="arrow-right" onPress={session.openVideoReview}/>
        <Text style={styles.note}>입력 내용은 전송되지 않으며 앱 실행 중에만 유지됩니다.</Text>
      </>}
    </ScrollView>
  </KeyboardScreen></SafeAreaView>;
}
const styles = StyleSheet.create({
  top: { paddingHorizontal: theme.spacing.pageInset, paddingBottom: theme.spacing.sm },
  block: { gap: theme.spacing.cardInset, paddingVertical: theme.spacing.sm },
  devices: { flexDirection: 'row', gap: theme.spacing.cardInset },
  note: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, textAlign: 'center', includeFontPadding: false },
});
