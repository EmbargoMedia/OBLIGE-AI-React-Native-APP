import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Keyboard } from 'react-native';
import { useExpertDetail } from '@/features/consultation/hooks/useExpertDetail';
import { useConsultationPreview } from '@/features/consultation/hooks/useConsultationPreview';
import { consultationDefaults, type ConsultationMode } from '@/features/consultation/constants/consultation';
import { createConsultationPreviewDraft, parseConsultationPreviewMinutes } from '@/features/consultation/services/consultationPreviewService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';

export function useExpertSessionScreen(mode: ConsultationMode) {
  const detail = useExpertDetail();
  const preview = useConsultationPreview();
  const router = useRouter();
  const params = useLocalSearchParams<{ minutes?: string }>();
  const [messageError, setMessageError] = useState('');
  useEffect(() => { setMessageError(''); }, [detail.id]);
  const initialMinutes = parseConsultationPreviewMinutes(typeof params.minutes === 'string' ? params.minutes : undefined, detail.preferences?.preferred_minutes ?? consultationDefaults.preferred_minutes);
  const draft = useMemo(() => preview.drafts[detail.id] ?? createConsultationPreviewDraft(initialMinutes), [preview.drafts, detail.id, initialMinutes]);
  const rate = mode === 'chat' ? detail.chatRate : detail.videoRate;
  const amount = rate === null ? null : rate * draft.minutes;
  const openProfile = useCallback(() => { Keyboard.dismiss(); router.navigate({ pathname: '/(tabs)/expert', params: { id: detail.id } }); }, [router, detail.id]);
  const openPreparation = useCallback(() => { Keyboard.dismiss(); router.navigate({ pathname: '/(tabs)/expert-checkout', params: { id: detail.id, mode } }); }, [router, detail.id, mode]);
  const openChat = useCallback(() => { Keyboard.dismiss(); router.push({ pathname: '/(tabs)/expert-chat', params: { id: detail.id, minutes: String(draft.minutes) } }); }, [router, detail.id, draft.minutes]);
  const openVideoSettings = useCallback(() => { Keyboard.dismiss(); router.navigate({ pathname: '/(tabs)/expert-video-settings', params: { id: detail.id, minutes: String(draft.minutes) } }); }, [router, detail.id, draft.minutes]);
  const openVideoReview = useCallback(() => { Keyboard.dismiss(); router.navigate({ pathname: '/(tabs)/expert-video-review', params: { id: detail.id, minutes: String(draft.minutes) } }); }, [router, detail.id, draft.minutes]);
  const openVideo = useCallback(() => { Keyboard.dismiss(); router.navigate({ pathname: '/(tabs)/expert-video', params: { id: detail.id, minutes: String(draft.minutes) } }); }, [router, detail.id, draft.minutes]);
  const changeMinutes = useCallback((value: string) => preview.updateDraft(detail.id, { minutes: parseConsultationPreviewMinutes(value, draft.minutes) }, initialMinutes), [preview.updateDraft, detail.id, draft.minutes, initialMinutes]);
  const changeChatText = useCallback((chatText: string) => { preview.updateDraft(detail.id, { chatText }, initialMinutes); setMessageError(''); }, [preview.updateDraft, detail.id, initialMinutes]);
  const addMessage = useCallback(() => {
    try { preview.addMessage(detail.id, initialMinutes); setMessageError(''); }
    catch (reason) { setMessageError(getErrorMessage(reason)); }
  }, [preview.addMessage, detail.id, initialMinutes]);
  const clearMessages = useCallback(() => { preview.clearMessages(detail.id, initialMinutes); setMessageError(''); }, [preview.clearMessages, detail.id, initialMinutes]);
  const changePurpose = useCallback((videoPurpose: string) => preview.updateDraft(detail.id, { videoPurpose }, initialMinutes), [preview.updateDraft, detail.id, initialMinutes]);
  const toggleMicrophone = useCallback(() => preview.updateDraft(detail.id, { microphonePreferred: !draft.microphonePreferred }, initialMinutes), [preview.updateDraft, detail.id, draft.microphonePreferred, initialMinutes]);
  const toggleCamera = useCallback(() => preview.updateDraft(detail.id, { cameraPreferred: !draft.cameraPreferred }, initialMinutes), [preview.updateDraft, detail.id, draft.cameraPreferred, initialMinutes]);
  return { ...detail, mode, draft, rate, amount, back: mode === 'chat' ? openPreparation : openVideoReview, openProfile, openPreparation, openChat, openVideoSettings, openVideoReview, openVideo, changeMinutes, changeChatText, addMessage, clearMessages, messageError, changePurpose, toggleMicrophone, toggleCamera };
}
