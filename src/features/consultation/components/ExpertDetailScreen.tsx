import React, { memo } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { useExpertDetail } from '@/features/consultation/hooks/useExpertDetail';
import { useExpertProfile } from '@/features/consultation/hooks/useExpertProfile';
import { useExpertBooking, type ExpertBookingView } from '@/features/consultation/hooks/useExpertBooking';
import { ExpertBookingSchedule } from '@/features/consultation/components/ExpertBookingSchedule';
import { useAppViewport } from '@/shared/hooks/useAppViewport';
import { Button, InfoState } from '@/shared/ui/Controls';
import { ExpertPageHeader, ExpertPortrait, ExpertPricePanel, ExpertRating, ExpertTestNotice, ExpertCredentialBadge, ExpertStatus } from '@/features/consultation/components/ExpertConsultationUI';
import type { ConsultationCategory, ConsultationExpert } from '@/features/consultation/services/expertConsultationService';

interface ExpertProfileContentProps { expert: ConsultationExpert; category?: ConsultationCategory; booking: ExpertBookingView; }
const ExpertProfileContent = memo(function ExpertProfileContent({ expert, category, booking }: ExpertProfileContentProps) {
  const profile = useExpertProfile(expert, category);
  const viewport = useAppViewport();
  const compact = viewport.width < 360;
  const stacked = viewport.fontScale > 1.3;
  return <>
    <View style={styles.overline}><Text style={styles.eyebrow}>OBLIGE · EXPERT PROFILE</Text><View style={styles.signatureLine}/></View>
    {profile.fieldFocus ? <View style={styles.fieldContext}><Text style={styles.fieldLabel}>{profile.categoryName} · 분야 안내</Text><Text style={styles.fieldFocus}>{profile.fieldFocus}</Text></View> : null}
    <LinearGradient colors={[theme.colors.expertPanelStart, theme.colors.expertPanelEnd]} style={styles.profile}>
      <View style={[styles.identity, stacked ? styles.identityStacked : null]}>
        <ExpertPortrait expert={expert} variant="profile" compact={compact}/>
        <View style={[styles.identityCopy, stacked ? styles.identityCopyStacked : null]}>
          <Text style={styles.category}>{profile.categoryName}</Text>
          <Text accessibilityRole="header" style={styles.name}>{expert.display_name}</Text>
          <ExpertCredentialBadge expert={expert}/>
          <Text style={styles.experience}>{profile.experienceLabel}</Text>
          <Text style={styles.qualificationSummary} numberOfLines={3}>{profile.qualificationSummary}</Text>
        </View>
      </View>
      <View style={styles.profileFooter}><ExpertStatus expert={expert}/><ExpertRating expert={expert}/></View>
      {!expert.is_test ? <Text style={styles.registrationNote}>상담 상태와 경력·후기는 등록 정보이며 실시간 접속 상태를 의미하지 않습니다.</Text> : null}
    </LinearGradient>
    {expert.is_test ? <ExpertTestNotice detail/> : null}
    <ExpertBookingSchedule booking={booking}/>
    <View style={styles.section}>
      <View style={styles.sectionHeading}><Text style={styles.sectionIndex}>01</Text><Text style={styles.sectionTitle}>전문 상담 분야</Text></View>
      <Text style={styles.body}>{expert.specialty || profile.categoryName}</Text>
      {profile.specialties.length ? <View style={styles.tagRail}><FlatList horizontal style={styles.tagList} data={profile.specialties} keyExtractor={item => item} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags} renderItem={({ item }) => <View style={styles.tag}><Text style={styles.tagText}>{item}</Text></View>}/></View> : null}
    </View>
    <View style={styles.section}>
      <View style={styles.sectionHeading}><Text style={styles.sectionIndex}>02</Text><Text style={styles.sectionTitle}>상담 소개{expert.is_test ? ' · 예시' : ''}</Text></View>
      <Text style={styles.body}>{profile.introduction}</Text>
    </View>
    <View style={styles.credentialPanel}>
      <View style={styles.sectionHeading}><Text style={styles.sectionIndex}>03</Text><Text style={styles.sectionTitle}>경력 · 학력 · 자격</Text></View>
      <View style={styles.credentialRow}><View style={styles.detailIcon}><Feather name="briefcase" size={18} color={theme.colors.scoreAccent}/></View><View style={sharedStyles.flexText}><Text style={styles.detailLabel}>{expert.is_test ? '전문 경력 예시' : '전문 경력'}</Text><Text style={styles.body}>{profile.careerDetails}</Text></View></View>
      <View style={styles.divider}/>
      <View style={styles.credentialRow}><View style={styles.detailIcon}><Feather name="award" size={18} color={theme.colors.scoreAccent}/></View><View style={sharedStyles.flexText}><Text style={styles.detailLabel}>{expert.is_test ? '학력 · 자격 예시' : '학력 · 자격'}</Text><Text style={styles.body}>{profile.qualifications}</Text></View></View>
      {!expert.is_test ? <View style={styles.verificationLine}><Feather name={profile.verified ? 'check-circle' : 'info'} size={16} color={profile.verified ? theme.colors.success : theme.colors.scoreAccent}/><Text style={[styles.registrationNote, sharedStyles.flexText]}>{profile.verified ? '등록 자격 확인 정보가 있는 프로필입니다.' : '아직 자격 검증 완료로 표시되지 않은 프로필입니다.'}</Text></View> : null}
    </View>
    <View style={styles.section}>
      <View style={styles.sectionHeading}><Text style={styles.sectionIndex}>04</Text><Text style={styles.sectionTitle}>상담 방식과 요금</Text></View>
      <ExpertPricePanel chatRate={profile.chatRate} videoRate={profile.videoRate} isTest={expert.is_test}/>
      <Text style={styles.registrationNote}>위 상담 예약 영역에서 희망 날짜·시간을 선택하고 Stripe 결제 UI를 확인하세요. 아래 채팅·화상 화면도 실제 연결 없는 미리보기입니다.</Text>
    </View>
  </>;
});
interface ExpertDetailScreenProps {}
export function ExpertDetailScreen(_props: ExpertDetailScreenProps) {
  const detail = useExpertDetail();
  const expert = detail.expert;
  const booking = useExpertBooking(expert, detail.category);
  const viewport = useAppViewport();
  const compactActions = viewport.height < 560 || viewport.fontScale > 1.3;
  const actions = expert && !detail.loading && !detail.error ? <View style={styles.actions}><Button secondary label="채팅 화면 미리보기" icon="message-circle" onPress={() => detail.prepare('chat')}/><Button secondary label="화상상담 화면 미리보기" icon="video" onPress={() => detail.prepare('video')} style={styles.videoAction}/></View> : null;
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}>
    <View style={styles.top}><ExpertPageHeader title="전문가 프로필" onBack={detail.back}/></View>
    <ScrollView style={sharedStyles.scroll} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
      {detail.loading ? <InfoState loading title="프로필을 확인하는 중"/> : detail.error || !expert ? <InfoState error title={detail.error || '공개 프로필이 없습니다'} onRetry={detail.retry}/> : <ExpertProfileContent expert={expert} category={detail.category} booking={booking}/>}
      {detail.catalogError && expert && !detail.loading && !detail.error ? <InfoState error title={detail.catalogError} onRetry={detail.retry}/> : null}
      {compactActions ? actions : null}
    </ScrollView>
    {!compactActions ? actions : null}
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  top: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.xs },
  content: { width: '100%', maxWidth: theme.layout.expertContentMaxWidth, alignSelf: 'center', padding: theme.spacing.md, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl, gap: theme.spacing.md },
  overline: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingBottom: theme.spacing.xs },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 1.3, lineHeight: 20, includeFontPadding: false },
  signatureLine: { flex: 1, height: 1, backgroundColor: theme.colors.expertBorder },
  fieldContext: { gap: theme.spacing.xs, paddingBottom: theme.spacing.xs },
  fieldLabel: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '500', includeFontPadding: false },
  fieldFocus: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  profile: { borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.expertBorder, padding: theme.spacing.md, gap: theme.spacing.md },
  identity: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.cardInset },
  identityStacked: { flexDirection: 'column', alignItems: 'flex-start' },
  identityCopy: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: 0, gap: theme.spacing.sm },
  identityCopyStacked: { flexGrow: 0, flexShrink: 0, width: '100%' },
  category: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '500', includeFontPadding: false },
  name: { color: theme.colors.text, fontSize: theme.type.title, fontWeight: '600', lineHeight: 32, includeFontPadding: false },
  experience: { color: theme.colors.mediaMuted, fontSize: theme.type.caption, lineHeight: 23, includeFontPadding: false },
  qualificationSummary: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 23, includeFontPadding: false },
  profileFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm, paddingTop: theme.spacing.cardInset, borderTopWidth: 1, borderColor: theme.colors.footerBorder },
  section: { gap: theme.spacing.cardInset, paddingVertical: theme.spacing.sm },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset },
  sectionIndex: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 1, includeFontPadding: false },
  sectionTitle: { color: theme.colors.text, fontSize: theme.type.section, lineHeight: 26, fontWeight: '600', flexShrink: 1, includeFontPadding: false },
  body: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 27, includeFontPadding: false },
  tagRail: { minHeight: theme.layout.controlHeight, justifyContent: 'center' },
  tagList: { flexGrow: 0 },
  tags: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  tag: { paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.sm, borderRadius: theme.radii.pill, borderWidth: 1, borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.expertBadge },
  tagText: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  credentialPanel: { padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.expertSurface, gap: theme.spacing.md },
  credentialRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.cardInset },
  detailIcon: { width: theme.spacing.heroInset, height: theme.spacing.heroInset, backgroundColor: theme.colors.expertBadge, borderRadius: theme.radii.sm, alignItems: 'center', justifyContent: 'center' },
  detailLabel: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '600', paddingBottom: theme.spacing.xs, includeFontPadding: false },
  divider: { height: 1, backgroundColor: theme.colors.footerBorder },
  registrationNote: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
  verificationLine: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  actions: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.cardInset, gap: theme.spacing.sm, backgroundColor: theme.colors.footer, borderTopWidth: 1, borderColor: theme.colors.scoreBorder },
  videoAction: { borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.expertSurface },
});
