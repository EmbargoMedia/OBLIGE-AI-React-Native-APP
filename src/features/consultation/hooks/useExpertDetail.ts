import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useExpertConsultation } from '@/features/consultation/hooks/useExpertConsultation';
import { getConsultationRate } from '@/features/consultation/services/expertConsultationService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import type { ConsultationMode } from '@/features/consultation/constants/consultation';
export function useExpertDetail() {
  const consultation = useExpertConsultation();
  const params = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [resolvedId, setResolvedId] = useState('');
  const [revision, setRevision] = useState(0);
  const id = typeof params.id === 'string' ? params.id : '';
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setResolvedId('');
    if (!id) { setError('전문가를 선택해 주세요.'); setLoading(false); return () => { active = false; }; }
    void consultation.loadExpert(id).then(result => {
      if (!active) return;
      if (!result) setError('현재 공개된 전문가 프로필이 없습니다.');
      else setResolvedId(id);
    }).catch(failure => { if (active) setError(getErrorMessage(failure)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, consultation.loadExpert, revision]);
  const expert = useMemo(() => resolvedId === id ? consultation.experts.find(item => item.id === id) : undefined, [consultation.experts, id, resolvedId]);
  const category = consultation.categories.find(item => item.code === expert?.category_code);
  const chatRate = expert ? getConsultationRate(expert, category, 'chat') : null;
  const videoRate = expert ? getConsultationRate(expert, category, 'video') : null;
  const back = useCallback(() => { if (expert) router.navigate({ pathname: '/(tabs)/experts', params: { category: expert.category_code } }); else router.navigate('/(tabs)/community'); }, [router, expert]);
  const prepare = useCallback((mode: ConsultationMode) => { if (expert) router.push({ pathname: '/(tabs)/expert-checkout', params: { id: expert.id, mode } }); }, [router, expert]);
  const retry = useCallback(() => { setRevision(value => value + 1); void consultation.refreshCatalog(); }, [consultation.refreshCatalog]);
  return { ...consultation, id, expert, category, chatRate, videoRate, loading, error, back, prepare, retry };
}
