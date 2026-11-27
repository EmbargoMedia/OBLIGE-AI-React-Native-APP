// Audio utility using Web Audio API with calibrated pure tone WAV audio files

let audioCtx: AudioContext | null = null;
let currentBufferSource: AudioBufferSourceNode | null = null;
let currentOsc: OscillatorNode | null = null;
let currentGain: GainNode | null = null;
let currentResolve: (() => void) | null = null;
const audioBufferCache = new Map<string, AudioBuffer>();

export async function ensureAudioContext(): Promise<AudioContext> {
  if (!audioCtx || audioCtx.state === 'closed') {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    try {
      await audioCtx.resume();
    } catch (err) {
      console.warn('[Audio] resume error:', err);
    }
  }
  return audioCtx;
}

export function getAudioContext(): AudioContext {
  if (!audioCtx || audioCtx.state === 'closed') {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export interface TonePlayOptions {
  frequency: number;
  volumeLevel: number; // supports 40, 50, 60, 70 or 1-10
  ear: 'left' | 'right' | 'both';
  durationSeconds?: number;
}

/**
 * Returns candidate URL paths for the calibrated pure tone WAV file strictly from the ISO audio folder
 */
export function getIsoAudioUrls(frequency: number, volumeLevel: number): string[] {
  let fileName = '';
  if (frequency === 3000) {
    fileName = `hearing_test_3000Hz_${volumeLevel}dB.wav`;
  } else if ([500, 1000, 2000, 4000, 8000].includes(frequency)) {
    fileName = `audiocheck.net_puretone_${frequency}_${volumeLevel}.wav`;
  }

  if (!fileName) return [];

  const rawPath = `/청각스크리닝검사_ISO기반/${fileName}`;
  const encodedPath = encodeURI(rawPath);

  return rawPath === encodedPath ? [rawPath] : [rawPath, encodedPath];
}

/**
 * Loads and decodes a WAV audio file into an AudioBuffer with memory caching
 */
async function loadAudioBuffer(urls: string[], ctx: AudioContext): Promise<AudioBuffer | null> {
  for (const url of urls) {
    const cached = audioBufferCache.get(url);
    if (cached) return cached;
  }

  for (const url of urls) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) continue;
      const arrayBuf = await resp.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuf);
      audioBufferCache.set(url, audioBuffer);
      return audioBuffer;
    } catch (err) {
      console.warn(`[audio] Failed to fetch/decode audio file from ${url}:`, err);
    }
  }
  return null;
}

/**
 * Preloads all calibrated WAV audio files in the background to ensure instantaneous playback
 */
export async function preloadAudioFiles(): Promise<void> {
  try {
    const ctx = await ensureAudioContext();
    const frequencies = [500, 1000, 2000, 3000, 4000, 8000];
    const volumes = [40, 50, 60, 70];
    for (const freq of frequencies) {
      for (const vol of volumes) {
        const urls = getIsoAudioUrls(freq, vol);
        loadAudioBuffer(urls, ctx).catch(() => {});
      }
    }
  } catch {
    // non-blocking
  }
}

/**
 * Plays calibrated audio files for sound screening test.
 * Uses the exact WAV files from public/audio (and public/청각스크리닝검사_ISO기반),
 * with smooth gain fading, volume scaling, and stereo panning (Left/Right ear).
 * Gracefully falls back to synthesized oscillator if a specific frequency has no file.
 */
export async function playPureTone(options: TonePlayOptions): Promise<void> {
  const { frequency, volumeLevel, ear, durationSeconds = 1.5 } = options;

  // Stop any active tone before starting a new one
  stopPureTone();

  // Ensure AudioContext is ready and running
  const ctx = await ensureAudioContext();

  const urls = getIsoAudioUrls(frequency, volumeLevel);

  // Map volumeLevel safely: supports 40, 50, 60, 70
  let normalizedGain = 0.12;
  if (volumeLevel >= 40) {
    if (volumeLevel === 40) normalizedGain = 0.05;
    else if (volumeLevel === 50) normalizedGain = 0.10;
    else if (volumeLevel === 60) normalizedGain = 0.18;
    else normalizedGain = 0.28; // 70
  } else {
    normalizedGain = Math.min(0.28, Math.max(0.01, (volumeLevel / 10) * 0.22));
  }

  // 1. Try loading and playing the calibrated WAV audio file
  if (urls.length > 0) {
    try {
      const buffer = await loadAudioBuffer(urls, ctx);
      if (buffer) {
        const source = ctx.createBufferSource();
        source.buffer = buffer;

        const gain = ctx.createGain();
        const startTime = ctx.currentTime + 0.03;

        let targetGain = normalizedGain;
        if (frequency === 3000) {
          targetGain = normalizedGain * 0.75;
        }

        const playDuration = Math.min(buffer.duration, durationSeconds);
        const attack = 0.04;
        const release = 0.04;
        const endTime = startTime + playDuration;

        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(targetGain, startTime + attack);
        gain.gain.setValueAtTime(targetGain, Math.max(startTime + attack, endTime - release));
        gain.gain.linearRampToValueAtTime(0.0001, endTime);

        let nodeToConnect: AudioNode = gain;
        if (typeof ctx.createStereoPanner === 'function') {
          const panner = ctx.createStereoPanner();
          const panValue = ear === 'left' ? -1 : ear === 'right' ? 1 : 0;
          panner.pan.setValueAtTime(panValue, startTime);
          gain.connect(panner);
          nodeToConnect = panner;
        }

        nodeToConnect.connect(ctx.destination);
        source.connect(gain);

        source.start(startTime);
        source.stop(endTime);

        currentBufferSource = source;
        currentGain = gain;

        return new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (!settled) {
              settled = true;
              currentResolve = null;
              resolve();
            }
          };
          currentResolve = finish;
          source.onended = finish;
          setTimeout(finish, (playDuration + 0.2) * 1000);
        });
      }
    } catch (err) {
      console.warn(`[audio] Error playing calibrated WAV file for ${frequency}Hz:`, err);
    }
  }

  // 2. Fallback: Synthesized pure tone oscillator (e.g. for 5000Hz or if file network fails)
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';

  const startTime = ctx.currentTime + 0.03;
  const attack = 0.05;
  const release = 0.05;
  const endTime = startTime + durationSeconds;

  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(normalizedGain, startTime + attack);
  gain.gain.setValueAtTime(normalizedGain, Math.max(startTime + attack, endTime - release));
  gain.gain.linearRampToValueAtTime(0.0001, endTime);

  let nodeToConnect: AudioNode = gain;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    const panValue = ear === 'left' ? -1 : ear === 'right' ? 1 : 0;
    panner.pan.setValueAtTime(panValue, startTime);
    gain.connect(panner);
    nodeToConnect = panner;
  }

  nodeToConnect.connect(ctx.destination);
  osc.connect(gain);

  osc.start(startTime);
  osc.stop(endTime);

  currentOsc = osc;
  currentGain = gain;

  return new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (!settled) {
        settled = true;
        currentResolve = null;
        resolve();
      }
    };
    currentResolve = finish;
    osc.onended = finish;
    setTimeout(finish, (durationSeconds + 0.2) * 1000);
  });
}

export function stopPureTone(): void {
  if (currentResolve) {
    try {
      currentResolve();
    } catch {
      // ignore
    }
    currentResolve = null;
  }
  if (currentGain && audioCtx) {
    try {
      const now = audioCtx.currentTime;
      currentGain.gain.cancelScheduledValues(now);
      currentGain.gain.setValueAtTime(currentGain.gain.value, now);
      currentGain.gain.linearRampToValueAtTime(0.0001, now + 0.02);
    } catch {
      // ignore
    }
  }
  if (currentBufferSource) {
    try {
      currentBufferSource.stop();
      currentBufferSource.disconnect();
    } catch {
      // already stopped
    }
    currentBufferSource = null;
  }
  if (currentOsc) {
    try {
      currentOsc.stop();
      currentOsc.disconnect();
    } catch {
      // already stopped
    }
    currentOsc = null;
  }
  if (currentGain) {
    try {
      currentGain.disconnect();
    } catch {
      // ignore
    }
    currentGain = null;
  }
}


