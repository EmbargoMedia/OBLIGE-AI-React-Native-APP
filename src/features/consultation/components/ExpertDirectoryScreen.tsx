import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { questionTargets } from '@/features/community/constants/community';
import { expertDirectoryFields } from '@/features/consultation/constants/expertDirectory';
import { useExpertDirectory } from '@/features/consultation/hooks/useExpertDirectory';
import { InfoState } from '@/shared/ui/Controls';
import { ExpertCard, ExpertPageHeader } from '@/features/consultation/components/ExpertConsultationUI';
import { CommunicationChannelsCard } from '@/features/communication/components/CommunicationChannelsCard';
import type { ConsultationExpert } from '@/features/consultation/services/expertConsultationService';

interface ExpertDirectoryScreenProps {}
export function ExpertDirectoryScreen(_props: ExpertDirectoryScreenProps) {
  const directory = useExpertDirectory();
  const renderItem = useCallback(({ item }: { item: ConsultationExpert }) => <ExpertCard expert={item} category={directory.category} onPress={() => directory.openExpert(item.id)}/>, [directory.category, directory.openExpert]);
  const label = directory.field?.label ?? directory.category?.name ?? '상담 분야';
  if (!directory.code) return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}>
    <View style={styles.top}><ExpertPageHeader title="전문가 라운지" onBack={directory.back}/></View>
    <FlatList data={questionTargets} keyExtractor={item => item.value} style={sharedStyles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
      ListHeaderComponent={<View style={styles.intro}><Text style={styles.eyebrow}>OBLIGE · EXPERT LOUNGE</Text><Text style={styles.title}>어떤 전문가를 찾으세요?</Text><Text style={sharedStyles.subtle}>나에게 필요한 상담 분야를 선택하세요.</Text><View style={styles.signatureLine}/></View>}
      renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.label} 전문가 목록`} onPress={() => directory.selectCategory(item.value)} style={({ pressed }) => [styles.categoryRow, pressed ? sharedStyles.pressed : null]}><View style={styles.categoryIcon}><Feather name={expertDirectoryFields[item.value].icon} size={20} color={theme.colors.scoreAccent}/></View><Text style={[sharedStyles.sectionTitle, sharedStyles.flexText]}>{item.label}</Text><Feather name="chevron-right" size={20} color={theme.colors.scoreAccent}/></Pressable>}
      ListFooterComponent={<View style={styles.channelsFooter}><CommunicationChannelsCard title="글로벌 상담 · 공식 채널" subtitle="해외 환자 상담 문의(WhatsApp · WeChat)와 카카오톡·네이버 공식 채널로 안전하게 연결합니다." inquiryContext="안녕하세요. OBLIGE 전문가 글로벌 상담을 문의드립니다."/></View>}/>
  </SafeAreaView>;
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}>
    <View style={styles.top}><ExpertPageHeader title={label} onBack={directory.back}/></View>
    <FlatList data={directory.experts} keyExtractor={item => item.id} renderItem={renderItem} style={sharedStyles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshing={directory.catalogLoading} onRefresh={() => void directory.refreshCatalog()}
      ListHeaderComponent={<View style={styles.intro}>
        <Text style={styles.eyebrow}>OBLIGE · EXPERT LOUNGE</Text>
        <Text accessibilityRole="header" style={styles.title}>내게 맞는 전문가</Text>
        <Text style={styles.description}>{directory.field?.description ?? '전문 분야와 경력을 살펴보고 나에게 필요한 상담을 준비하세요.'}</Text>
        <View style={styles.signatureLine}/>
        {directory.field ? <View style={styles.fieldContext}><View style={styles.fieldIcon}><Feather name={directory.field.icon} size={18} color={theme.colors.scoreAccent}/></View><View style={sharedStyles.flexText}><Text style={styles.fieldLabel}>분야 안내</Text><Text style={styles.fieldFocus}>{directory.field.focus}</Text></View></View> : null}
        <View style={styles.listHeading}><Text style={styles.listLabel}>{label}</Text><Text style={styles.count}>{directory.catalogLoading ? '불러오는 중' : `${directory.experts.length}개의 프로필`}</Text></View>
        {directory.catalogError ? <InfoState error title={directory.catalogError} onRetry={() => void directory.refreshCatalog()}/> : null}
      </View>}
      ListEmptyComponent={!directory.catalogError ? <InfoState loading={directory.catalogLoading} title={directory.catalogLoading ? '프로필을 불러오는 중' : '공개된 프로필이 없습니다'}/> : null}/>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  top: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.xs },
  content: { width: '100%', maxWidth: theme.layout.expertContentMaxWidth, alignSelf: 'center', paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.xl },
  intro: { gap: theme.spacing.sm, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.md },
  eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, letterSpacing: 1.5, lineHeight: 20, includeFontPadding: false },
  title: { color: theme.colors.text, fontSize: theme.type.title, fontWeight: '600', lineHeight: 34, includeFontPadding: false },
  description: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  signatureLine: { width: theme.spacing.heroInset, height: 1, backgroundColor: theme.colors.scoreAccent, marginVertical: theme.spacing.sm },
  fieldContext: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, padding: theme.spacing.cardInset, marginBottom: theme.spacing.sm, borderWidth: 1, borderColor: theme.colors.expertBorder, borderRadius: theme.radii.sm, backgroundColor: theme.colors.expertSurface },
  fieldIcon: { width: theme.spacing.heroInset, height: theme.spacing.heroInset, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.expertBadge, borderRadius: theme.radii.sm },
  fieldLabel: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, fontWeight: '600', includeFontPadding: false },
  fieldFocus: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  listHeading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: theme.spacing.sm },
  listLabel: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '600', includeFontPadding: false },
  count: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
  categoryRow: { flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md, gap: theme.spacing.cardInset, backgroundColor: theme.colors.expertSurface, borderWidth: 1, borderColor: theme.colors.expertBorder, borderRadius: theme.radii.md, marginBottom: theme.spacing.cardInset },
  categoryIcon: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.expertBadge, borderRadius: theme.radii.sm },
  channelsFooter: { marginTop: theme.spacing.md },
});
