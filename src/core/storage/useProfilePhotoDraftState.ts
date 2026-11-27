import { useCallback, useEffect, useRef, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { isLocalDataClearing, registerLocalDataDrain, waitForLocalDataIdle } from '@/core/storage/localDataLifecycleService';
import { getProfilePhotoDraft, persistProfilePhoto, saveProfilePhotoDraft } from '@/core/storage/profilePhotoService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useProfilePhotoDraftState() {
  const { localDataVersion } = useAuth();
  const cleanupVersion = useRef(localDataVersion);
  const [uri, setUri] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(true);
  const lock = useRef(false);
  const revision = useRef(0);
  useEffect(() => {
    mounted.current = true;
    const version = revision.current;
    void getProfilePhotoDraft().then(photo => { if (mounted.current && revision.current === version) setUri(photo); }).catch(reason => { if (mounted.current) setError(getErrorMessage(reason)); });
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => registerLocalDataDrain(() => waitForLocalDataIdle(() => lock.current)), []);
  useEffect(() => {
    if (cleanupVersion.current === localDataVersion) return;
    cleanupVersion.current = localDataVersion; ++revision.current; setUri(null); setError('');
    void getProfilePhotoDraft().then(value => { if (mounted.current) setUri(value); }).catch(reason => { if (mounted.current) setError(getErrorMessage(reason)); });
  }, [localDataVersion]);
  const pick = useCallback(async () => {
    if (lock.current || isLocalDataClearing()) return;
    lock.current = true; revision.current += 1; setBusy(true); setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) throw new Error('프로필 사진을 선택하려면 사진 접근 권한을 허용해 주세요.');
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 });
      if (result.canceled || !result.assets[0]) return;
      const photo = await persistProfilePhoto(result.assets[0].uri);
      await saveProfilePhotoDraft(photo);
      if (mounted.current) setUri(photo);
    } catch (reason) { if (mounted.current) setError(getErrorMessage(reason)); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, []);
  const clear = useCallback(async () => {
    if (lock.current || isLocalDataClearing()) return;
    lock.current = true; revision.current += 1; setBusy(true); setError('');
    try { await saveProfilePhotoDraft(null); if (mounted.current) setUri(null); }
    catch (reason) { if (mounted.current) setError(getErrorMessage(reason)); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, []);
  return { uri, busy, error, pick, clear };
}
