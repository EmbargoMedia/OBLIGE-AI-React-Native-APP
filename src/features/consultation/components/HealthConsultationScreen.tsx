import React from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { useHealthConsultationScreen } from '@/features/consultation/hooks/useHealthConsultationScreen';
import { useChatComposerLayout } from '@/features/consultation/hooks/useChatComposerLayout';
import { consultationMessageLimit } from '@/features/consultation/services/healthConsultationService';
import { HealthChatBubble } from '@/features/consultation/components/HealthChatBubble';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';

const emojis = ['🙂', '😊', '😌', '🤔', '👍', '🙏'];
interface HealthConsultationScreenProps { title?: string; }
export function HealthConsultationScreen(_props: HealthConsultationScreenProps) {
  const chat = useHealthConsultationScreen();
  const composerLayout = useChatComposerLayout();
  const recording = chat.voiceState === 'recording';
  const voiceWorking = chat.voiceState === 'starting' || chat.voiceState === 'transcribing';
  const attachmentDisabled = chat.busy || chat.mediaBusy;
  return <KeyboardScreen><View onLayout={composerLayout.onScreenLayout} style={styles.screen}>
    <FlatList ref={chat.listRef} style={styles.list} data={chat.messages} keyExtractor={item => item.id}
      contentContainerStyle={styles.conversation} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
      onContentSizeChange={chat.scrollToLatest} removeClippedSubviews={false}
      viewabilityConfig={chat.viewabilityConfig} onViewableItemsChanged={chat.onViewableItemsChanged}
      extraData={{ focused: chat.screenFocused, visibleIds: chat.visibleIds, autoplayMessageId: chat.autoplayMessageId }}
      renderItem={({ item }) => <HealthChatBubble message={item} allowPlayback={chat.screenFocused && chat.visibleIds.includes(item.id)} autoplayAllowed={item.id === chat.autoplayMessageId}/>}
      ListFooterComponent={<View style={styles.footer}>
        {chat.busy ? chat.busyMode === 'media' ? <View accessibilityLiveRegion="polite" style={styles.mediaLoading}>
          <ActivityIndicator accessibilityLabel="콘텐츠 불러오는 중" size="small" color={theme.colors.unread}/>
        </View> : <View accessibilityLiveRegion="polite" style={styles.statusRow}>
          <View style={styles.avatar}><Feather name="target" size={26} color={theme.colors.white}/></View>
          <View style={styles.pending}><ActivityIndicator size="small" color={theme.colors.unread}/><Text style={styles.pendingText}>텍스트 답변을 준비하고 있습니다.</Text></View>
        </View> : chat.error ? <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={styles.errorPanel}>
          <View style={styles.errorRow}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text selectable style={styles.errorText}>{chat.error}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="상담 답변 다시 시도" disabled={chat.mediaBusy} onPress={chat.retry} style={({ pressed }) => [styles.retry, chat.mediaBusy ? styles.disabled : null, pressed ? styles.pressed : null]}><Feather name="refresh-cw" size={16} color={theme.colors.white}/><Text style={styles.retryText}>다시 시도</Text></Pressable>
        </View> : null}
        {chat.contentError ? <View accessibilityRole="alert" style={styles.errorPanel}>
          <View style={styles.errorRow}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={styles.errorText}>{chat.contentError}</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel="키워드 콘텐츠 다시 불러오기" disabled={chat.busy || chat.mediaBusy} onPress={chat.retryContents} style={({ pressed }) => [styles.retry, chat.busy || chat.mediaBusy ? styles.disabled : null, pressed ? styles.pressed : null]}><Feather name="refresh-cw" size={16} color={theme.colors.white}/><Text style={styles.retryText}>콘텐츠 다시 불러오기</Text></Pressable>
        </View> : null}
      </View>}
    />
    <View style={[styles.composerViewport, { height: composerLayout.height }]}>
      <ScrollView ref={composerLayout.scrollRef} style={styles.composerScroll} contentContainerStyle={styles.composerPanel} onContentSizeChange={composerLayout.onContentSizeChange} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {chat.emojiVisible ? <View style={styles.emojiPanel}><FlatList horizontal data={emojis} keyExtractor={item => item} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.emojis} renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item} 입력`} onPress={() => chat.insertEmoji(item)} style={({ pressed }) => [styles.emojiButton, pressed ? styles.pressed : null]}><Text style={styles.emojiText}>{item}</Text></Pressable>}/></View> : null}
      {chat.voiceState !== 'idle' ? <View style={styles.voicePanel}>
        <View style={styles.voiceCopy}>
          {recording ? <View style={styles.recordingDot}/> : <ActivityIndicator size="small" color={theme.colors.unread}/>}
          <Text accessibilityLiveRegion="polite" style={styles.voiceText}>{recording ? `녹음 중 · ${secondsText(chat.seconds)} / 0:45` : chat.voiceState === 'starting' ? '마이크를 준비하고 있습니다.' : '음성을 글자로 변환하고 있습니다.'}</Text>
        </View>
        {chat.voiceState !== 'starting' ? <Pressable accessibilityRole="button" accessibilityLabel="음성 입력 취소" onPress={chat.cancelMedia} style={({ pressed }) => [styles.attachmentButton, pressed ? styles.pressed : null]}><Feather name="x" size={20} color={theme.colors.white}/></Pressable> : null}
      </View> : null}
      {chat.mediaError ? <View accessibilityRole="alert" style={styles.feedback}><Feather name="alert-circle" color={theme.colors.error} size={18}/><Text style={styles.mediaError}>{chat.mediaError}</Text></View> : chat.mediaNotice ? <View accessibilityLiveRegion="polite" style={styles.feedback}><Feather name="check-circle" color={theme.colors.success} size={18}/><Text style={styles.mediaNotice}>{chat.mediaNotice}</Text></View> : null}
      <View style={styles.composer}>
        <Pressable accessibilityRole="button" accessibilityLabel={recording ? '녹음 중지하고 음성을 글자로 변환' : '마이크로 음성 입력'} accessibilityState={{ disabled: !recording && attachmentDisabled, selected: recording, busy: voiceWorking }} disabled={!recording && attachmentDisabled} onPress={() => void chat.toggleVoice()} style={({ pressed }) => [styles.attachmentButton, recording ? styles.recordingButton : null, !recording && attachmentDisabled ? styles.disabled : null, pressed ? styles.pressed : null]}>
          {voiceWorking ? <ActivityIndicator size="small" color={theme.colors.unread}/> : <Feather name={recording ? 'square' : 'mic'} size={22} color={recording ? theme.colors.error : theme.colors.white}/>}
        </Pressable>
        <View style={[styles.inputGroup, chat.inputFocused ? styles.inputFocused : null]}>
          <TextInput ref={chat.inputRef} accessibilityLabel="건강 상담 메시지" placeholder="메시지 입력" placeholderTextColor={theme.colors.chatHint}
            value={chat.draft} onChangeText={chat.setDraft} maxLength={consultationMessageLimit} multiline scrollEnabled
            onFocus={chat.focus} onBlur={chat.blur} style={styles.input} textAlignVertical="center" autoCorrect={false}/>
          <Pressable accessibilityRole="button" accessibilityLabel={chat.emojiVisible ? '이모티콘 닫기' : '이모티콘 선택'} accessibilityState={{ expanded: chat.emojiVisible }} onPress={chat.toggleEmoji} style={({ pressed }) => [styles.smile, pressed ? styles.pressed : null]}>
            <Feather name={chat.emojiVisible ? 'x' : 'smile'} color={theme.colors.chatHint} size={20}/>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="건강 상담 메시지 보내기" accessibilityState={{ disabled: !chat.canSend, busy: chat.busy }} disabled={!chat.canSend} onPress={chat.send} style={({ pressed }) => [styles.send, !chat.canSend ? styles.disabled : null, pressed ? styles.sendPressed : null]}>
          {chat.busy ? <ActivityIndicator size="small" color={theme.colors.white}/> : <Feather name="send" size={23} color={theme.colors.white}/>}
        </Pressable>
      </View>
      </ScrollView>
    </View>
  </View></KeyboardScreen>;
}
function secondsText(seconds: number): string { return `0:${String(seconds).padStart(2, '0')}`; }
const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0, minWidth: 0, backgroundColor: theme.colors.transparent },
  list: { flex: 1, minHeight: 0 },
  conversation: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.lg, gap: theme.spacing.lg },
  footer: { gap: theme.spacing.md },
  mediaLoading: { padding: theme.spacing.sm, alignItems: 'center' },
  statusRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.cardInset, minWidth: 0 },
  avatar: { width: theme.layout.chatAvatarSize, height: theme.layout.chatAvatarSize, borderRadius: theme.radii.pill, backgroundColor: theme.colors.chatAssistant, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  pending: { flex: 1, minWidth: 0, minHeight: theme.layout.chatAvatarSize, backgroundColor: theme.colors.chatAssistant, borderRadius: theme.radii.lg, padding: theme.spacing.md, gap: theme.spacing.sm, alignItems: 'flex-start' },
  pendingText: { color: theme.colors.chatHint, fontSize: theme.type.caption, lineHeight: 23, includeFontPadding: false },
  errorPanel: { padding: theme.spacing.md, backgroundColor: theme.colors.dangerSurface, borderRadius: theme.radii.md, gap: theme.spacing.sm },
  errorRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  errorText: { flex: 1, minWidth: 0, color: theme.colors.error, fontSize: theme.type.caption, lineHeight: 24, includeFontPadding: false },
  retry: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.sm, borderRadius: theme.radii.sm, backgroundColor: theme.colors.chatSend },
  retryText: { color: theme.colors.white, fontSize: theme.type.caption, fontWeight: '600', includeFontPadding: false },
  composerViewport: { flexShrink: 0, minWidth: 0, backgroundColor: theme.colors.chatComposer, overflow: 'hidden' },
  composerScroll: { flex: 1, minHeight: 0 },
  composerPanel: { flexShrink: 0, minWidth: 0, backgroundColor: theme.colors.chatComposer, paddingHorizontal: theme.spacing.cardInset, paddingBottom: theme.spacing.cardInset, paddingTop: theme.spacing.xs, gap: theme.spacing.xs },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: theme.spacing.xs, minWidth: 0 },
  inputGroup: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', minWidth: 0, minHeight: theme.layout.controlHeight, backgroundColor: theme.colors.chatInput, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.transparent },
  inputFocused: { borderColor: theme.colors.chatInputBorder },
  input: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight, maxHeight: theme.layout.chatInputMaxHeight, paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.cardInset, color: theme.colors.white, fontSize: theme.type.body, lineHeight: 24, includeFontPadding: false },
  smile: { flexShrink: 0, width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.pill },
  attachmentButton: { flexShrink: 0, width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.md, backgroundColor: theme.colors.chatInput },
  recordingButton: { backgroundColor: theme.colors.dangerSurface, borderWidth: 1, borderColor: theme.colors.error },
  send: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.chatSend, flexShrink: 0 },
  disabled: { opacity: 0.65 },
  sendPressed: { opacity: 0.75, transform: [{ scale: 0.96 }] },
  pressed: { opacity: 0.65 },
  emojiPanel: { height: theme.layout.controlHeight, borderRadius: theme.radii.md, backgroundColor: theme.colors.chatInput },
  emojis: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.xs },
  emojiButton: { minWidth: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.sm },
  emojiText: { fontSize: theme.type.title, includeFontPadding: false },
  voicePanel: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, backgroundColor: theme.colors.chatInput, borderRadius: theme.radii.md, paddingLeft: theme.spacing.cardInset },
  voiceCopy: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
  recordingDot: { width: theme.spacing.sm, height: theme.spacing.sm, borderRadius: theme.radii.pill, backgroundColor: theme.colors.error },
  voiceText: { flex: 1, minWidth: 0, color: theme.colors.white, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  feedback: { flexDirection: 'row', gap: theme.spacing.sm, alignItems: 'flex-start', paddingVertical: theme.spacing.sm, paddingHorizontal: theme.spacing.sm },
  mediaError: { flex: 1, minWidth: 0, color: theme.colors.error, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  mediaNotice: { flex: 1, minWidth: 0, color: theme.colors.success, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
});
