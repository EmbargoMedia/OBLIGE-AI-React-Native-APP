// Expo SDK 53 exposes these APIs from the package root, not /legacy.
import * as FileSystem from 'expo-file-system';
export async function copyProfilePhotoToStorage(uri: string): Promise<string> {
  if (!FileSystem.documentDirectory) throw new Error('사진 저장 공간을 사용할 수 없습니다.');
  const folder = `${FileSystem.documentDirectory}profile-drafts/`;
  await FileSystem.makeDirectoryAsync(folder, { intermediates: true });
  const path = `${folder}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  await FileSystem.copyAsync({ from: uri, to: path });
  return path;
}
export async function removeProfilePhotoFile(uri: string): Promise<void> {
  if (!FileSystem.documentDirectory || !uri.startsWith(`${FileSystem.documentDirectory}profile-drafts/`)) return;
  await FileSystem.deleteAsync(uri, { idempotent: true });
}
