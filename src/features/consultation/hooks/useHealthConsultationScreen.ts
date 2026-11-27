import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, TextInput, type ViewToken } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useHealthConsultation } from '@/features/consultation/hooks/useHealthConsultation';
import { useConsultationMedia } from '@/features/consultation/hooks/useConsultationMedia';
import type { HealthChatMessage } from '@/features/consultation/services/healthConsultationService';

export function useHealthConsultationScreen() {
  const chat = useHealthConsultation();
  const media = useConsultationMedia();
  const listRef = useRef<FlatList<HealthChatMessage>>(null);
  const inputRef = useRef<TextInput>(null);
  const frame = useRef<number | null>(null);
  const [emojiVisible, setEmojiVisible] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [screenFocused, setScreenFocused] = useState(false);
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  useFocusEffect(useCallback(() => { setScreenFocused(true); return () => setScreenFocused(false); }, []));
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken<HealthChatMessage>[] }) => {
    setVisibleIds(viewableItems.filter(token => token.isViewable).map(token => token.item.id));
  }).current;
  // Media-only replies complete a turn without creating an assistant text message.
  const latestQuestion = [...chat.messages].reverse().find(message => message.role === 'user' && !message.media);
  const questionIndex = chat.messages.findIndex(message => message.id === latestQuestion?.id);
  const autoplayMessageId = questionIndex < 0 ? null : chat.messages.slice(questionIndex + 1).find(message => message.media?.mediaType === 'youtube' && message.media.autoplay)?.id ?? null;
  const canSend = Boolean(chat.draft.trim()) && !chat.busy && !media.mediaBusy;
  // Photo attachment is disabled; discard any previously staged photo.
  useEffect(() => { chat.setImage(null); }, [chat.setImage]);

  const scrollToLatest = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      listRef.current?.scrollToEnd({ animated: false });
    });
  }, []);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);
  useEffect(() => { scrollToLatest(); }, [chat.messages.length, chat.busy, chat.error, scrollToLatest]);
  const send = useCallback(() => {
    if (!canSend) return;
    setEmojiVisible(false);
    media.clearMediaFeedback();
    chat.setImage(null);
    void chat.send();
  }, [canSend, chat.send, chat.setImage, media.clearMediaFeedback]);
  const retry = useCallback(() => { void chat.retry(); }, [chat.retry]);
  const retryContents = useCallback(() => { void chat.retryContents(); }, [chat.retryContents]);
  const toggleEmoji = useCallback(() => setEmojiVisible(value => !value), []);
  const insertEmoji = useCallback((emoji: string) => {
    chat.setDraft(chat.draft + emoji);
    setEmojiVisible(false);
    inputRef.current?.focus();
  }, [chat.draft, chat.setDraft]);
  const focus = useCallback(() => setInputFocused(true), []);
  const blur = useCallback(() => setInputFocused(false), []);
  return { ...chat, ...media, listRef, inputRef, canSend, emojiVisible, inputFocused, screenFocused, visibleIds, autoplayMessageId, viewabilityConfig, onViewableItemsChanged, send, retry, retryContents, toggleEmoji, insertEmoji, focus, blur, scrollToLatest };
}
