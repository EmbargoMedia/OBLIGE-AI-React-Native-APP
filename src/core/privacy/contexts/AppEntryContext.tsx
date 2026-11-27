import React, { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getLocalConsent, saveLocalConsent, getMemberConsent, saveMemberConsent, type ConsentRecord } from '@/core/privacy/services/consentService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import type { ConsentChoices } from '@/core/privacy/constants/consents';
interface AppEntryValue { localChoices: ConsentChoices | null; memberConsent: ConsentRecord | null; loading: boolean; needsConsent: boolean; busy: boolean; error: string; splashVisible: boolean; finishEntrance: () => void; refresh: () => Promise<void>; accept: (choices: ConsentChoices) => Promise<boolean>; }
export const AppEntryContext = createContext<AppEntryValue | undefined>(undefined);
export function AppEntryProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const userId = auth.user?.id ?? null;
  const currentId = useRef(userId); currentId.current = userId;
  const [localChoices, setLocalChoices] = useState<ConsentChoices | null>(null);
  const [localLoaded, setLocalLoaded] = useState(false);
  const [memberConsent, setMemberConsent] = useState<ConsentRecord | null>(null);
  const [loadedUser, setLoadedUser] = useState<string | null>(null);
  const [localError, setLocalError] = useState('');
  const [memberError, setMemberError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  // Startup only: navigation, authentication and foreground changes never replay it.
  const [splashVisible, setSplashVisible] = useState(true);
  const mounted = useRef(true);
  const revision = useRef(0);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; revision.current++; }; }, []);
  const loadLocal = useCallback(async () => {
    try { const next = await getLocalConsent(); if (mounted.current) { setLocalChoices(next); setLocalError(''); } }
    catch (reason) { if (mounted.current) setLocalError(getErrorMessage(reason)); }
    finally { if (mounted.current) setLocalLoaded(true); }
  }, []);
  const loadMember = useCallback(async () => {
    const request = ++revision.current;
    if (!userId) { setMemberConsent(null); setLoadedUser(null); setMemberError(''); return; }
    setLoadedUser(null);
    try { const next = await getMemberConsent(userId); if (mounted.current && request === revision.current && currentId.current === userId) { setMemberConsent(next); setMemberError(''); } }
    catch (reason) { if (mounted.current && request === revision.current && currentId.current === userId) { setMemberConsent(null); setMemberError(getErrorMessage(reason)); } }
    finally { if (mounted.current && request === revision.current && currentId.current === userId) setLoadedUser(userId); }
  }, [userId]);
  useEffect(() => { void loadLocal(); }, [loadLocal]);
  useEffect(() => { setSaveError(''); void loadMember(); }, [loadMember]);
  const refresh = useCallback(async () => { setSaveError(''); await Promise.all([loadLocal(), loadMember()]); }, [loadLocal, loadMember]);
  const finishEntrance = useCallback(() => setSplashVisible(false), []);
  const accept = useCallback(async (choices: ConsentChoices) => {
    if (saving.current) return false;
    saving.current = true; setBusy(true); setSaveError('');
    const identity = userId;
    try {
      if (identity) {
        const record = await saveMemberConsent(identity, choices);
        if (!mounted.current || currentId.current !== identity) return false;
        revision.current++; setMemberConsent(record); setLoadedUser(identity); setMemberError(''); setLocalError('');
      } else {
        await saveLocalConsent(choices);
        if (!mounted.current || currentId.current !== identity) return false;
        setLocalChoices(choices); setLocalLoaded(true); setLocalError('');
      }
      return true;
    } catch (reason) { if (mounted.current && currentId.current === identity) setSaveError(getErrorMessage(reason)); return false; }
    finally { saving.current = false; if (mounted.current) setBusy(false); }
  }, [userId]);
  const matchingConsent = memberConsent?.user_id === userId ? memberConsent : null;
  const loading = auth.loading || !localLoaded || Boolean(userId && loadedUser !== userId);
  const needsConsent = !loading && (userId ? !matchingConsent : !localChoices);
  return <AppEntryContext.Provider value={{ localChoices, memberConsent: matchingConsent, loading, needsConsent, busy, error: [localError, memberError, saveError].filter(Boolean).join('\n'), splashVisible, finishEntrance, refresh, accept }}>{children}</AppEntryContext.Provider>;
}
