import React, { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient, getErrorMessage } from '@/core/supabase/supabaseClient';
import { getProfile, signIn, signUp, signOut, type UserProfile } from '@/core/auth/services/authService';
import { clearWithdrawalLocalData } from '@/core/storage/accountLocalDataService';
import { purgeAllInMemoryAccountCaches } from '@/core/auth/services/sessionCleanupService';
import { saveProviderTokens, clearProviderTokens } from '@/core/auth/services/oauthTokenStorage';

function sessionProvider(next: Session | null): string | undefined {
  const raw = next?.user.app_metadata?.provider;
  return typeof raw === 'string' ? raw : undefined;
}
interface AuthValue { recoveryRequired: boolean; finishPasswordRecovery: () => void; localDataVersion: number; completeWithdrawal: (userId: string, deleteLocal: boolean) => Promise<string[]>; user: User | null; profile: UserProfile | null; loading: boolean; profileLoading: boolean; error: string; login: typeof signIn; register: typeof signUp; logout: typeof signOut; reloadProfile: () => Promise<void>; applyProfile: (profile: UserProfile) => void; }
export const AuthContext = createContext<AuthValue | undefined>(undefined);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [recoveryRequired, setRecoveryRequired] = useState(false);
  const [localDataVersion, setLocalDataVersion] = useState(0);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [error, setError] = useState('');
  const userId = session?.user.id;
  const currentId = useRef(userId);
  currentId.current = userId;
  const sessionUserRef = useRef(session?.user);
  sessionUserRef.current = session?.user;
  useEffect(() => {
    let active = true;
    try {
      const supabase = getSupabaseClient();
      let eventReceived = false;
      const syncProviderTokens = (next: Session | null) => {
        if (next?.user.id && (next.provider_token || next.provider_refresh_token)) {
          void saveProviderTokens(next.user.id, sessionProvider(next), next.provider_token, next.provider_refresh_token);
        }
      };
      const isolateAccountTransition = (previousId: string | undefined, next: Session | null, event?: string) => {
        const nextId = next?.user.id;
        if ((previousId && previousId !== nextId) || event === 'SIGNED_OUT') {
          purgeAllInMemoryAccountCaches();
          void clearProviderTokens();
          void supabase.removeAllChannels().catch(() => {});
        }
      };
      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, next) => {
        eventReceived = true;
        if (!active) return;
        const previousId = currentId.current;
        isolateAccountTransition(previousId, next, event);
        currentId.current = next?.user.id;
        syncProviderTokens(next);
        setSession(next); setLoading(false); setError('');
        if (event === 'PASSWORD_RECOVERY') setRecoveryRequired(true);
        else if (event === 'SIGNED_OUT') setRecoveryRequired(false);
      });
      void supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active || eventReceived) return;
        if (sessionError) setError(sessionError.message);
        const previousId = currentId.current;
        isolateAccountTransition(previousId, data.session);
        currentId.current = data.session?.user.id;
        syncProviderTokens(data.session);
        setSession(data.session); setLoading(false);
      }).catch(reason => { if (active) { setError(getErrorMessage(reason)); setLoading(false); } });
      if (AppState.currentState === 'active') supabase.auth.startAutoRefresh();
      const appState = AppState.addEventListener('change', state => {
        if (state === 'active') {
          supabase.auth.startAutoRefresh();
          void supabase.auth.getSession().then(({ error: refreshError }) => { if (active && refreshError) setError(refreshError.message); }).catch(reason => { if (active) setError(getErrorMessage(reason)); });
        } else supabase.auth.stopAutoRefresh();
      });
      return () => { active = false; subscription.unsubscribe(); appState.remove(); };
    } catch (reason) { setError(getErrorMessage(reason)); setLoading(false); }
    return () => { active = false; };
  }, []);
  const reloadProfile = useCallback(async () => {
    if (!userId) return;
    setProfileLoading(true);
    try {
      let freshUser = sessionUserRef.current;
      try {
        const { data: userData } = await getSupabaseClient().auth.getUser();
        if (userData?.user && userData.user.id === userId) {
          freshUser = userData.user;
          setSession(prev => {
            if (!prev || prev.user.id !== userId) return prev;
            const prevHasIdentities = Boolean(prev.user.identities?.length);
            const nextHasIdentities = Boolean(userData.user.identities?.length);
            const prevAvatar = prev.user.user_metadata?.avatar_url ?? prev.user.user_metadata?.picture ?? null;
            const nextAvatar = userData.user.user_metadata?.avatar_url ?? userData.user.user_metadata?.picture ?? null;
            const prevName = prev.user.user_metadata?.full_name ?? prev.user.user_metadata?.name ?? null;
            const nextName = userData.user.user_metadata?.full_name ?? userData.user.user_metadata?.name ?? null;
            if ((!prevHasIdentities && nextHasIdentities) || prevAvatar !== nextAvatar || prevName !== nextName) {
              return { ...prev, user: userData.user };
            }
            return prev;
          });
        }
      } catch {
        // Fall back to sessionUserRef.current
      }
      const next = await getProfile(userId, freshUser);
      if (currentId.current === userId) { setProfile(next); setError(''); }
    }
    catch (reason) { if (currentId.current === userId) setError(getErrorMessage(reason)); }
    finally { if (currentId.current === userId) setProfileLoading(false); }
  }, [userId]);
  useEffect(() => { setProfile(null); setProfileLoading(false); if (userId) void reloadProfile(); }, [userId, reloadProfile]);
  const applyProfile = useCallback((next: UserProfile) => { if (next.id === currentId.current) setProfile(next); }, []);
  const finishPasswordRecovery = useCallback(() => setRecoveryRequired(false), []);
  const logout = useCallback(async () => {
    purgeAllInMemoryAccountCaches();
    currentId.current = undefined;
    setSession(null);
    setProfile(null);
    setProfileLoading(false);
    setRecoveryRequired(false);
    setError('');
    try { await getSupabaseClient().removeAllChannels(); } catch { /* Realtime teardown continues cleanly below. */ }
    await signOut();
  }, []);
  const completeWithdrawal = useCallback(async (id: string, deleteLocal: boolean): Promise<string[]> => {
    // Called only after the Edge Function has explicitly confirmed Auth deletion.
    purgeAllInMemoryAccountCaches();
    const warnings = await clearWithdrawalLocalData(id, deleteLocal);
    await clearProviderTokens();
    if (deleteLocal) setLocalDataVersion(value => value + 1);
    if (currentId.current === id) {
      const supabase = getSupabaseClient();
      try { await supabase.removeAllChannels(); } catch { /* Non-fatal if socket already closed. */ }
      try { const { error: signOutError } = await supabase.auth.signOut({ scope: 'local' }); if (signOutError) warnings.push('기기의 인증 저장소 정리를 확인해 주세요.'); }
      catch { warnings.push('기기의 인증 저장소 정리를 확인해 주세요.'); }
      currentId.current = undefined; setSession(null); setProfile(null); setProfileLoading(false); setRecoveryRequired(false); setError('');
    }
    return warnings;
  }, []);
  return <AuthContext.Provider value={{ recoveryRequired, finishPasswordRecovery, localDataVersion, completeWithdrawal, user: session?.user ?? null, profile: profile?.id === userId ? profile : null, loading, profileLoading, error, login: signIn, register: signUp, logout, reloadProfile, applyProfile }}>{children}</AuthContext.Provider>;
}
