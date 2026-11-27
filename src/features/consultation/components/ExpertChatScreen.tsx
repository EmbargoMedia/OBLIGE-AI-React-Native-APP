import React, { memo, useCallback, useRef } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { consultationPreviewLimits, type ConsultationPreviewMessage } from '@/features/consultation/services/consultationPreviewService';
import { useExpertSessionScreen } from '@/features/consultation/hooks/useExpertSessionScreen';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { ExpertPageHeader } from '@/features/consultation/components/ExpertConsultationUI';
import { ConsultationPreviewIdentity, ConsultationPreviewNotice } from '@/features/consultation/components/ConsultationPreviewUI';
import { Field, IconButton, InfoState } from '@/shared/ui/Controls';

interface PreviewMessageProps { message: ConsultationPreviewMessage; }
const PreviewMessage = memo(function PreviewMessage({ message }: PreviewMessageProps) {
  return <View style={styles.messageWrap}><LinearGradient colors={[theme.colors.chatUserStart, theme.colors.chatUserEnd]} style={styles.message}><Text style={styles.messageText}>{message.text}</Text></LinearGradient><Text style={styles.messageStatus}>미리보기 · 미전송</Text></View>;
});
interface ExpertChatScreenProps {}
export function ExpertChatScreen(_props: ExpertChatScreenProps) {
  const session = useExpertSessionScreen('chat');
  const listRef = useRef<FlatList<ConsultationPreviewMessage>>(null);
  const renderMessage = useCallback(({ item }: { item: ConsultationPreviewMessage }) => <PreviewMessage message={item}/>, []);
  const scrollToLatest = useCallback(() => { if (session.draft.messages.length) listRef.current?.scrollToEnd({ animated: false }); }, [session.draft.messages.length]);
  const expert = session.expert;
  const canAdd = Boolean(session.draft.chatText.trim());
  return <SafeAreaView edges={['left', 'right']} style={sharedStyles.screen}><KeyboardScreen>
    <View style={styles.header}><View style={sharedStyles.between}><View style={sharedStyles.flexText}><ExpertPageHeader title="채팅 상담" onBack={session.back}/></View><IconButton icon="sliders" label="상담 준비 변경" onPress={session.openPreparation}/></View></View>
    {session.loading ? <InfoState loading title="상담 정보를 확인하는 중"/> : session.error || !expert ? <InfoState error title={session.error || '전문가 프로필을 확인해 주세요'} onRetry={session.retry}/> : <>
      <View style={styles.identity}><ConsultationPreviewIdentity expert={expert} mode="chat"/><ConsultationPreviewNotice isTest={expert.is_test}/></View>
      <View style={styles.toolbar}><Text style={styles.toolbarText}>{session.draft.minutes}분 선택 · 연결 전</Text><IconButton icon="trash-2" label="미리보기 메시지 비우기" onPress={session.clearMessages} disabled={!session.draft.messages.length && !session.draft.chatText}/></View>
      <FlatList ref={listRef} style={sharedStyles.scroll} data={session.draft.messages} keyExtractor={item => item.id} renderItem={renderMessage} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={[styles.list, !session.draft.messages.length ? styles.emptyList : null]} onContentSizeChange={scrollToLatest}
        ListEmptyComponent={<View style={styles.empty}><Feather name="message-circle" size={32} color={theme.colors.scoreAccent}/><Text style={styles.emptyTitle}>궁금한 이야기를 적어 보세요</Text><Text style={styles.emptyText}>입력한 내용은 이 화면에서만 미리 봅니다.</Text></View>}/>
      <View style={styles.composer}><View style={styles.composerRow}><Field label="상담 메시지 미리보기" hideLabel multiline value={session.draft.chatText} onChangeText={session.changeChatText} maxLength={consultationPreviewLimits.text} placeholder="어떤 점이 궁금하신가요?" containerStyle={sharedStyles.flexText} style={styles.input}/><Pressable accessibilityRole="button" accessibilityLabel="미리보기 말풍선 추가, 실제 전송 안 됨" accessibilityState={{ disabled: !canAdd }} disabled={!canAdd} onPress={session.addMessage} style={({ pressed }) => [styles.send, !canAdd ? styles.disabled : null, pressed ? styles.pressed : null]}><Feather name="arrow-up" size={24} color={theme.colors.white}/></Pressable></View>
        {session.messageError ? <View style={styles.error}><Feather name="alert-circle" size={16} color={theme.colors.error}/><Text accessibilityLiveRegion="polite" style={styles.errorText}>{session.messageError}</Text></View> : <Text style={styles.hint}>미리보기 메시지 · 전문가에게 전송되지 않음</Text>}
      </View>
    </>}
  </KeyboardScreen></SafeAreaView>;
}
const styles = StyleSheet.create({
  header: { paddingHorizontal: theme.spacing.pageInset },
  identity: { paddingHorizontal: theme.spacing.pageInset, gap: theme.spacing.sm },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: theme.spacing.pageInset },
  toolbarText: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  list: { paddingHorizontal: theme.spacing.pageInset, paddingVertical: theme.spacing.md, gap: theme.spacing.md },
  emptyList: { flexGrow: 1, justifyContent: 'center' },
  empty: { alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.md },
  emptyTitle: { color: theme.colors.text, fontSize: theme.type.body, fontWeight: '600', lineHeight: 26, textAlign: 'center', includeFontPadding: false },
  emptyText: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, textAlign: 'center', includeFontPadding: false },
  messageWrap: { alignSelf: 'flex-end', maxWidth: '90%', gap: theme.spacing.xs },
  message: { borderRadius: theme.radii.md, borderBottomRightRadius: theme.spacing.xs, padding: theme.spacing.md },
  messageText: { color: theme.colors.white, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false },
  messageStatus: { color: theme.colors.subtle, fontSize: theme.type.small, lineHeight: 20, textAlign: 'right', includeFontPadding: false },
  composer: { paddingHorizontal: theme.spacing.pageInset, paddingVertical: theme.spacing.cardInset, backgroundColor: theme.colors.chatComposer, borderTopWidth: 1, borderColor: theme.colors.chatInputBorder, gap: theme.spacing.sm },
  composerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.sm },
  input: { minHeight: theme.layout.controlHeight, maxHeight: theme.layout.chatInputMaxHeight, backgroundColor: theme.colors.chatInput, borderColor: theme.colors.chatInputBorder, paddingVertical: theme.spacing.sm },
  send: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.pill, backgroundColor: theme.colors.chatSend, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7, transform: [{ scale: 0.96 }] },
  hint: { color: theme.colors.chatHint, fontSize: theme.type.small, lineHeight: 20, includeFontPadding: false },
  error: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  errorText: { color: theme.colors.error, fontSize: theme.type.caption, lineHeight: 22, flex: 1, includeFontPadding: false },
});
