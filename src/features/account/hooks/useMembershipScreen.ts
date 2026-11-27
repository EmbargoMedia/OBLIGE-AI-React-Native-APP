import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useAppEntry } from '@/core/privacy/hooks/useAppEntry';
import { useConsentForm } from '@/core/privacy/hooks/useConsentForm';
import { useSocialOAuth } from '@/core/auth/hooks/useSocialOAuth';
import { useAlert } from '@/shared/hooks/useAlert';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { emptyConsentChoices } from '@/core/privacy/constants/consents';

export function useMembershipScreen() {
  const auth = useAuth();
  const entry = useAppEntry();
  const social = useSocialOAuth();
  const { showAlert } = useAlert();
  const router = useRouter();
  const params = useLocalSearchParams<{ feature?: string; next?: string; mode?: 'register' | 'login' }>();
  const [mode, setMode] = useState<'register' | 'login'>(params.mode === 'login' ? 'login' : 'register');
  const form = useConsentForm(entry.localChoices ?? emptyConsentChoices);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const lock = useRef(false);
  const mounted = useRef(true);

  const busy = working || social.busy || entry.busy;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const changeMode = useCallback((nextMode: 'register' | 'login') => {
    if (busy) return;
    setMode(nextMode);
    setError('');
    setSuccess('');
    social.clearFeedback();
  }, [busy, social]);

  // When user is authenticated: if member consent is already saved, navigate to destination.
  // If user is authenticated but needs consent, save consent if form is already valid.
  useEffect(() => {
    if (auth.recoveryRequired || !auth.user || entry.loading || busy) return;

    if (entry.memberConsent) {
      if (params.next === 'hearing-test') {
        if (router.canGoBack()) router.back();
        else router.replace('/hearing-test');
      } else {
        router.replace(params.next === 'consultation' ? '/(tabs)/consultation' : '/(tabs)');
      }
    } else if (form.valid && !lock.current) {
      // Auto-save member consent if user already accepted terms on the screen prior to social sign-in
      lock.current = true;
      setWorking(true);
      void entry.accept(form.choices).then(accepted => {
        if (!accepted && mounted.current) {
          setError('약관 동의 처리에 실패했습니다. 다시 시도해 주세요.');
        }
      }).catch(reason => {
        if (mounted.current) setError(getErrorMessage(reason));
      }).finally(() => {
        lock.current = false;
        if (mounted.current) setWorking(false);
      });
    }
  }, [auth.recoveryRequired, auth.user, entry.memberConsent, entry.loading, params.next, router, busy, form.valid, form.choices, entry]);

  const confirmConsentAndContinue = useCallback(async () => {
    if (lock.current || busy) return;
    if (!form.valid) {
      setError('필수 동의 항목을 확인해 주세요.');
      return;
    }
    setError('');
    lock.current = true;
    setWorking(true);
    try {
      const accepted = await entry.accept(form.choices);
      if (!accepted && mounted.current) {
        setError('약관 동의 처리에 실패했습니다. 다시 시도해 주세요.');
      }
    } catch (reason) {
      if (mounted.current) setError(getErrorMessage(reason));
    } finally {
      lock.current = false;
      if (mounted.current) setWorking(false);
    }
  }, [busy, form.valid, form.choices, entry]);

  const startGoogle = useCallback(() => {
    if (lock.current || busy) return;
    setError('');
    setSuccess('');
    void social.signInWithGoogle();
  }, [busy, social]);

  const startApple = useCallback(() => {
    if (lock.current || busy) return;
    setError('');
    setSuccess('');
    void social.signInWithApple();
  }, [busy, social]);

  const retrySocial = useCallback(() => {
    if (!lock.current && !busy) void social.retry();
  }, [busy, social]);

  const logout = useCallback(() => {
    showAlert({
      title: '로그아웃',
      message: '현재 계정에서 로그아웃하시겠습니까? 계정 프로필과 저장된 활동 기록이 안전하게 보호됩니다.',
      confirmLabel: '로그아웃',
      cancelLabel: '취소',
      onConfirm: async () => {
        lock.current = true;
        setWorking(true);
        try {
          await auth.logout();
          setSuccess('로그아웃되었습니다.');
        } catch (reason) {
          setError(getErrorMessage(reason));
        } finally {
          lock.current = false;
          if (mounted.current) setWorking(false);
        }
      },
    });
  }, [auth, showAlert]);

  const close = useCallback(() => {
    if (lock.current || social.busy) return;
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }, [router, social.busy]);

  const needsConsentConfirmation = Boolean(auth.user && !entry.memberConsent && !entry.loading);

  return {
    busy,
    mode,
    changeMode,
    user: auth.user,
    userEmail: auth.user?.email || null,
    profile: auth.profile,
    logout,
    needsConsentConfirmation,
    error: [error, social.error].filter(Boolean).join('\n'),
    success: success || social.notice,
    form,
    confirmConsentAndContinue,
    close,
    startGoogle,
    startApple,
    retrySocial,
    socialError: social.error,
    socialProvider: social.provider,
    feature: params.feature || '오블리주 멤버 서비스',
  };
}
