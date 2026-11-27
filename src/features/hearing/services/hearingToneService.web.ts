import { Asset } from 'expo-asset';
import { getHearingToneAsset } from '@/features/hearing/constants/hearingAudioAssets';
import type { ToneOutput } from '@/features/hearing/constants/hearingTest';
import { assertSupportedTone, getHearingToneGain, toneDurationSeconds } from '@/features/hearing/services/hearingToneWavService';

let current: { context: AudioContext; cancel: () => void } | null = null;
let generation = 0;
const webAssetByteCache = new Map<string, ArrayBuffer>();

async function loadBundledWebAudioBytes(frequency: number, level: number): Promise<ArrayBuffer | null> {
  const moduleAsset = getHearingToneAsset(frequency, level);
  if (moduleAsset == null) return null;

  const key = `${frequency}-${level}`;
  const cached = webAssetByteCache.get(key);
  if (cached) return cached;

  const asset = Asset.fromModule(moduleAsset);
  const url = asset.localUri || asset.uri;
  if (!url) throw new Error('앱 내장 소리 파일을 찾을 수 없습니다.');

  const response = await fetch(url);
  if (!response.ok) throw new Error('앱 내장 소리 파일을 불러오지 못했습니다.');
  const buffer = await response.arrayBuffer();
  webAssetByteCache.set(key, buffer);
  return buffer;
}

export async function stopHearingTone(): Promise<void> {
  generation += 1; const job = current; current = null;
  if (job) { job.cancel(); await job.context.close().catch(() => undefined); }
}

export async function playHearingTone(frequency: number, level: number, ear: ToneOutput): Promise<boolean> {
  assertSupportedTone(frequency, level);
  // Browser APIs are only accessed following the user's play action, never during SSR.
  if (typeof window === 'undefined') return false;
  const AudioConstructor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioConstructor) throw new Error('이 브라우저는 소리 테스트를 지원하지 않습니다. 다른 브라우저나 모바일 앱을 이용해 주세요.');

  // Create and resume inside the user gesture before awaiting other jobs.
  const context = new AudioConstructor();
  const resume = context.resume();
  void resume.catch(() => undefined);

  const stopping = stopHearingTone(); const revision = generation; await stopping;
  if (revision !== generation) { await context.close().catch(() => undefined); return false; }

  let resolveFinished: (completed: boolean) => void = () => undefined;
  const finished = new Promise<boolean>(resolve => { resolveFinished = resolve; });
  let timer: ReturnType<typeof setTimeout> | null = null;
  let settled = false;
  let clearHandlers: (() => void) | null = null;
  const finish = (completed: boolean) => { if (settled) return; settled = true; if (timer) clearTimeout(timer); resolveFinished(completed); };
  const job = { context, cancel: () => finish(false) }; current = job;

  try {
    await resume;
    if (current !== job || context.state !== 'running') return false;

    const rawBytes = await loadBundledWebAudioBytes(frequency, level);
    if (current !== job || context.state !== 'running') return false;

    context.onstatechange = () => { if (context.state !== 'running') finish(false); };
    const gain = context.createGain();
    const merger = context.createChannelMerger(2);
    const targetGain = getHearingToneGain(frequency, level);
    const start = context.currentTime + 0.02;

    if (ear === 'both') { gain.connect(merger, 0, 0); gain.connect(merger, 0, 1); }
    else gain.connect(merger, 0, ear === 'left' ? 0 : 1);
    merger.connect(context.destination);

    if (rawBytes) {
      const audioBuffer = await context.decodeAudioData(rawBytes.slice(0));
      if (current !== job || context.state !== 'running') return false;

      const playDuration = Math.min(audioBuffer.duration, toneDurationSeconds);
      const end = start + playDuration;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(targetGain, start + 0.04);
      gain.gain.setValueAtTime(targetGain, Math.max(start + 0.04, end - 0.04));
      gain.gain.linearRampToValueAtTime(0.0001, end);

      const source = context.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(gain);
      clearHandlers = () => { source.onended = null; context.onstatechange = null; };
      source.onended = () => finish(true);
      source.start(start);
      source.stop(end);
    } else {
      // Synthesized sine fallback is used only for 5000 Hz (not present in assets/audio).
      const end = start + toneDurationSeconds;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(targetGain, start + 0.05);
      gain.gain.setValueAtTime(targetGain, Math.max(start + 0.05, end - 0.05));
      gain.gain.linearRampToValueAtTime(0.0001, end);

      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.connect(gain);
      clearHandlers = () => { oscillator.onended = null; context.onstatechange = null; };
      oscillator.onended = () => finish(true);
      oscillator.start(start);
      oscillator.stop(end);
    }

    timer = setTimeout(() => finish(false), 6000);
    return await finished;
  } catch {
    throw new Error('소리를 재생하지 못했습니다. 브라우저의 소리 재생 권한과 헤드폰 연결을 확인해 주세요.');
  } finally {
    if (current === job) current = null;
    finish(false);
    clearHandlers?.();
    context.onstatechange = null;
    await context.close().catch(() => undefined);
  }
}
