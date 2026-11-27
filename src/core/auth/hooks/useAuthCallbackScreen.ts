import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useAppEntry } from '@/core/privacy/hooks/useAppEntry';
import {
  clearWebReauthState,
  extractAuthCodeFromUrl,
  isOAuthExchangeActive,
  readWebReauthState,
  subscribeOAuthExchange,
} from '@/core/auth/services/socialOAuthService';

export function useAuthCallbackScreen() {
  const auth = useAuth();
  const entry = useAppEntry();
  const router = useRouter();
  const [exchanging, setExchanging] = useState(() => isOAuthExchangeActive());

  useEffect(() => {
    setExchanging(isOAuthExchangeActive());
    return subscribeOAuthExchange(setExchanging);
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const reauthState = readWebReauthState();
    if (!reauthState) return;
    const completion = WebBrowser.maybeCompleteAuthSession();
    if (completion.type === 'success') return;
    const authCode = extractAuthCodeFromUrl(window.location.href);
    if (authCode) {
      router.replace({
        pathname: '/account-withdrawal',
        params: { reauth_code: authCode, reauth_provider: reauthState.provider },
      });
    } else {
      clearWebReauthState();
      router.replace('/account-withdrawal');
    }
  }, [router]);

  const continueToApp = useCallback(() => router.replace('/(tabs)'), [router]);
  const openLogin = useCallback(() => router.replace({ pathname: '/membership', params: { mode: 'login' } }), [router]);
  const openConsent = useCallback(() => router.replace('/membership'), [router]);

  return {
    connected: Boolean(auth.user && entry.memberConsent),
    needsConsent: Boolean(auth.user && !entry.memberConsent),
    loading: auth.loading || entry.loading || exchanging,
    error: auth.error,
    continueToApp,
    openLogin,
    openConsent,
  };
}
