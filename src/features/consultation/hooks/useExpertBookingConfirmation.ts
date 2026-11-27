import { useCallback, useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useExpertBookingPreview } from '@/features/consultation/hooks/useExpertBookingPreview';
import { formatExpertBookingDate, formatExpertBookingTime, isExpertBookingTimeValid } from '@/features/consultation/services/expertBookingPreviewService';

type PreviewStage = 'review' | 'stripe' | 'done';
export function useExpertBookingConfirmation() {
  const preview = useExpertBookingPreview();
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';
  const selection = preview.selection?.expert.id === id ? preview.selection : null;
  const [stage, setStage] = useState<PreviewStage>('review');
  const [error, setError] = useState('');
  useEffect(() => { setStage('review'); setError(''); }, [id, Boolean(selection)]);
  const setName = useCallback((name: string) => { if (selection) preview.updateDraft(id, { name: name.slice(0, 40) }); setError(''); }, [selection, id, preview.updateDraft]);
  const edit = useCallback(() => { Keyboard.dismiss(); if (id) router.replace({ pathname: '/(tabs)/expert', params: { id } }); else router.replace('/(tabs)/experts'); }, [router, id]);
  const openStripe = useCallback(() => {
    Keyboard.dismiss();
    if (!selection?.draft.name.trim()) { setError('미리보기용 상담자 이름을 입력해 주세요.'); return; }
    if (!isExpertBookingTimeValid(selection.draft)) { setError('선택한 시간이 지났습니다. 예약 일정을 다시 선택해 주세요.'); return; }
    setError(''); setStage('stripe');
  }, [selection]);
  const backToReview = useCallback(() => { setError(''); setStage('review'); }, []);
  const finishPreview = useCallback(() => { Keyboard.dismiss(); setStage('done'); }, []);
  const browse = useCallback(() => { preview.clearSelection(); router.replace('/(tabs)/experts'); }, [preview.clearSelection, router]);
  return { selection, stage, error, setName, edit, openStripe, backToReview, finishPreview, browse, dateLabel: formatExpertBookingDate(selection?.draft.date ?? ''), timeLabel: selection ? formatExpertBookingTime(selection.draft) : '', canContinue: Boolean(selection?.draft.name.trim()) };
}
