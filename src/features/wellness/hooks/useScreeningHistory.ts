import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useWellness } from '@/features/wellness/hooks/useWellness';
import { useCognition } from '@/features/cognition/hooks/useCognition';
import { useAlert } from '@/shared/hooks/useAlert';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
import type { ScreeningKind, ScreeningRecord } from '@/features/wellness/services/wellnessService';
export function useScreeningHistory(kind: ScreeningKind) {
  const wellness = useWellness(); const { showAlert } = useAlert(); const membership = useMembershipAccess(); const router = useRouter();
  const cognition = useCognition();
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => { setSelected(null); }, [wellness.userId, kind]);
  const items = useMemo(() => wellness.screenings.filter(item => item.screening_kind === kind).slice(0, 50), [wellness.screenings, kind]);
  const toggle = useCallback((id: string) => setSelected(previous => previous === id ? null : id), []);
  const remove = useCallback((item: ScreeningRecord) => showAlert({ title: '검사 기록 삭제', message: '이 비공개 검사 기록을 삭제할까요? 대시보드에서도 사라집니다. 직접 저장한 PDF 파일은 삭제되지 않습니다.', confirmLabel: '삭제', cancelLabel: '취소', destructive: true, onConfirm: () => { void wellness.removeRecord('screening', item.id); } }), [showAlert, wellness.removeRecord]);
  const startHearing = useCallback(() => router.push('/hearing-test'), [router]); const openDashboard = useCallback(() => router.push('/wellness-dashboard'), [router]);
  const startCognition = useCallback(() => { cognition.reset(); router.push('/cognition-test'); }, [cognition.reset, router]);
  const openCognitionResult = useCallback(() => { cognition.showResult(); router.push('/cognition-test'); }, [cognition.showResult, router]);
  const temporaryCognition = cognition.result && !wellness.screenings.some(item => item.client_record_key === cognition.result?.key) ? cognition.result : null;
  return { wellness, items, selected, toggle, remove, startHearing, startCognition, openCognitionResult, temporaryCognition, openDashboard, openMembership: membership.openMembership };
}
