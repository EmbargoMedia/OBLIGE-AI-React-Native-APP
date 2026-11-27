import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useAppEntry } from '@/core/privacy/hooks/useAppEntry';
import { preReleaseUiAccess } from '@/core/config/config';
import { canAccessMemberUi } from '@/core/privacy/services/uiAccessService';
export function useMembershipAccess() {
  const auth = useAuth();
  const entry = useAppEntry();
  const router = useRouter();
  const openMembership = useCallback((feature = '오블리주 멤버 서비스', next: 'home' | 'consultation' = 'home') => router.push({ pathname: '/membership', params: { feature, next } }), [router]);
  const requireMember = useCallback((action: () => void, feature: string, next: 'home' | 'consultation' = 'home') => {
    if (preReleaseUiAccess) { action(); return; }
    if (auth.loading || entry.loading) return;
    if (!auth.user) { openMembership(feature, next); return; }
    if (!entry.memberConsent) return;
    action();
  }, [auth.loading, auth.user, entry.loading, entry.memberConsent, openMembership]);
  const connected = Boolean(auth.user && entry.memberConsent);
  const loading = auth.loading || entry.loading;
  return { connected, loading, canAccessUi: canAccessMemberUi(connected, loading), previewMode: preReleaseUiAccess, openMembership, requireMember };
}
