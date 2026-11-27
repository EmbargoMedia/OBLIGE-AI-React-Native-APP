import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useCognition } from '@/features/cognition/hooks/useCognition';
import { useWellness } from '@/features/wellness/hooks/useWellness';
import { useAlert } from '@/shared/hooks/useAlert';
export function useCognitionScreen() {
  const activity = useCognition(); const wellness = useWellness(); const router = useRouter(); const { showAlert } = useAlert();
  const currentOwner = useRef(wellness.userId); currentOwner.current = wellness.userId;
  const [agreed, setAgreed] = useState(false); const [drawing, setDrawing] = useState(false);
  useEffect(() => { setAgreed(false); }, [wellness.userId, activity.result?.key]);
  useEffect(() => { setDrawing(false); }, [activity.step]);
  const saved = Boolean(activity.result && wellness.screenings.some(item => item.client_record_key === activity.result?.key));
  const permitted = wellness.preferences.health_storage_consent;
  const save = useCallback(async () => {
    if (!activity.result || wellness.busy || wellness.loading || saved) return;
    if (!wellness.connected) { showAlert({ title: '계정 저장 안내', message: '검사와 결과 확인은 로그인 없이 가능합니다. 비공개 서버 저장에는 로그인과 별도 저장 동의가 필요합니다. 현재 결과는 자동 저장되지 않았습니다.' }); return; }
    if (!permitted && !agreed) return;
    const owner = wellness.userId;
    if (!permitted && !await wellness.updatePreferences({ health_storage_consent: true })) return;
    if (!owner || currentOwner.current !== owner) return;
    await wellness.saveCognition(activity.result);
  }, [activity.result, wellness, saved, agreed, permitted, showAlert]);
  const restart = useCallback(() => showAlert({ title: '새 인지 활동 시작', message: '현재 임시 응답과 그림을 지우고 새 단어로 시작할까요? 이전의 비공개 저장 기록은 유지됩니다.', confirmLabel: '새로 시작', cancelLabel: '취소', onConfirm: activity.start }), [activity.start, showAlert]);
  const openHistory = useCallback(() => router.push('/cognition-history'), [router]);
  return { activity, wellness, agreed, setAgreed, drawing, setDrawing, saved, permitted, save, restart, openHistory };
}
