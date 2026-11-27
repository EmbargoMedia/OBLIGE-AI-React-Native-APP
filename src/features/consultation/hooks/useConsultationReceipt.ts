import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getPayment, getReceiptDownload, canDownloadReceipt, type ConsultationPayment } from '@/features/consultation/services/consultationBillingService';
import { saveNativeReceipt } from '@/features/consultation/services/receiptFileService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useConsultationReceipt() {
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const [payment, setPayment] = useState<ConsultationPayment | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const mounted = useRef(true);
  const lock = useRef(false);
  const version = useRef(0);
  const current = useRef({ userId: user?.id, id }); current.current = { userId: user?.id, id };
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; version.current += 1; }; }, []);
  const reload = useCallback(async () => {
    const userId = user?.id;
    const request = ++version.current;
    setPayment(null); setNotice(''); setError(''); setLoading(true);
    if (!userId || !id) { setLoading(false); return; }
    try {
      const data = await getPayment(userId, id);
      if (mounted.current && request === version.current) setPayment(data);
    } catch (reason) { if (mounted.current && request === version.current) setError(getErrorMessage(reason)); }
    finally { if (mounted.current && request === version.current) setLoading(false); }
  }, [user?.id, id]);
  useEffect(() => { void reload(); }, [reload]);
  const savePdf = useCallback(async () => {
    if (lock.current || !user || !id || !payment || !canDownloadReceipt(payment)) return;
    const userId = user.id;
    lock.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const file = await getReceiptDownload(userId, id);
      if (!mounted.current || current.current.userId !== userId || current.current.id !== id) return;
      if (Platform.OS === 'web') {
        await Linking.openURL(file.url);
        if (mounted.current) setNotice('PDF 다운로드를 요청했습니다. 브라우저의 다운로드 목록을 확인해 주세요.');
      } else {
        const result = await saveNativeReceipt(file.url, file.filename);
        if (mounted.current && current.current.userId === userId && current.current.id === id) setNotice(result === 'saved' ? '선택한 폴더에 PDF 영수증을 저장했습니다.' : result === 'cancelled' ? '저장을 취소했습니다.' : '공유 메뉴에서 “파일에 저장”을 선택해 주세요. 저장 여부는 파일 앱에서 확인할 수 있습니다.');
      }
    } catch (reason) { if (mounted.current && current.current.userId === userId && current.current.id === id) setError(getErrorMessage(reason)); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, [user, id, payment]);
  const back = useCallback(() => router.navigate('/(tabs)/consultation-payments'), [router]);
  const visible = payment?.user_id === user?.id && payment?.id === id ? payment : null;
  return { payment: visible, connected: Boolean(user), loading, busy, error, notice, reload, savePdf, back, receiptReady: Boolean(visible && canDownloadReceipt(visible)) };
}
