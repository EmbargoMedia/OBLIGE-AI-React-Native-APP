import { Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { getErrorMessage, getSupabaseClient } from '@/core/supabase/supabaseClient';
import type { HealthChatImage } from '@/features/consultation/services/healthConsultationService';

export const voiceDurationLimit = 45;
export const imageBase64Limit = 1600000;

export async function chooseConsultationPhoto(): Promise<HealthChatImage | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) throw new Error('사진을 첨부하려면 사진 접근 권한을 허용해 주세요.');
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1, allowsEditing: false });
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) return null;
  const longest = Math.max(asset.width || 1, asset.height || 1);
  const actions = longest > 1280 ? [{ resize: asset.width >= asset.height ? { width: 1280 } : { height: 1280 } }] : [];
  const image = await manipulateAsync(asset.uri, actions, { format: SaveFormat.JPEG, compress: 0.75, base64: true });
  if (!image.base64 || image.base64.length > imageBase64Limit) throw new Error('사진이 너무 큽니다. 더 작은 사진을 선택해 주세요.');
  return { uri: image.uri, base64: image.base64 };
}

export async function startVoiceRecording(): Promise<Audio.Recording> {
  const permission = await Audio.requestPermissionsAsync();
  if (!permission.granted) throw new Error('음성 입력을 사용하려면 마이크 접근 권한을 허용해 주세요.');
  await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true, staysActiveInBackground: false });
  const recording = new Audio.Recording();
  try {
    await recording.prepareToRecordAsync({
      ...Audio.RecordingOptionsPresets.HIGH_QUALITY,
      android: { ...Audio.RecordingOptionsPresets.HIGH_QUALITY.android, sampleRate: 16000, numberOfChannels: 1, bitRate: 64000 },
      ios: { ...Audio.RecordingOptionsPresets.HIGH_QUALITY.ios, sampleRate: 16000, numberOfChannels: 1, bitRate: 64000 },
      web: { mimeType: 'audio/webm', bitsPerSecond: 64000 },
    });
    await recording.startAsync();
    return recording;
  } catch (reason) {
    try { await recording.stopAndUnloadAsync(); } catch { /* Preparation may have failed. */ }
    await Audio.setAudioModeAsync({ allowsRecordingIOS: false }).catch(() => undefined);
    throw reason;
  }
}

export async function stopVoiceRecording(recording: Audio.Recording): Promise<string> {
  try {
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    if (!uri) throw new Error('녹음한 음성을 찾지 못했습니다. 다시 녹음해 주세요.');
    return uri;
  } finally { await Audio.setAudioModeAsync({ allowsRecordingIOS: false }).catch(() => undefined); }
}

export async function discardVoiceRecording(recording: Audio.Recording): Promise<void> {
  try { await stopVoiceRecording(recording); } catch { /* Already stopped recordings can still be removed. */ }
  await removeVoiceFile(recording.getURI());
}

export async function removeVoiceFile(uri: string | null): Promise<void> {
  if (uri && Platform.OS !== 'web') await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('녹음 파일을 불러오지 못했습니다.'));
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.readAsDataURL(blob);
  });
}

export async function transcribeVoice(uri: string, signal: AbortSignal): Promise<string> {
  let data: string;
  let format = 'm4a';
  if (Platform.OS === 'web') {
    const response = await fetch(uri);
    if (!response.ok) throw new Error('녹음 파일을 불러오지 못했습니다.');
    const blob = await response.blob();
    if (blob.size > 1500000) throw new Error('녹음이 너무 깁니다. 45초 이내로 녹음해 주세요.');
    format = blob.type.includes('ogg') ? 'ogg' : blob.type.includes('mp4') ? 'm4a' : 'webm';
    data = await blobToBase64(blob);
  } else {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists || (info.size ?? 0) > 1500000) throw new Error('녹음 파일을 확인해 주세요. 45초 이내로 녹음할 수 있습니다.');
    data = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
  }
  if (!data || data.length > 2000000) throw new Error('녹음 파일이 너무 큽니다. 다시 녹음해 주세요.');
  if (signal.aborted) throw new Error('음성 입력이 취소되었습니다.');
  const result = await getSupabaseClient().functions.invoke('health-voice-transcription', { body: { audio: { data, format } }, signal });
  if (result.error) {
    let message = getErrorMessage(result.error);
    if (result.error instanceof FunctionsHttpError) {
      try {
        const text = await result.error.context.text();
        try { message = JSON.parse(text).error || text || message; } catch { message = text || message; }
      } catch { /* Retain the original network error. */ }
    }
    throw new Error(message);
  }
  if (typeof result.data?.text !== 'string' || !result.data.text.trim()) throw new Error('말씀을 인식하지 못했습니다. 조용한 곳에서 다시 녹음해 주세요.');
  return result.data.text.trim();
}
