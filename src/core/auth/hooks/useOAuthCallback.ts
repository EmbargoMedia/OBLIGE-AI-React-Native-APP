import { useEffect, useRef } from 'react';
import { Linking, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import {
  handleOAuthCallback,
  isActiveWithdrawalReauth,
  isAuthCallback,
} from '@/core/auth/services/socialOAuthService';
import { useAlert } from '@/shared/hooks/useAlert';

export function useOAuthCallback() {
  const seenUrls = useRef<Set<string>>(new Set());
  const { showAlert } = useAlert();
  useEffect(() => {
    let active = true;
    const handleUrl = (url: string) => {
      if (!isAuthCallback(url) || seenUrls.current.has(url)) return;
      // Clean /auth visits on web without query/hash params should render the screen quietly.
      if (Platform.OS === 'web' && !url.includes('?') && !url.includes('#')) return;
      seenUrls.current.add(url);
      if (Platform.OS === 'web' && isActiveWithdrawalReauth()) {
        // Popup completes auth session back to /account-withdrawal; full-tab fallback preserves URL params for AuthCallbackScreen.
        WebBrowser.maybeCompleteAuthSession();
        return;
      }
      void handleOAuthCallback(url).then(result => {
        if (Platform.OS === 'web' && typeof window !== 'undefined' && window.history?.replaceState) {
          try {
            window.history.replaceState(null, '', window.location.pathname);
          } catch {
            // Non-fatal when browser history mutation is disallowed
          }
        }
        if (active && !result.ok) showAlert({ title: '계정 인증 확인', message: result.message });
      });
    };
    const subscription = Linking.addEventListener('url', ({ url }) => handleUrl(url));
    void Linking.getInitialURL().then(url => { if (active && url) handleUrl(url); }).catch(() => {
      if (active) showAlert({ title: '계정 인증 확인', message: '인증 링크를 확인하지 못했습니다. 앱에서 로그인을 다시 시작해 주세요.' });
    });
    return () => { active = false; subscription.remove(); };
  }, [showAlert]);
}
