import { Platform } from 'react-native';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { decode } from 'base64-arraybuffer';
import { communityPostLimits } from '@/features/community/constants/community';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';

const bucket = 'community-post-images';
export function communityPostImageUrl(path?: string | null): string | undefined {
  if (!path || !/^[0-9a-f-]{36}\/[a-zA-Z0-9-]+\.jpg$/.test(path)) return undefined;
  return getSupabaseClient().storage.from(bucket).getPublicUrl(path).data.publicUrl;
}
export async function uploadCommunityPostImage(userId: string, uri: string): Promise<string> {
  const image = await manipulateAsync(uri, [{ resize: { width: communityPostLimits.imageWidth } }], { compress: 0.82, format: SaveFormat.JPEG, base64: Platform.OS !== 'web' });
  let body: Blob | ArrayBuffer;
  if (Platform.OS === 'web') {
    const response = await fetch(image.uri);
    if (!response.ok) throw new Error('선택한 이미지를 불러오지 못했습니다. 다른 사진을 선택해 주세요.');
    body = await response.blob();
  } else {
    if (!image.base64) throw new Error('이미지 변환에 실패했습니다. 다른 사진을 선택해 주세요.');
    body = decode(image.base64);
  }
  const size = body instanceof ArrayBuffer ? body.byteLength : body.size;
  if (size > communityPostLimits.imageBytes) throw new Error('변환된 이미지가 5MB를 초과합니다. 더 작은 사진을 선택해 주세요.');
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  const { error } = await getSupabaseClient().storage.from(bucket).upload(path, body, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return path;
}
export async function removeCommunityPostImage(path: string, userId: string): Promise<void> {
  if (!path.startsWith(`${userId}/`) || !/^[0-9a-f-]{36}\/[a-zA-Z0-9-]+\.jpg$/.test(path)) return;
  const { error } = await getSupabaseClient().storage.from(bucket).remove([path]);
  if (error) throw error;
}
