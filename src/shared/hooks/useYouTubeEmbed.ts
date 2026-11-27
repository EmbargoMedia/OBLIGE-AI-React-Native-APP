import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { buildYouTubeDocument, getYouTubeBaseUrl, getYouTubeError, type YouTubeEmbedOptions, type YouTubeEmbedEvent } from '@/shared/services/youtubeEmbedService';

export interface YouTubePlayerProps extends YouTubeEmbedOptions { expanded?: boolean; title: string; onTime?: (seconds: number) => void; }
export function useYouTubeEmbed({ videoId, autoplay, startSeconds = 0, onTime }: YouTubePlayerProps) {
  const id = useId();
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const statusRef = useRef<'loading' | 'ready' | 'error'>('loading');
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const timeCallback = useRef(onTime);
  timeCallback.current = onTime;
  const channel = `${id}-${attempt}`;
  const html = useMemo(() => buildYouTubeDocument({ videoId, autoplay, startSeconds }, channel, Platform.OS !== 'web'), [videoId, autoplay, startSeconds, channel]);
  const onEvent = useCallback((input: unknown) => {
    let event: YouTubeEmbedEvent;
    try { event = (typeof input === 'string' ? JSON.parse(input) : input) as YouTubeEmbedEvent; } catch { return; }
    if (!event || event.channel !== channel) return;
    if (event.type === 'ready' || event.type === 'playing') { statusRef.current = 'ready'; setStatus('ready'); setError(''); }
    if (event.type === 'playing') setBlocked(false);
    if (event.type === 'blocked') { statusRef.current = 'ready'; setBlocked(true); setStatus('ready'); }
    if (event.type === 'error') { statusRef.current = 'error'; setStatus('error'); setError(getYouTubeError(event.value)); }
    if (event.type === 'time' && typeof event.value === 'number' && Number.isFinite(event.value)) timeCallback.current?.(Math.max(0, event.value));
  }, [channel]);
  useEffect(() => {
    statusRef.current = 'loading'; setStatus('loading'); setError(''); setBlocked(false);
    const timeout = setTimeout(() => {
      if (statusRef.current !== 'loading') return;
      statusRef.current = 'error'; setError('YouTube 연결이 지연되고 있습니다. 다시 시도해 주세요.'); setStatus('error');
    }, 20000);
    return () => clearTimeout(timeout);
  }, [html]);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const receive = (event: MessageEvent) => { if (event.source === frameRef.current?.contentWindow) onEvent(event.data); };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [onEvent]);
  const retry = useCallback(() => { statusRef.current = 'loading'; setStatus('loading'); setError(''); setAttempt(value => value + 1); }, []);
  const fail = useCallback(() => onEvent({ channel, type: 'error', value: 0 }), [channel, onEvent]);
  const openExternal = useCallback(async () => {
    try { await Linking.openURL(`https://www.youtube.com/watch?v=${videoId}`); }
    catch { setError('YouTube를 열지 못했습니다. 연결 상태를 확인해 주세요.'); setStatus('error'); }
  }, [videoId]);
  return { html, baseUrl: getYouTubeBaseUrl(), status, error, blocked, frameRef, onEvent, fail, retry, openExternal };
}
