import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import type { Audio } from 'expo-av';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useHealthConsultation } from '@/features/consultation/hooks/useHealthConsultation';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { discardVoiceRecording, removeVoiceFile, startVoiceRecording, stopVoiceRecording, transcribeVoice, voiceDurationLimit } from '@/features/consultation/services/consultationMediaService';

type VoiceState = 'idle' | 'starting' | 'recording' | 'transcribing';
export function useConsultationMedia() {
  const chat = useHealthConsultation();
  const { user } = useAuth();
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [seconds, setSeconds] = useState(0);
  const [mediaError, setMediaError] = useState('');
  const [mediaNotice, setMediaNotice] = useState('');
  const recorder = useRef<Audio.Recording | null>(null);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  const version = useRef(0);
  const locked = useRef(false);
  const chatRef = useRef(chat);
  chatRef.current = chat;
  const stopRef = useRef<() => Promise<void>>(async () => undefined);

  const cancelMedia = useCallback(() => {
    version.current += 1;
    controller.current?.abort();
    controller.current = null;
    const active = recorder.current;
    recorder.current = null;
    if (active) void discardVoiceRecording(active);
    locked.current = false;
    if (mounted.current) {
      setVoiceState('idle'); setSeconds(0); setMediaError(''); setMediaNotice('');
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; cancelMedia(); };
  }, [cancelMedia]);
  useFocusEffect(useCallback(() => () => cancelMedia(), [cancelMedia]));
  useEffect(() => { cancelMedia(); }, [user?.id, cancelMedia]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      // Permission dialogs can temporarily deactivate the app; wait until recording starts.
      if (state !== 'active' && (recorder.current || controller.current)) cancelMedia();
    });
    return () => sub.remove();
  }, [cancelMedia]);

  const stopVoice = useCallback(async () => {
    const active = recorder.current;
    if (!active) return;
    recorder.current = null;
    const current = version.current;
    const abort = new AbortController();
    controller.current = abort;
    setVoiceState('transcribing');
    const timeout = setTimeout(() => abort.abort(), 55000);
    let uri: string | null = null;
    try {
      uri = await stopVoiceRecording(active);
      if (current !== version.current || !mounted.current) return;
      const text = await transcribeVoice(uri, abort.signal);
      if (current !== version.current || !mounted.current) return;
      const previous = chatRef.current.draft;
      const combined = [previous.trim(), text].filter(Boolean).join(' ');
      chatRef.current.setDraft(combined);
      setMediaNotice(combined.length > 2000 ? '음성이 입력되었습니다. 2,000자 제한으로 일부 내용이 잘렸습니다. 전송 전에 확인해 주세요.' : '음성이 입력되었습니다. 내용을 확인한 뒤 보내 주세요.');
    } catch (reason) {
      if (mounted.current && current === version.current) setMediaError(abort.signal.aborted ? '음성 변환이 지연되고 있습니다. 다시 녹음해 주세요.' : getErrorMessage(reason));
    } finally {
      clearTimeout(timeout);
      await removeVoiceFile(uri || active.getURI());
      if (mounted.current && current === version.current) {
        controller.current = null; locked.current = false; setVoiceState('idle'); setSeconds(0);
      }
    }
  }, []);
  useEffect(() => { stopRef.current = stopVoice; }, [stopVoice]);
  useEffect(() => {
    if (voiceState !== 'recording') return;
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - start) / 1000);
      setSeconds(Math.min(elapsed, voiceDurationLimit));
      if (elapsed >= voiceDurationLimit) void stopRef.current();
    }, 250);
    return () => clearInterval(timer);
  }, [voiceState]);

  const toggleVoice = useCallback(async () => {
    if (recorder.current) { await stopVoice(); return; }
    if (locked.current || chatRef.current.busy) return;
    locked.current = true;
    const current = ++version.current;
    setMediaError(''); setMediaNotice(''); setVoiceState('starting'); setSeconds(0);
    try {
      const active = await startVoiceRecording();
      if (!mounted.current || current !== version.current) { await discardVoiceRecording(active); return; }
      recorder.current = active;
      setVoiceState('recording');
    } catch (reason) {
      if (mounted.current && current === version.current) {
        locked.current = false; setVoiceState('idle');
        setMediaError(`마이크를 시작하지 못했습니다. 권한과 브라우저의 마이크 허용 설정을 확인해 주세요. ${getErrorMessage(reason)}`);
      }
    }
  }, [stopVoice]);

  const clearMediaFeedback = useCallback(() => { setMediaError(''); setMediaNotice(''); }, []);
  return { voiceState, seconds, mediaError, mediaNotice, mediaBusy: voiceState !== 'idle', toggleVoice, cancelMedia, clearMediaFeedback };
}
