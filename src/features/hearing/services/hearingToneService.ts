import { Asset } from 'expo-asset';
import { Audio, InterruptionModeAndroid, InterruptionModeIOS } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { decode } from 'base64-arraybuffer';
import { getHearingToneAsset } from '@/features/hearing/constants/hearingAudioAssets';
import type { ToneOutput } from '@/features/hearing/constants/hearingTest';
import {
  assertSupportedTone,
  buildStereoWavFromAssetBytes,
  buildSynthesizedStereoToneWav,
  getHearingToneGain,
} from '@/features/hearing/services/hearingToneWavService';

interface ToneJob { sound: Audio.Sound; cancel: () => void; }
let current: ToneJob | null = null;
let generation = 0;
const assetBufferCache = new Map<string, ArrayBuffer>();

async function loadBundledAssetWav(frequency: number, level: number): Promise<ArrayBuffer | null> {
  const moduleAsset = getHearingToneAsset(frequency, level);
  if (moduleAsset == null) return null;

  const key = `${frequency}-${level}`;
  const cached = assetBufferCache.get(key);
  if (cached) return cached;

  const asset = Asset.fromModule(moduleAsset);
  if (!asset.localUri) await asset.downloadAsync();
  const uri = asset.localUri || asset.uri;
  if (!uri) throw new Error('앱 내장 소리 파일을 불러올 수 없습니다.');

  const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  const bytes = decode(base64);
  assetBufferCache.set(key, bytes);
  return bytes;
}

export async function stopHearingTone(): Promise<void> {
  generation += 1; const job = current; current = null;
  if (job) { job.cancel(); job.sound.setOnPlaybackStatusUpdate(null); await job.sound.unloadAsync().catch(() => undefined); }
}

export async function playHearingTone(frequency: number, level: number, ear: ToneOutput): Promise<boolean> {
  assertSupportedTone(frequency, level);
  const stopping = stopHearingTone(); const revision = generation; await stopping;
  if (revision !== generation) return false;
  const sound = new Audio.Sound(); let path: string | null = null;
  let resolveFinished: (completed: boolean) => void = () => undefined;
  let rejectFinished: (reason: Error) => void = () => undefined;
  const finished = new Promise<boolean>((resolve, reject) => { resolveFinished = resolve; rejectFinished = reject; });
  void finished.catch(() => undefined);
  let settled = false; let started = false; let timer: ReturnType<typeof setTimeout> | null = null;
  const finish = (completed: boolean) => { if (settled) return; settled = true; if (timer) clearTimeout(timer); resolveFinished(completed); };
  const job: ToneJob = { sound, cancel: () => finish(false) }; current = job;
  sound.setOnPlaybackStatusUpdate(status => {
    if (!status.isLoaded && status.error) {
      if (!settled) { settled = true; if (timer) clearTimeout(timer); rejectFinished(new Error('소리 재생에 실패했습니다. 오디오 출력을 확인해 주세요.')); }
    } else if (status.isLoaded && status.didJustFinish) finish(true);
    else if (status.isLoaded && status.isPlaying) started = true;
    else if (started && status.isLoaded && !status.isPlaying) finish(false);
  });

  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false, interruptionModeIOS: InterruptionModeIOS.DoNotMix, interruptionModeAndroid: InterruptionModeAndroid.DoNotMix, shouldDuckAndroid: false, playThroughEarpieceAndroid: false });
    if (revision !== generation) return false;
    if (!FileSystem.cacheDirectory) throw new Error('소리 테스트의 임시 재생 공간을 사용할 수 없습니다.');

    const assetBytes = await loadBundledAssetWav(frequency, level);
    if (revision !== generation) return false;
    const stereoBase64 = assetBytes ? buildStereoWavFromAssetBytes(assetBytes, ear) : buildSynthesizedStereoToneWav(frequency, ear);
    const targetGain = getHearingToneGain(frequency, level);

    path = `${FileSystem.cacheDirectory}oblige-tone-${Date.now()}-${revision}.wav`;
    await FileSystem.writeAsStringAsync(path, stereoBase64, { encoding: FileSystem.EncodingType.Base64 });
    if (revision !== generation) return false;
    await sound.loadAsync({ uri: path, overrideFileExtensionAndroid: 'wav' }, { shouldPlay: false, volume: targetGain, isLooping: false, progressUpdateIntervalMillis: 100 });
    if (revision !== generation) return false;
    timer = setTimeout(() => finish(false), 6000);
    await sound.playAsync(); return await finished;
  } finally {
    finish(false);
    sound.setOnPlaybackStatusUpdate(null);
    await sound.unloadAsync().catch(() => undefined);
    if (path) await FileSystem.deleteAsync(path, { idempotent: true }).catch(() => undefined);
    if (current === job) current = null;
  }
}
