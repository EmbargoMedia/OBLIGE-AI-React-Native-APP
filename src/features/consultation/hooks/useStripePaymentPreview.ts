import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useExpertConsultation } from '@/features/consultation/hooks/useExpertConsultation';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { consultationDefaults, type ConsultationMinutes, type ConsultationMode } from '@/features/consultation/constants/consultation';
import { getStripePaymentEstimate } from '@/features/consultation/services/stripePaymentPreviewService';
import type { ConsultationCategory } from '@/features/consultation/services/expertConsultationService';

export function useStripePaymentPreview() {
  const catalog = useExpertConsultation();
  const { user } = useAuth();
  const router = useRouter();
  const [categoryCode, setCategoryCode] = useState<ConsultationCategory['code']>('doctor');
  const [mode, setMode] = useState<ConsultationMode>('chat');
  const [minutes, setMinutes] = useState<ConsultationMinutes>(consultationDefaults.preferred_minutes);
  const [reviewVisible, setReviewVisible] = useState(false);
  const timeEdited = useRef(false);
  useEffect(() => {
    timeEdited.current = false;
    setCategoryCode('doctor'); setMode('chat'); setMinutes(consultationDefaults.preferred_minutes); setReviewVisible(false);
  }, [user?.id]);
  useEffect(() => {
    if (!timeEdited.current && catalog.preferences) setMinutes(catalog.preferences.preferred_minutes);
  }, [catalog.preferences]);
  const selectedCategory = useMemo(() => catalog.categories.find(item => item.code === categoryCode) ?? catalog.categories[0], [catalog.categories, categoryCode]);
  const estimate = useMemo(() => catalog.catalogError || catalog.catalogLoading ? null : getStripePaymentEstimate(selectedCategory, mode, minutes), [selectedCategory, mode, minutes, catalog.catalogError, catalog.catalogLoading]);
  const changeCategory = useCallback((code: ConsultationCategory['code']) => { setCategoryCode(code); setReviewVisible(false); }, []);
  const changeMode = useCallback((value: ConsultationMode) => { setMode(value); setReviewVisible(false); }, []);
  const changeMinutes = useCallback((value: string) => {
    if (!['10', '20', '30', '50'].includes(value)) return;
    timeEdited.current = true; setMinutes(Number(value) as ConsultationMinutes); setReviewVisible(false);
  }, []);
  const openReview = useCallback(() => { if (estimate) setReviewVisible(true); }, [estimate]);
  const closeReview = useCallback(() => setReviewVisible(false), []);
  const back = useCallback(() => router.navigate('/(tabs)/consultation-settings'), [router]);
  const retry = useCallback(() => { void catalog.refreshCatalog(); }, [catalog.refreshCatalog]);
  return { categories: catalog.categories, loading: catalog.catalogLoading, error: catalog.catalogError, selectedCategory, mode, minutes, estimate, reviewVisible, changeCategory, changeMode, changeMinutes, openReview, closeReview, back, retry };
}
