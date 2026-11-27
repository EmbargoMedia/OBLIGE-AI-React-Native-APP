import { useCallback, useEffect, useRef, useState } from 'react';
import { signInWithSocial } from '@/core/auth/services/socialOAuthService';
import type { OAuthProvider } from '@/core/auth/constants/auth';
export function useSocialOAuth() {
  const [busy, setBusy] = useState(false);
  const [provider, setProvider] = useState<OAuthProvider | null>(null);
  const [lastProvider, setLastProvider] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const running = useRef(false); const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const clearFeedback = useCallback(() => { setError(''); setNotice(''); }, []);
  const authorize = useCallback(async (next: OAuthProvider) => {
    if (running.current) return;
    running.current = true; setBusy(true); setProvider(next); setLastProvider(next); clearFeedback();
    try {
      const result = await signInWithSocial(next);
      if (!mounted.current || result.ok) return;
      if (result.code === 'cancelled') setNotice(result.message); else setError(result.message);
    } finally { running.current = false; if (mounted.current) { setBusy(false); setProvider(null); } }
  }, [clearFeedback]);
  const signInWithGoogle = useCallback(() => authorize('google'), [authorize]);
  const signInWithApple = useCallback(() => authorize('apple'), [authorize]);
  const retry = useCallback(() => lastProvider ? authorize(lastProvider) : Promise.resolve(), [authorize, lastProvider]);
  return { busy, provider, error, notice, clearFeedback, signInWithGoogle, signInWithApple, retry };
}
