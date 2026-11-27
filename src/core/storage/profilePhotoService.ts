import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { copyProfilePhotoToStorage, removeProfilePhotoFile } from '@/core/storage/profilePhotoFiles';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { uploadAvatar, removeAvatar } from '@/core/storage/avatarService';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
const draftKey = 'oblige.profile-photo.draft.v1';
const pendingKey = 'oblige.profile-photo.signup.v1';
interface PendingPhoto { userId: string; uri: string; createdAt: number; }
const uploads = new Map<string, Promise<void>>();
export async function getProfilePhotoDraft(): Promise<string | null> { return AsyncStorage.getItem(draftKey); }
export async function persistProfilePhoto(uri: string): Promise<string> {
  const image = await manipulateAsync(uri, [{ resize: { width: 512 } }], { compress: 0.8, format: SaveFormat.JPEG, base64: Platform.OS === 'web' });
  if (Platform.OS === 'web') {
    if (!image.base64) throw new Error('사진을 저장하지 못했습니다. 다시 선택해 주세요.');
    return `data:image/jpeg;base64,${image.base64}`;
  }
  return copyProfilePhotoToStorage(image.uri);
}
async function removeLocalPhoto(uri: string | null): Promise<void> {
  if (uri) await removeProfilePhotoFile(uri);
}
export async function saveProfilePhotoDraft(uri: string | null): Promise<void> {
  const old = await getProfilePhotoDraft();
  if (uri) await AsyncStorage.setItem(draftKey, uri); else await AsyncStorage.removeItem(draftKey);
  if (old && old !== uri) await removeLocalPhoto(old).catch(() => undefined);
}
export async function clearAccountSignupPhoto(userId: string): Promise<void> {
  await uploads.get(userId)?.catch(() => undefined);
  const raw = await AsyncStorage.getItem(pendingKey);
  if (!raw) return;
  let pending: PendingPhoto;
  try { pending = JSON.parse(raw); } catch { return; }
  if (pending.userId !== userId) return;
  await AsyncStorage.removeItem(pendingKey);
  await removeLocalPhoto(pending.uri);
}
export async function queueSignupPhoto(userId: string, uri: string): Promise<void> {
  // A separate local copy survives draft changes while waiting for email verification.
  const stableUri = await persistProfilePhoto(uri);
  await AsyncStorage.setItem(pendingKey, JSON.stringify({ userId, uri: stableUri, createdAt: Date.now() }));
}
export async function completeSignupPhoto(userId: string): Promise<void> {
  const running = uploads.get(userId);
  if (running) return running;
  const operation = (async () => {
    const raw = await AsyncStorage.getItem(pendingKey);
    if (!raw) return;
    let pending: PendingPhoto;
    try { pending = JSON.parse(raw); } catch { await AsyncStorage.removeItem(pendingKey); return; }
    if (Date.now() - pending.createdAt > 30 * 24 * 60 * 60 * 1000) { await AsyncStorage.removeItem(pendingKey); await removeLocalPhoto(pending.uri); return; }
    if (pending.userId !== userId || !pending.uri) return;
    const supabase = getSupabaseClient();
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (sessionData.session?.user.id !== userId) return;
    const { data: profile, error: profileError } = await supabase.from('user_profiles').select('avatar_url').eq('id', userId).single();
    if (profileError) throw profileError;
    // Preserve a photo already saved on another device or through account settings.
    if (!profile.avatar_url) {
      const url = await uploadAvatar(userId, pending.uri);
      const { error } = await supabase.from('user_profiles').update({ avatar_url: url }).eq('id', userId);
      if (error) { await removeAvatar(url, userId).catch(() => undefined); throw error; }
    }
    if (await AsyncStorage.getItem(pendingKey) === raw) await AsyncStorage.removeItem(pendingKey);
    await removeLocalPhoto(pending.uri).catch(() => undefined);
  })();
  uploads.set(userId, operation);
  try { await operation; } finally { uploads.delete(userId); }
}
