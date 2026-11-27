import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearAccountSignupPhoto, saveProfilePhotoDraft } from '@/core/storage/profilePhotoService';
import { clearLocalAccountFiles } from '@/core/storage/accountLocalFiles';
import { withLocalDataCleanup } from '@/core/storage/localDataLifecycleService';
// Delete explicit personal-record keys only. Never use AsyncStorage.clear().
// Public Bible downloads and first-access privacy choices are not personal records.
export const withdrawalLocalRecordKeys = ['oblige.soundbooks.library.v1', 'oblige.care-favorites.v1', 'oblige.wellbeing.favoriteCollections.v1', 'oblige.hearing-usage.v1'];
export async function clearWithdrawalLocalData(userId: string, deleteLocalRecords: boolean): Promise<string[]> {
  const warnings: string[] = [];
  try { await clearAccountSignupPhoto(userId); } catch { warnings.push('계정에 연결된 임시 가입 사진 삭제를 완료하지 못했습니다.'); }
  if (!deleteLocalRecords) return warnings;
  try {
    await withLocalDataCleanup(async () => {
      try { await AsyncStorage.multiRemove(withdrawalLocalRecordKeys); } catch { warnings.push('일부 기기 내 서재·즐겨찾기 기록 삭제를 완료하지 못했습니다.'); }
      try { await saveProfilePhotoDraft(null); } catch { warnings.push('기기 프로필 사진 삭제를 완료하지 못했습니다.'); }
      try { await clearLocalAccountFiles(); } catch { warnings.push('일부 앱 내부 PDF·임시 사진 파일 삭제를 완료하지 못했습니다.'); }
    });
  } catch { warnings.push('진행 중인 기기 저장 작업이 있어 정리를 완료하지 못했습니다. 기기 정리를 다시 시도해 주세요.'); }
  return warnings;
}
