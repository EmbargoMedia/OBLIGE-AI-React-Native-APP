import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { useExpertSessionScreen } from '@/features/consultation/hooks/useExpertSessionScreen';
import { ExpertPageHeader, ExpertPortrait } from '@/features/consultation/components/ExpertConsultationUI';
import { ConsultationPreviewNotice } from '@/features/consultation/components/ConsultationPreviewUI';
import { Button, IconButton, InfoState } from '@/shared/ui/Controls';

interface ExpertVideoRequestScreenProps {}
export function ExpertVideoRequestScreen(_props: ExpertVideoRequestScreenProps) {
  const session = useExpertSessionScreen('video');
  const expert = session.expert;
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}>
    <View style={styles.top}><View style={sharedStyles.between}><View style={sharedStyles.flexText}><ExpertPageHeader title="화상상담" onBack={session.back}/></View><IconButton icon="x" label="화상 미리보기 닫기" onPress={session.openProfile}/></View></View>
    <ScrollView style={sharedStyles.scroll} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
      {session.loading ? <InfoState loading title="상담 정보를 확인하는 중"/> : session.error || !expert ? <InfoState error title={session.error || '프로필을 확인해 주세요'} onRetry={session.retry}/> : <>
        <LinearGradient colors={[theme.colors.heroStart, theme.colors.panelStart, theme.colors.heroMid]} style={styles.stage}>
          <Text style={styles.eyebrow}>OBLIGE · PRIVATE VIDEO</Text>
          <ExpertPortrait expert={expert} large/>
          <Text style={styles.name}>{expert.display_name}</Text>
          <Text style={styles.specialty}>{expert.specialty}</Text>
          <View style={styles.status}><Feather name="video-off" size={18} color={theme.colors.scoreAccent}/><Text style={styles.statusText}>미연결 · 정적인 프로필 이미지</Text></View>
        </LinearGradient>
        <View style={styles.devices}><View style={styles.device}><Feather name="video-off" size={22} color={theme.colors.subtle}/><Text style={sharedStyles.subtle}>카메라 꺼짐</Text></View><View style={styles.device}><Feather name="mic-off" size={22} color={theme.colors.subtle}/><Text style={sharedStyles.subtle}>마이크 꺼짐</Text></View></View>
        <ConsultationPreviewNotice isTest={expert.is_test}/>
        <Button secondary label="화상 설정 변경" icon="sliders" onPress={session.openVideoSettings}/>
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  top: { paddingHorizontal: theme.spacing.pageInset, paddingBottom: theme.spacing.sm },
  stage: { minHeight: theme.layout.expertVideoStageHeight, padding: theme.spacing.lg, alignItems: 'center', gap: theme.spacing.md, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1, includeFontPadding: false },
  name: { color: theme.colors.text, fontSize: theme.type.mediaTitle, fontWeight: '600', lineHeight: 30, textAlign: 'center', includeFontPadding: false },
  specialty: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, textAlign: 'center', includeFontPadding: false },
  status: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, borderTopWidth: 1, borderColor: theme.colors.scoreBorder, paddingTop: theme.spacing.md },
  statusText: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false, flexShrink: 1 },
  devices: { flexDirection: 'row', justifyContent: 'center', gap: theme.spacing.xl, paddingVertical: theme.spacing.sm },
  device: { alignItems: 'center', gap: theme.spacing.sm },
});
