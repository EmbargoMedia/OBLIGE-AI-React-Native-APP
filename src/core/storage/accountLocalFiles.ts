import * as FileSystem from 'expo-file-system';
export async function clearLocalAccountFiles(): Promise<void> {
  if (!FileSystem.documentDirectory) return;
  await Promise.all(['soundbooks/', 'profile-drafts/'].map(folder => FileSystem.deleteAsync(`${FileSystem.documentDirectory}${folder}`, { idempotent: true })));
}
