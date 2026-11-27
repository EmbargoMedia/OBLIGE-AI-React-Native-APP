import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { createWellbeingAudio, releaseWellbeingAudio, type WellbeingAudio } from '@/features/sound/services/wellbeingAudioService';
import { getWellbeingEffectiveVolume, wellbeingFadeDurationMs } from '@/features/sound/services/wellbeingTimerService';
import { openWellbeingCredits, type WellbeingTrack } from '@/features/sound/services/wellbeingService';
import { isSoundBookMusicRate } from '@/features/soundbooks/constants/soundBookReader';

interface AppliedAudioState { sound: WellbeingAudio; volume: number; shouldPlay: boolean; isLooping: boolean; rate: number; }
export function useWellbeingPlayback() {
  const [queue, setQueue] = useState<WellbeingTrack[]>([]);
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [minutes, setMinutesState] = useState<number | null>(20);
  const [remaining, setRemaining] = useState<number | null>(1200);
  const [repeat, setRepeat] = useState(false);
  const [volume, setVolumeState] = useState(0.35);
  const [rate, setRateState] = useState(1);
  const [finished, setFinished] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState('');
  const soundRef = useRef<WellbeingAudio | null>(null);
  const operationRef = useRef(0);
  const queueRef = useRef<WellbeingTrack[]>([]);
  const indexRef = useRef(0);
  const playingRef = useRef(false);
  const desiredPlayingRef = useRef(false);
  const bufferingRef = useRef(false);
  const loadingRef = useRef(false);
  const repeatRef = useRef(false);
  const volumeRef = useRef(0.35);
  const rateRef = useRef(1);
  const minutesRef = useRef<number | null>(20);
  const remainingMs = useRef<number | null>(1200000);
  const completedRef = useRef(false);
  const previousTick = useRef(Date.now());
  const nextRef = useRef<() => Promise<void>>(async () => undefined);
  const audioJobs = useRef<Promise<void>>(Promise.resolve());
  const appliedRef = useRef<AppliedAudioState | null>(null);
  const settingVersion = useRef(0);
  const appActive = useRef(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');

  // All gain/transport writes are serialized and read the LATEST settings at
  // execution, not the settings captured by an earlier tick or pause request.
  const syncAudio = useCallback((): Promise<void> => {
    const sound = soundRef.current;
    const operation = operationRef.current;
    if (!sound) return Promise.resolve();
    const job = audioJobs.current.catch(() => undefined).then(async () => {
      if (sound !== soundRef.current || operation !== operationRef.current) return;
      const target: AppliedAudioState = {
        sound,
        volume: Math.round(getWellbeingEffectiveVolume(volumeRef.current, remainingMs.current) * 10000) / 10000,
        shouldPlay: desiredPlayingRef.current && appActive.current && !completedRef.current,
        isLooping: repeatRef.current,
        rate: rateRef.current,
      };
      const applied = appliedRef.current;
      if (applied?.sound === sound && applied.volume === target.volume && applied.shouldPlay === target.shouldPlay && applied.isLooping === target.isLooping && applied.rate === target.rate) return;
      try {
        await sound.setStatusAsync({ volume: target.volume, shouldPlay: target.shouldPlay, isLooping: target.isLooping, rate: target.rate, shouldCorrectPitch: true });
        if (sound === soundRef.current && operation === operationRef.current) appliedRef.current = target;
      } catch (reason) {
        if (sound === soundRef.current && operation === operationRef.current) throw reason;
      }
    });
    audioJobs.current = job;
    return job;
  }, []);
  const showSyncError = useCallback(() => {
    desiredPlayingRef.current = playingRef.current;
    setIsPlaying(playingRef.current);
    setError('재생 설정을 변경하지 못했습니다. 재생·일시정지 버튼을 다시 눌러 주세요.');
  }, []);
  const resetTimer = useCallback(() => {
    remainingMs.current = minutesRef.current === null ? null : minutesRef.current * 60000;
    setRemaining(minutesRef.current === null ? null : minutesRef.current * 60);
    completedRef.current = false; setFinished(false); previousTick.current = Date.now();
  }, []);
  const settleTimer = useCallback(() => {
    const now = Date.now();
    const elapsed = Math.max(0, now - previousTick.current);
    previousTick.current = now;
    if (!appActive.current || !playingRef.current || !desiredPlayingRef.current || bufferingRef.current || loadingRef.current || completedRef.current || remainingMs.current === null) return;
    remainingMs.current = Math.max(0, remainingMs.current - elapsed);
    setRemaining(Math.ceil(remainingMs.current / 1000));
    if (remainingMs.current === 0) {
      completedRef.current = true; desiredPlayingRef.current = false;
      setFinished(true); setIsPlaying(false);
    }
    if (remainingMs.current <= wellbeingFadeDurationMs) void syncAudio().catch(showSyncError);
  }, [syncAudio, showSyncError]);

  const loadTrack = useCallback(async (nextQueue: WellbeingTrack[], nextIndex: number, resetSession: boolean, shouldPlay: boolean) => {
    if (!nextQueue.length) return;
    settleTimer();
    const safeIndex = ((nextIndex % nextQueue.length) + nextQueue.length) % nextQueue.length;
    const track = nextQueue[safeIndex];
    const operation = ++operationRef.current;
    const previous = soundRef.current;
    soundRef.current = null; appliedRef.current = null;
    queueRef.current = nextQueue; indexRef.current = safeIndex;
    setQueue(nextQueue); setIndex(safeIndex); setError(''); setPosition(0); setDuration(track.durationSeconds);
    desiredPlayingRef.current = shouldPlay && appActive.current;
    playingRef.current = false; loadingRef.current = true; bufferingRef.current = false;
    setIsPlaying(false); setIsLoading(true); setIsBuffering(false);
    if (resetSession) resetTimer();
    previousTick.current = Date.now();
    await releaseWellbeingAudio(previous);
    if (operation !== operationRef.current) return;
    try {
      // Load paused at the effective volume to avoid a full-volume burst when
      // skipping tracks during a fade or changing settings during loading.
      const sound = await createWellbeingAudio(track.uri, getWellbeingEffectiveVolume(volumeRef.current, remainingMs.current), repeatRef.current, status => {
        if (operation !== operationRef.current) return;
        if (!status.isLoaded) {
          if (status.error) {
            const failed = soundRef.current; soundRef.current = null;
            ++operationRef.current; loadingRef.current = false; playingRef.current = false; desiredPlayingRef.current = false;
            setError('음원을 불러오지 못했습니다. 재생 버튼을 눌러 다시 시도해 주세요.');
            setIsPlaying(false); setIsLoading(false); setIsBuffering(false);
            void releaseWellbeingAudio(failed);
          }
          return;
        }
        const applied = appliedRef.current;
        if (!loadingRef.current && !status.isBuffering && !status.didJustFinish && applied?.sound === soundRef.current && applied.shouldPlay !== status.isPlaying) {
          // Native interruptions are real pauses. Invalidate the cached status so
          // the next user play action reconciles transport instead of skipping it.
          appliedRef.current = null;
          if (!status.isPlaying) desiredPlayingRef.current = false;
        }
        playingRef.current = status.isPlaying; bufferingRef.current = status.isBuffering;
        setIsPlaying(status.isPlaying && desiredPlayingRef.current); setIsBuffering(status.isBuffering);
        setPosition(status.positionMillis / 1000);
        setDuration((status.durationMillis ?? track.durationSeconds * 1000) / 1000);
        if (status.didJustFinish && !status.isLooping && !completedRef.current && desiredPlayingRef.current && !loadingRef.current) void nextRef.current();
      });
      if (operation !== operationRef.current) { await releaseWellbeingAudio(sound); return; }
      soundRef.current = sound;
      await syncAudio();
    } catch {
      if (operation !== operationRef.current) return;
      const failed = soundRef.current; soundRef.current = null;
      await releaseWellbeingAudio(failed);
      if (operation !== operationRef.current) return;
      playingRef.current = false; desiredPlayingRef.current = false;
      setIsPlaying(false); setIsBuffering(false);
      setError('음악을 재생하지 못했습니다. 네트워크를 확인하고 재생 버튼을 다시 눌러 주세요.');
    } finally {
      if (operation === operationRef.current) { loadingRef.current = false; previousTick.current = Date.now(); setIsLoading(false); }
    }
  }, [settleTimer, resetTimer, syncAudio]);
  const skip = useCallback(async (direction: number) => {
    if (loadingRef.current) return;
    const restart = completedRef.current;
    await loadTrack(queueRef.current, indexRef.current + direction, restart, restart || desiredPlayingRef.current);
  }, [loadTrack]);
  nextRef.current = () => skip(1);
  const playQueue = useCallback(async (tracks: WellbeingTrack[], startIndex = 0) => { setExpanded(true); await loadTrack(tracks, startIndex, true, true); }, [loadTrack]);
  const setMinutes = useCallback((next: number | null) => {
    if (next !== null && (!Number.isFinite(next) || next <= 0)) return;
    settleTimer(); ++settingVersion.current;
    minutesRef.current = next; setMinutesState(next); resetTimer();
    // Cancelling or changing the timer cancels the previous fade immediately,
    // even when paused; the selected base volume remains unchanged.
    void syncAudio().catch(showSyncError);
  }, [settleTimer, resetTimer, syncAudio, showSyncError]);
  const togglePlayback = useCallback(async () => {
    if (loadingRef.current || !queueRef.current.length) return;
    settleTimer(); setError('');
    if (!soundRef.current) { await loadTrack(queueRef.current, indexRef.current, true, true); return; }
    if (desiredPlayingRef.current) desiredPlayingRef.current = false;
    else {
      if (completedRef.current) resetTimer();
      desiredPlayingRef.current = appActive.current;
    }
    previousTick.current = Date.now();
    try { await syncAudio(); } catch { showSyncError(); }
  }, [settleTimer, loadTrack, resetTimer, syncAudio, showSyncError]);
  const toggleRepeat = useCallback(async () => {
    const previous = repeatRef.current;
    const version = ++settingVersion.current;
    repeatRef.current = !previous; setRepeat(!previous);
    try { await syncAudio(); }
    catch { if (version === settingVersion.current) { repeatRef.current = previous; setRepeat(previous); } setError('반복 재생 설정을 변경하지 못했습니다.'); }
  }, [syncAudio]);
  const setVolume = useCallback(async (next: number) => {
    if (!Number.isFinite(next)) return;
    settleTimer();
    const safe = Math.max(0, Math.min(0.5, next));
    const previous = volumeRef.current;
    const version = ++settingVersion.current;
    volumeRef.current = safe; setVolumeState(safe);
    try { await syncAudio(); }
    catch { if (version === settingVersion.current) { volumeRef.current = previous; setVolumeState(previous); } setError('음량을 변경하지 못했습니다. 다시 눌러 주세요.'); }
  }, [settleTimer, syncAudio]);
  const setRate = useCallback(async (next: number) => {
    if (!isSoundBookMusicRate(next)) return;
    const previous = rateRef.current;
    const version = ++settingVersion.current;
    rateRef.current = next; setRateState(next);
    try { await syncAudio(); }
    catch {
      if (version === settingVersion.current) { rateRef.current = previous; setRateState(previous); }
      setError('재생 속도를 변경하지 못했습니다. 다시 시도해 주세요.');
    }
  }, [syncAudio]);
  const openCredits = useCallback(async (kind: 'source' | 'license') => {
    try { await openWellbeingCredits(kind); } catch { setError('음원 출처를 열지 못했습니다. 네트워크 연결을 확인해 주세요.'); }
  }, []);
  useEffect(() => { previousTick.current = Date.now(); const timer = setInterval(settleTimer, 250); return () => clearInterval(timer); }, [settleTimer]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      settleTimer(); appActive.current = state === 'active'; previousTick.current = Date.now();
      if (!appActive.current) { desiredPlayingRef.current = false; void syncAudio().catch(showSyncError); }
      else appliedRef.current = null;
    });
    return () => { subscription.remove(); ++operationRef.current; desiredPlayingRef.current = false; void releaseWellbeingAudio(soundRef.current); soundRef.current = null; };
  }, [settleTimer, syncAudio, showSyncError]);
  const openPlayer = useCallback(() => setExpanded(true), []);
  const closePlayer = useCallback(() => setExpanded(false), []);
  return { track: queue[index] ?? null, queue, index, isPlaying, isLoading, isBuffering, position, duration, minutes, remaining, repeat, volume, rate, finished, expanded, error, playQueue, togglePlayback, skip, setMinutes, toggleRepeat, setVolume, setRate, openPlayer, closePlayer, openCredits };
}
export type WellbeingPlaybackValue = ReturnType<typeof useWellbeingPlayback>;
