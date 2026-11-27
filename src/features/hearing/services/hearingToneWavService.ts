import { encode } from 'base64-arraybuffer';
import { hearingFrequencies, hearingLevels, toneAmplitudes, type ToneOutput } from '@/features/hearing/constants/hearingTest';

export const toneDurationSeconds = 1.5;

export function assertSupportedTone(frequency: number, level: number): void {
  if (!hearingFrequencies.includes(frequency) || !hearingLevels.includes(level)) {
    throw new Error('지원하지 않는 재생 단계입니다.');
  }
}

export function getHearingToneGain(frequency: number, level: number): number {
  assertSupportedTone(frequency, level);
  const base = toneAmplitudes[hearingLevels.indexOf(level)] ?? toneAmplitudes[0];
  return frequency === 3000 ? base * 0.75 : base;
}

function writeAscii(view: DataView, offset: number, value: string): void {
  for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i += 1) out += String.fromCharCode(view.getUint8(offset + i));
  return out;
}

export function decodeWavSamples(buffer: ArrayBuffer): { sampleRate: number; samples: Float32Array } {
  if (buffer.byteLength < 44) throw new Error('손상된 오디오 파일입니다.');
  const view = new DataView(buffer);
  if (readAscii(view, 0, 4) !== 'RIFF' || readAscii(view, 8, 4) !== 'WAVE') {
    throw new Error('지원하지 않는 오디오 형식입니다.');
  }

  let audioFormat = 0;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataSize = 0;
  let offset = 12;

  while (offset + 8 <= view.byteLength) {
    const id = readAscii(view, offset, 4);
    const size = view.getUint32(offset + 4, true);
    const body = offset + 8;
    if (body + size > view.byteLength) break;
    if (id === 'fmt ' && size >= 16) {
      audioFormat = view.getUint16(body, true);
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
    } else if (id === 'data') {
      dataOffset = body;
      dataSize = size;
      break;
    }
    offset = body + size + (size % 2);
  }

  if (dataOffset < 0 || channels < 1 || sampleRate <= 0 || ![8, 16, 32].includes(bitsPerSample)) {
    throw new Error('해석할 수 없는 WAV 오디오 데이터입니다.');
  }
  const bytesPerSample = bitsPerSample / 8;
  const frameSize = channels * bytesPerSample;
  const frames = Math.floor(dataSize / frameSize);
  const samples = new Float32Array(frames);

  for (let i = 0; i < frames; i += 1) {
    let sum = 0;
    for (let ch = 0; ch < channels; ch += 1) {
      const pos = dataOffset + i * frameSize + ch * bytesPerSample;
      if (bitsPerSample === 32 && audioFormat === 3) sum += view.getFloat32(pos, true);
      else if (bitsPerSample === 32 && audioFormat === 1) sum += view.getInt32(pos, true) / 2147483648;
      else if (bitsPerSample === 16 && audioFormat === 1) sum += view.getInt16(pos, true) / 32768;
      else if (bitsPerSample === 8 && audioFormat === 1) sum += (view.getUint8(pos) - 128) / 128;
      else throw new Error('지원하지 않는 WAV 인코딩입니다.');
    }
    samples[i] = sum / channels;
  }

  return { sampleRate, samples };
}

export function encodeStereoWav(
  sampleRate: number,
  samples: Float32Array,
  ear: ToneOutput,
  fadeSeconds = 0.04,
  maxDurationSeconds = toneDurationSeconds,
): string {
  const frames = Math.min(samples.length, Math.max(1, Math.round(sampleRate * maxDurationSeconds)));
  const fadeFrames = Math.max(1, Math.round(sampleRate * fadeSeconds));
  const buffer = new ArrayBuffer(44 + frames * 4);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, buffer.byteLength - 8, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, frames * 4, true);

  for (let i = 0; i < frames; i += 1) {
    const fade = Math.max(0, Math.min(1, i / fadeFrames, (frames - 1 - i) / fadeFrames));
    const clipped = Math.max(-1, Math.min(1, samples[i] * fade));
    const pcm = Math.round(clipped * 32767);
    view.setInt16(44 + i * 4, ear === 'left' || ear === 'both' ? pcm : 0, true);
    view.setInt16(46 + i * 4, ear === 'right' || ear === 'both' ? pcm : 0, true);
  }

  return encode(buffer);
}

export function buildStereoWavFromAssetBytes(assetBuffer: ArrayBuffer, ear: ToneOutput): string {
  const { sampleRate, samples } = decodeWavSamples(assetBuffer);
  return encodeStereoWav(sampleRate, samples, ear, 0.04, toneDurationSeconds);
}

export function buildSynthesizedStereoToneWav(frequency: number, ear: ToneOutput): string {
  const sampleRate = 44100;
  const frames = Math.round(sampleRate * toneDurationSeconds);
  const samples = new Float32Array(frames);
  for (let i = 0; i < frames; i += 1) {
    samples[i] = Math.sin((2 * Math.PI * frequency * i) / sampleRate);
  }
  return encodeStereoWav(sampleRate, samples, ear, 0.05, toneDurationSeconds);
}
