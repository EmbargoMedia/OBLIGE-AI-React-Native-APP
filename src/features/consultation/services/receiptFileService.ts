import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
export async function saveNativeReceipt(url: string, filename: string): Promise<'saved' | 'shared' | 'cancelled'> {
  if (!FileSystem.cacheDirectory) throw new Error('영수증 저장 공간을 사용할 수 없습니다.');
  const path = `${FileSystem.cacheDirectory}${filename}`;
  try {
    const download = await FileSystem.downloadAsync(url, path);
    if (download.status !== 200) throw new Error('영수증을 내려받지 못했습니다. 다시 시도해 주세요.');
    const header = await FileSystem.readAsStringAsync(path, { encoding: FileSystem.EncodingType.Base64, position: 0, length: 5 });
    if (!header.startsWith('JVBERi0')) throw new Error('올바른 PDF 영수증이 아닙니다. 관리자에게 문의해 주세요.');
    if (Platform.OS === 'android') {
      const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permission.granted) return 'cancelled';
      const contents = await FileSystem.readAsStringAsync(path, { encoding: FileSystem.EncodingType.Base64 });
      const target = await FileSystem.StorageAccessFramework.createFileAsync(permission.directoryUri, filename, 'application/pdf');
      await FileSystem.writeAsStringAsync(target, contents, { encoding: FileSystem.EncodingType.Base64 });
      return 'saved';
    }
    if (!await Sharing.isAvailableAsync()) throw new Error('이 기기에서는 파일 저장 공유 메뉴를 사용할 수 없습니다.');
    await Sharing.shareAsync(path, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: '영수증 PDF 저장' });
    return 'shared';
  } finally { await FileSystem.deleteAsync(path, { idempotent: true }).catch(() => undefined); }
}
