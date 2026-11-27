import { Platform } from 'react-native';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { decode } from 'base64-arraybuffer';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
export async function uploadAvatar(userId: string, uri: string): Promise<string> {
  const image = await manipulateAsync(uri, [{ resize: { width: 1024 } }], { compress: 0.9, format: SaveFormat.JPEG, base64: true });
  let body: Blob | ArrayBuffer;
  if (Platform.OS === 'web') {
    const response = await fetch(image.uri);
    if (!response.ok) throw new Error('선택한 사진을 불러오지 못했습니다.');
    body = await response.blob();
  } else {
    if (!image.base64) throw new Error('사진 변환에 실패했습니다. 다른 사진을 선택해 주세요.');
    body = decode(image.base64);
  }
  const size = body instanceof ArrayBuffer ? body.byteLength : body.size;
  if (size > 5 * 1024 * 1024) throw new Error('프로필 사진은 5MB 이하만 사용할 수 있습니다.');
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const supabase = getSupabaseClient();
  const { error } = await supabase.storage.from('profile-avatars').upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return supabase.storage.from('profile-avatars').getPublicUrl(path).data.publicUrl;
}
export async function removeAvatar(url: string | null, userId: string): Promise<void> {
  if (!url) return;
  const prefix = '/storage/v1/object/public/profile-avatars/';
  const path = url.split(prefix)[1]?.split('?')[0];
  if (!path || !path.startsWith(`${userId}/`)) return;
  const { error } = await getSupabaseClient().storage.from('profile-avatars').remove([decodeURIComponent(path)]);
  if (error) throw error;
}
