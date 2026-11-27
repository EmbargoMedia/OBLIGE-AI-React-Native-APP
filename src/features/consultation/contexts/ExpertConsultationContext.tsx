import React, { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { getConsultationCatalog, getConsultationExpert, getConsultationPreferences, saveConsultationPreferences, type ConsultationCategory, type ConsultationExpert, type ConsultationPreferences, type ConsultationPreferencesInput } from '@/features/consultation/services/expertConsultationService';
interface ExpertConsultationValue {
  categories: ConsultationCategory[]; experts: ConsultationExpert[]; catalogLoading: boolean; catalogError: string;
  refreshCatalog: () => Promise<void>; loadExpert: (id: string) => Promise<ConsultationExpert | null>;
  preferences: ConsultationPreferences | null; preferencesLoading: boolean; preferencesError: string;
  reloadPreferences: () => Promise<void>; savePreferences: (input: ConsultationPreferencesInput) => Promise<void>;
}
export const ExpertConsultationContext = createContext<ExpertConsultationValue | undefined>(undefined);
export function ExpertConsultationProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState<ConsultationCategory[]>([]);
  const [experts, setExperts] = useState<ConsultationExpert[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [preferences, setPreferences] = useState<ConsultationPreferences | null>(null);
  const [preferencesLoading, setPreferencesLoading] = useState(false);
  const [preferencesError, setPreferencesError] = useState('');
  const mounted = useRef(true);
  const catalogVersion = useRef(0);
  const preferenceVersion = useRef(0);
  const savingPreferences = useRef(false);
  const savingUserId = useRef<string | null>(null);
  const currentUserId = useRef(user?.id); currentUserId.current = user?.id;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; catalogVersion.current += 1; preferenceVersion.current += 1; }; }, []);
  const refreshCatalog = useCallback(async () => {
    const version = ++catalogVersion.current;
    if (mounted.current) { setCatalogLoading(true); setCatalogError(''); }
    try {
      const result = await getConsultationCatalog();
      if (mounted.current && version === catalogVersion.current) { setCategories(result.categories); setExperts(result.experts); }
    } catch (failure) { if (mounted.current && version === catalogVersion.current) setCatalogError(getErrorMessage(failure)); }
    finally { if (mounted.current && version === catalogVersion.current) setCatalogLoading(false); }
  }, []);
  useEffect(() => { void refreshCatalog(); }, [refreshCatalog]);
  const loadExpert = useCallback(async (id: string) => {
    const result = await getConsultationExpert(id);
    if (mounted.current && result) setExperts(previous => [...previous.filter(item => item.id !== result.id), result]);
    return result;
  }, []);
  const reloadPreferences = useCallback(async () => {
    if (!user?.id || (savingPreferences.current && savingUserId.current === user.id)) return;
    const id = user.id; const version = ++preferenceVersion.current;
    setPreferencesLoading(true); setPreferencesError('');
    try {
      const result = await getConsultationPreferences(id);
      if (mounted.current && currentUserId.current === id && version === preferenceVersion.current) setPreferences(result);
    } catch (failure) { if (mounted.current && currentUserId.current === id && version === preferenceVersion.current) setPreferencesError(getErrorMessage(failure)); }
    finally { if (mounted.current && currentUserId.current === id && version === preferenceVersion.current) setPreferencesLoading(false); }
  }, [user?.id]);
  useEffect(() => {
    preferenceVersion.current += 1; setPreferences(null); setPreferencesError(''); setPreferencesLoading(false);
    if (user?.id) void reloadPreferences();
  }, [user?.id, reloadPreferences]);
  const savePreferences = useCallback(async (input: ConsultationPreferencesInput) => {
    if (!user?.id) throw new Error('설정을 저장하려면 기존 계정이 연결되어 있어야 합니다.');
    if (savingPreferences.current) throw new Error('설정을 저장하고 있습니다. 잠시 후 다시 시도해 주세요.');
    const id = user.id;
    savingPreferences.current = true; savingUserId.current = id; const version = ++preferenceVersion.current;
    try {
      const result = await saveConsultationPreferences(id, input);
      if (mounted.current && currentUserId.current === id && version === preferenceVersion.current) { setPreferences(result); setPreferencesError(''); setPreferencesLoading(false); }
    } finally { savingPreferences.current = false; savingUserId.current = null; }
  }, [user?.id]);
  const value = useMemo(() => ({ categories, experts, catalogLoading, catalogError, refreshCatalog, loadExpert, preferences: preferences?.user_id === user?.id ? preferences : null, preferencesLoading: authLoading || preferencesLoading, preferencesError, reloadPreferences, savePreferences }), [categories, experts, catalogLoading, catalogError, refreshCatalog, loadExpert, preferences, user?.id, authLoading, preferencesLoading, preferencesError, reloadPreferences, savePreferences]);
  return <ExpertConsultationContext.Provider value={value}>{children}</ExpertConsultationContext.Provider>;
}
