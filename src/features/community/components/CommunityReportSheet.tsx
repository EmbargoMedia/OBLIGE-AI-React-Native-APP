import React, { memo } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenModal } from '@/core/shell/components/AppModal';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { Button, Field, IconButton } from '@/shared/ui/Controls';
import { reportReasons, type ReportReason } from '@/features/community/services/communityReportService';
interface CommunityReportSheetProps {
  title: string; reason: ReportReason | ''; details: string; busy: boolean; error: string;
  success: boolean; alreadyReported: boolean;
  onReason: (value: ReportReason) => void; onDetails: (value: string) => void;
  onClose: () => void; onSubmit: () => void;
}
export const CommunityReportSheet = memo(function CommunityReportSheet({ title, reason, details, busy, error, success, alreadyReported, onReason, onDetails, onClose, onSubmit }: CommunityReportSheetProps) {
  return <ScreenModal visible transparent animationType="fade" presentationStyle="overFullScreen" supportedOrientations={['portrait', 'landscape-left', 'landscape-right']} onRequestClose={onClose}>
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.overlay}><KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} enabled={Platform.OS === 'ios'} style={styles.keyboard}>
      <View style={styles.sheet}><View style={styles.heading}><Feather name="flag" size={20} color={theme.colors.scoreAccent}/><Text style={[sharedStyles.sectionTitle, sharedStyles.flexText]}>게시물 신고</Text><IconButton icon="x" label="신고 창 닫기" disabled={busy} onPress={onClose}/></View>
        {success ? <ScrollView style={styles.list} showsVerticalScrollIndicator={false} contentContainerStyle={styles.success}><Feather name="check-circle" size={40} color={theme.colors.success}/><Text accessibilityLiveRegion="polite" style={[sharedStyles.sectionTitle, styles.center]}>{alreadyReported ? '이미 접수된 신고입니다' : '신고가 접수되었습니다'}</Text><Text style={[sharedStyles.body, styles.center]}>운영자가 내용을 검토합니다. 신고만으로 게시물이 자동 삭제되지는 않습니다.</Text><Text style={[sharedStyles.subtle, styles.center]}>신고 내용은 공개되지 않으며, 같은 게시물에 중복 신고할 수 없습니다.</Text><Button label="확인" onPress={onClose}/></ScrollView> :
          <FlatList style={styles.list} data={reportReasons} keyExtractor={item => item.value} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}
            ListHeaderComponent={<View style={styles.intro}><Text style={sharedStyles.body} numberOfLines={2}>{title}</Text><Text style={sharedStyles.subtle}>어떤 내용을 검토해야 하나요? 신고 사유를 선택해 주세요.</Text></View>}
            renderItem={({ item }) => <Pressable accessibilityRole="radio" accessibilityLabel={`${item.label}. ${item.description}`} accessibilityState={{ checked: reason === item.value, disabled: busy }} disabled={busy} onPress={() => onReason(item.value)} style={({ pressed }) => [styles.reason, reason === item.value ? styles.selected : null, pressed || busy ? sharedStyles.pressed : null]}><Feather name={reason === item.value ? 'check-circle' : 'circle'} size={20} color={reason === item.value ? theme.colors.scoreAccent : theme.colors.subtle}/><View style={sharedStyles.flexText}><Text style={styles.reasonTitle}>{item.label}</Text><Text style={sharedStyles.subtle}>{item.description}</Text></View></Pressable>}
            ListFooterComponent={<View style={styles.footer}><Field label="상세 내용 (선택)" placeholder="검토할 부분을 적어 주세요. 개인 진료기록이나 연락처는 입력하지 마세요." value={details} onChangeText={onDetails} maxLength={2000} multiline scrollEnabled editable={!busy} style={styles.input}/><Text style={sharedStyles.subtle}>{details.length}/2,000자 · 신고 내용은 공개되지 않습니다.</Text>{error ? <View style={styles.error}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text accessibilityLiveRegion="polite" style={[sharedStyles.error, sharedStyles.flexText]}>{error}</Text></View> : null}<Button label="신고 접수하기" icon="flag" busy={busy} onPress={onSubmit}/></View>}/>
        }
      </View></KeyboardAvoidingView></SafeAreaView>
  </ScreenModal>;
});
const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: theme.colors.overlay, padding: theme.spacing.md },
  keyboard: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 0 },
  sheet: { width: '100%', maxWidth: theme.layout.homeMaxWidth, height: '90%', borderRadius: theme.radii.lg, backgroundColor: theme.colors.scoreSurface, borderWidth: 1, borderColor: theme.colors.scoreBorder, padding: theme.spacing.md, minHeight: 0 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, borderBottomWidth: 1, borderBottomColor: theme.colors.footerBorder, marginBottom: theme.spacing.sm },
  list: { flex: 1, minHeight: 0 }, content: { gap: theme.spacing.sm, paddingBottom: theme.spacing.md }, intro: { gap: theme.spacing.sm, paddingBottom: theme.spacing.sm },
  reason: { minHeight: theme.layout.controlHeight, padding: theme.spacing.cardInset, gap: theme.spacing.cardInset, flexDirection: 'row', alignItems: 'center', borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.input },
  selected: { borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.surfaceRaised }, reasonTitle: { color: theme.colors.text, fontSize: theme.type.body, fontWeight: '600', lineHeight: theme.type.body * 1.6, includeFontPadding: false },
  footer: { gap: theme.spacing.sm, paddingTop: theme.spacing.md }, input: { height: theme.layout.composerInputHeight + theme.spacing.xl, minHeight: theme.layout.composerInputHeight },
  error: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }, success: { flexGrow: 1, justifyContent: 'center', gap: theme.spacing.lg, padding: theme.spacing.sm }, center: { textAlign: 'center' },
});
