import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
export type MainTab = 'home' | 'sound' | 'community' | 'account';
export function useAppNavigation(beforeNavigate?: () => void) {
  const router = useRouter();
  const { requireMember } = useMembershipAccess();
  const home = useCallback(() => { beforeNavigate?.(); router.navigate('/(tabs)'); }, [router, beforeNavigate]);
  const sound = useCallback(() => { beforeNavigate?.(); router.navigate('/(tabs)/sound'); }, [router, beforeNavigate]);
  const community = useCallback(() => { beforeNavigate?.(); router.navigate('/(tabs)/community'); }, [router, beforeNavigate]);
  const account = useCallback(() => { beforeNavigate?.(); router.navigate('/(tabs)/account'); }, [router, beforeNavigate]);
  const search = useCallback(() => { beforeNavigate?.(); router.navigate('/(tabs)/search'); }, [router, beforeNavigate]);
  const notifications = useCallback(() => { beforeNavigate?.(); router.navigate('/(tabs)/notifications'); }, [router, beforeNavigate]);
  const messages = useCallback(() => { beforeNavigate?.(); router.navigate('/(tabs)/messages'); }, [router, beforeNavigate]);
  const consultation = useCallback(() => { beforeNavigate?.(); requireMember(() => router.navigate('/(tabs)/consultation'), 'LUNE AI 건강 상담', 'consultation'); }, [router, beforeNavigate, requireMember]);
  return { home, sound, community, account, search, notifications, messages, consultation };
}
