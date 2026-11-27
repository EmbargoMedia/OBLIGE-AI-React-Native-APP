import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useExpertConsultation } from '@/features/consultation/hooks/useExpertConsultation';
import { consultationDefaults, type ConsultationMinutes, type ConsultationPaymentMethod } from '@/features/consultation/constants/consultation';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useConsultationSettings() {
  const consultation = useExpertConsultation();
  const { user } = useAuth();
  const router = useRouter();
  const [method, setMethod] = useState<ConsultationPaymentMethod>(consultationDefaults.payment_method);
  const [minutes, setMinutes] = useState<ConsultationMinutes>(consultationDefaults.preferred_minutes);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const locked = useRef(false); const mounted = useRef(true);
  const currentId = useRef(user?.id); currentId.current = user?.id;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    setMethod(consultation.preferences?.payment_method ?? consultationDefaults.payment_method);
    setMinutes(consultation.preferences?.preferred_minutes ?? consultationDefaults.preferred_minutes);
    setError('');
  }, [user?.id, consultation.preferences?.payment_method, consultation.preferences?.preferred_minutes]);
  useEffect(() => { setSaved(false); }, [user?.id]);
  const dirty = useMemo(() => method !== (consultation.preferences?.payment_method ?? consultationDefaults.payment_method) || minutes !== (consultation.preferences?.preferred_minutes ?? consultationDefaults.preferred_minutes), [method, minutes, consultation.preferences]);
  const changeMethod = useCallback((next: ConsultationPaymentMethod) => { if (!locked.current && !consultation.preferencesLoading) { setMethod(next); setSaved(false); setError(''); } }, [consultation.preferencesLoading]);
  const changeMinutes = useCallback((value: string) => { if (!locked.current && !consultation.preferencesLoading && ['10', '20', '30', '50'].includes(value)) { setMinutes(Number(value) as ConsultationMinutes); setSaved(false); setError(''); } }, [consultation.preferencesLoading]);
  const save = useCallback(async () => {
    if (locked.current) return;
    if (!user) { setError('현재는 둘러보기 모드입니다. 설정 저장에는 연결된 계정이 필요합니다.'); return; }
    if (consultation.preferencesLoading || consultation.preferencesError) return;
    const id = user.id; locked.current = true; setBusy(true); setError(''); setSaved(false);
    try {
      await consultation.savePreferences({ payment_method: method, preferred_minutes: minutes, confirm_extension: true });
      if (mounted.current && currentId.current === id) setSaved(true);
    } catch (failure) { if (mounted.current && currentId.current === id) setError(getErrorMessage(failure)); }
    finally { locked.current = false; if (mounted.current) setBusy(false); }
  }, [user, consultation.preferencesLoading, consultation.preferencesError, consultation.savePreferences, method, minutes]);
  const back = useCallback(() => router.navigate('/(tabs)/account'), [router]);
  const openStripePayment = useCallback(() => router.push('/(tabs)/stripe-payment'), [router]);
  return { ...consultation, user, method, minutes, busy, error, saved, dirty, changeMethod, changeMinutes, save, back, openStripePayment };
}
