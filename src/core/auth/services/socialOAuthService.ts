import { Platform } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { OAUTH_REDIRECT_URL, type OAuthProvider } from '@/core/auth/constants/auth';
import { registerInMemoryCacheClearer } from '@/core/auth/services/sessionCleanupService';
import { saveProviderTokens } from '@/core/auth/services/oauthTokenStorage';

export { OAUTH_REDIRECT_URL } from '@/core/auth/constants/auth';
export type OAuthResult = { ok: true } | { ok: false; code: string; message: string };
const exchangeByCode = new Map<string, Promise<OAuthResult>>();
let activeExchangeCount = 0;
let lastCallbackStartedAt = 0;
let lastCallbackPromise: Promise<OAuthResult> | null = null;
let reauthInProgress = false;
let lastReauthUrl: string | null = null;
let lastReauthUrlAt = 0;
const WEB_REAUTH_STORAGE_KEY = 'oblige.withdrawal.web_reauth_state.v1';
const exchangeListeners = new Set<(active: boolean) => void>();

export function clearOAuthTransientState(): void {
  exchangeByCode.clear();
  lastCallbackPromise = null;
  lastCallbackStartedAt = 0;
  reauthInProgress = false;
  lastReauthUrl = null;
  lastReauthUrlAt = 0;
  clearWebReauthState();
}
registerInMemoryCacheClearer(clearOAuthTransientState);

function notifyExchangeListeners() {
  const active = activeExchangeCount > 0;
  for (const listener of exchangeListeners) {
    listener(active);
  }
}

export function isOAuthExchangeActive(): boolean {
  return activeExchangeCount > 0;
}

export function subscribeOAuthExchange(listener: (active: boolean) => void): () => void {
  exchangeListeners.add(listener);
  return () => {
    exchangeListeners.delete(listener);
  };
}

function parseParamFromSegment(segment: string, name: string): string | null {
  if (!segment) return null;
  for (const part of segment.split('&')) {
    const pieces = part.split('=');
    const key = decodeURIComponent((pieces.shift() ?? '').replace(/\+/g, ' '));
    if (key === name) return decodeURIComponent(pieces.join('=').replace(/\+/g, ' '));
  }
  return null;
}

export function getQueryParam(url: string, name: string): string | null {
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  const fromQuery = parseParamFromSegment(query, name);
  if (fromQuery !== null) return fromQuery;
  const fragment = url.split('#')[1] ?? '';
  return parseParamFromSegment(fragment, name);
}

export function isAuthCallback(url: string): boolean {
  if (
    url === OAUTH_REDIRECT_URL ||
    url.startsWith(`${OAUTH_REDIRECT_URL}?`) ||
    url.startsWith(`${OAUTH_REDIRECT_URL}#`) ||
    url.startsWith(`${OAUTH_REDIRECT_URL}/?`) ||
    url.startsWith(`${OAUTH_REDIRECT_URL}/`)
  ) {
    return true;
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'onspaceapp:' && parsed.hostname === 'auth') return true;
    if (parsed.pathname === '/auth') return true;
  } catch {
    // Fall back to false if URL cannot be parsed
  }
  return false;
}

export function isActiveWithdrawalReauth(): boolean {
  if (reauthInProgress) return true;
  return Boolean(readWebReauthState());
}

export interface WebReauthState {
  provider: 'google' | 'apple';
  codeVerifier: string;
  expiresAt: number;
}

export function readWebReauthState(): WebReauthState | null {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(WEB_REAUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<WebReauthState>;
    if (
      (parsed.provider !== 'google' && parsed.provider !== 'apple') ||
      typeof parsed.codeVerifier !== 'string' ||
      typeof parsed.expiresAt !== 'number' ||
      parsed.expiresAt <= Date.now()
    ) {
      window.localStorage.removeItem(WEB_REAUTH_STORAGE_KEY);
      return null;
    }
    return parsed as WebReauthState;
  } catch {
    return null;
  }
}

export function clearWebReauthState(): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;
  try { window.localStorage.removeItem(WEB_REAUTH_STORAGE_KEY); } catch { /* Non-fatal in private mode */ }
}

// Browser completion, hot start, and cold start all exchange a given code once.
// Neither callback URLs nor authorization codes/tokens are logged.
export function handleOAuthCallback(url: string): Promise<OAuthResult> {
  try {
    if (!isAuthCallback(url)) {
      return Promise.resolve({
        ok: false,
        code: 'invalid_callback',
        message: '인증 주소를 확인해 주세요.',
      });
    }

    if (isActiveWithdrawalReauth()) {
      lastReauthUrl = url;
      lastReauthUrlAt = Date.now();
      return Promise.resolve({ ok: true });
    }

    const callbackError = getQueryParam(url, 'error') || getQueryParam(url, 'error_code');
    const errorDescription = getQueryParam(url, 'error_description');

    if (callbackError) {
      if (callbackError === 'access_denied' || callbackError === 'user_cancelled_login') {
        return Promise.resolve({
          ok: false,
          code: 'cancelled',
          message: '로그인이 취소되었습니다.',
        });
      }
      if (
        callbackError.includes('expire') ||
        (errorDescription && errorDescription.toLowerCase().includes('expire'))
      ) {
        return Promise.resolve({
          ok: false,
          code: 'expired_state',
          message: '인증 세션이 만료되었습니다. 다시 로그인해 주세요.',
        });
      }
      return Promise.resolve({
        ok: false,
        code: 'callback_error',
        message: errorDescription
          ? `계정 인증에 실패했습니다: ${errorDescription}`
          : '계정 인증을 완료하지 못했습니다. 인증을 다시 요청해 주세요.',
      });
    }

    const code = getQueryParam(url, 'code');
    if (!code) {
      return Promise.resolve({
        ok: false,
        code: 'missing_code',
        message: '인증 코드가 없습니다. 인증을 시작한 기기에서 새 인증 링크를 열어 주세요.',
      });
    }

    const existing = exchangeByCode.get(code);
    if (existing) {
      lastCallbackStartedAt = Date.now();
      lastCallbackPromise = existing;
      return existing;
    }

    activeExchangeCount += 1;
    notifyExchangeListeners();

    const exchange = getSupabaseClient()
      .auth.exchangeCodeForSession(code)
      .then(async ({ data, error }): Promise<OAuthResult> => {
        if (error) {
          const isExpired =
            error.message.toLowerCase().includes('expired') ||
            error.message.toLowerCase().includes('invalid');
          return {
            ok: false,
            code: isExpired ? 'expired_state' : 'exchange_failed',
            message: isExpired
              ? '인증 코드가 만료되었거나 이미 사용되었습니다. 다시 로그인해 주세요.'
              : `인증 확인에 실패했습니다: ${error.message}`,
          };
        }
        if (data.session?.user?.id && (data.session.provider_token || data.session.provider_refresh_token)) {
          const provider = typeof data.session.user.app_metadata?.provider === 'string'
            ? data.session.user.app_metadata.provider
            : undefined;
          await saveProviderTokens(
            data.session.user.id,
            provider,
            data.session.provider_token,
            data.session.provider_refresh_token,
          );
        }
        return { ok: true };
      })
      .catch((): OAuthResult => ({
        ok: false,
        code: 'exchange_failed',
        message: '인증 연결에 실패했습니다. 네트워크를 확인하고 다시 시도해 주세요.',
      }))
      .finally(() => {
        activeExchangeCount = Math.max(0, activeExchangeCount - 1);
        notifyExchangeListeners();
      });

    exchangeByCode.set(code, exchange);
    lastCallbackStartedAt = Date.now();
    lastCallbackPromise = exchange;
    return exchange;
  } catch {
    return Promise.resolve({
      ok: false,
      code: 'invalid_callback',
      message: '인증 링크를 처리하지 못했습니다. 새 인증 링크를 요청해 주세요.',
    });
  }
}

function getOAuthRequestOptions(provider: OAuthProvider, redirectTo: string, skipBrowserRedirect?: boolean) {
  return {
    redirectTo,
    ...(skipBrowserRedirect ? { skipBrowserRedirect } : {}),
    ...(provider === 'google'
      ? {
          scopes: 'openid email profile https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
          queryParams: { prompt: 'select_account', access_type: 'offline' },
        }
      : {}),
  };
}

async function startBrowserOAuthFlow(provider: OAuthProvider): Promise<OAuthResult> {
  const label = provider === 'apple' ? 'Apple' : 'Google';

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      try {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider,
          options: getOAuthRequestOptions(provider, `${window.location.origin}/auth`),
        });
        if (error || !data.url) {
          return {
            ok: false,
            code: 'authorization_url_failed',
            message: `${label} 로그인을 시작하지 못했습니다. Supabase의 ${label} 설정을 확인해 주세요.${error?.message ? ` ${error.message}` : ''}`,
          };
        }
        window.location.assign(data.url);
        return { ok: true };
      } catch {
        return {
          ok: false,
          code: 'authorization_failed',
          message: `${label} 로그인 연결에 실패했습니다. 네트워크 설정을 확인해 주세요.`,
        };
      }
    }
    return {
      ok: false,
      code: 'native_required',
      message: `${label} 로그인은 모바일 기기 또는 지원되는 브라우저에서 이용해 주세요.`,
    };
  }

  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: getOAuthRequestOptions(provider, OAUTH_REDIRECT_URL, true),
    });

    if (error || !data.url) {
      return {
        ok: false,
        code: 'authorization_url_failed',
        message: `${label} 로그인을 시작하지 못했습니다. Supabase의 ${label} 제공업체 설정을 확인해 주세요.${error?.message ? ` ${error.message}` : ''}`,
      };
    }

    const startedAt = Date.now();
    const result = await WebBrowser.openAuthSessionAsync(data.url, OAUTH_REDIRECT_URL);
    if (result.type === 'success' && result.url) {
      return handleOAuthCallback(result.url);
    }
    // Some Android Custom Tabs dismiss slightly after Linking already received onspaceapp://auth.
    if (lastCallbackStartedAt >= startedAt && lastCallbackPromise) {
      return lastCallbackPromise;
    }
    return { ok: false, code: 'cancelled', message: '로그인이 취소되었습니다.' };
  } catch {
    return {
      ok: false,
      code: 'authorization_failed',
      message: `${label} 로그인 연결에 실패했습니다. 네트워크와 로그인 설정을 확인해 주세요.`,
    };
  }
}

export async function signInWithSocial(provider: OAuthProvider): Promise<OAuthResult> {
  if (provider === 'apple' && Platform.OS === 'ios') {
    return signInWithApple();
  }
  return startBrowserOAuthFlow(provider);
}

export function signInWithGoogle(): Promise<OAuthResult> {
  return signInWithSocial('google');
}

export async function signInWithApple(): Promise<OAuthResult> {
  // On iOS, utilize native Apple Authentication with SHA-256 hashed nonce verification
  if (Platform.OS === 'ios') {
    try {
      const isAvailable = await AppleAuthentication.isAvailableAsync();
      if (isAvailable) {
        const rawNonce = Crypto.randomUUID();
        const hashedNonce = await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          rawNonce,
        );

        const credential = await AppleAuthentication.signInAsync({
          requestedScopes: [
            AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
            AppleAuthentication.AppleAuthenticationScope.EMAIL,
          ],
          nonce: hashedNonce,
        });

        if (!credential.identityToken) {
          return {
            ok: false,
            code: 'apple_missing_token',
            message: 'Apple 인증 토큰을 받지 못했습니다. 다시 시도해 주세요.',
          };
        }

        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.signInWithIdToken({
          provider: 'apple',
          token: credential.identityToken,
          nonce: rawNonce,
        });

        if (error) {
          return {
            ok: false,
            code: 'apple_exchange_failed',
            message: `Apple 인증 확인에 실패했습니다: ${error.message}`,
          };
        }

        // Apple only supplies name and email on initial authorization.
        // Support Apple Private Relay email and extract full name.
        if (data.user) {
          const nameParts = [
            credential.fullName?.familyName,
            credential.fullName?.givenName,
          ].filter(Boolean);

          const fullName =
            nameParts.length > 0
              ? credential.fullName?.familyName && credential.fullName?.givenName
                ? `${credential.fullName.familyName}${credential.fullName.givenName}`
                : nameParts.join(' ')
              : credential.fullName?.nickname || undefined;

          if (fullName || credential.email) {
            try {
              await supabase.auth.updateUser({
                data: {
                  ...(fullName ? { full_name: fullName, username: fullName } : {}),
                  ...(credential.email ? { apple_email: credential.email } : {}),
                },
              });
            } catch {
              // Non-fatal: existing user metadata or profile initialization will take precedence
            }
          }
        }

        return { ok: true };
      }
    } catch (error: any) {
      if (
        error?.code === 'ERR_REQUEST_CANCELED' ||
        error?.message?.includes('canceled') ||
        error?.message?.includes('cancelled')
      ) {
        return { ok: false, code: 'cancelled', message: 'Apple 로그인이 취소되었습니다.' };
      }
      return {
        ok: false,
        code: 'apple_auth_error',
        message: error?.message || 'Apple 로그인 중 오류가 발생했습니다. 다시 시도해 주세요.',
      };
    }
  }

  // Fallback for non-iOS platforms or iOS devices without native Apple Auth
  return startBrowserOAuthFlow('apple');
}

export type AppleWithdrawalCredentialResult =
  | { ok: true; identityToken: string; nonce: string; authorizationCode: string | null }
  | { ok: false; code: 'cancelled' | 'unavailable' | 'failed'; message: string };

export async function requestAppleCredentialForWithdrawal(): Promise<AppleWithdrawalCredentialResult> {
  if (Platform.OS !== 'ios') {
    return { ok: false, code: 'unavailable', message: 'Apple 기기 인증은 iOS에서만 사용할 수 있습니다.' };
  }

  try {
    const isAvailable = await AppleAuthentication.isAvailableAsync();
    if (!isAvailable) {
      return { ok: false, code: 'unavailable', message: '이 기기에서 Apple 인증을 사용할 수 없습니다.' };
    }

    const rawNonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      rawNonce,
    );

    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [],
      nonce: hashedNonce,
    });

    if (!credential.identityToken) {
      return { ok: false, code: 'failed', message: 'Apple 인증 토큰을 받지 못했습니다. 다시 시도해 주세요.' };
    }

    return {
      ok: true,
      identityToken: credential.identityToken,
      nonce: rawNonce,
      authorizationCode: credential.authorizationCode ?? null,
    };
  } catch (error: any) {
    if (
      error?.code === 'ERR_REQUEST_CANCELED' ||
      error?.message?.includes('canceled') ||
      error?.message?.includes('cancelled')
    ) {
      return { ok: false, code: 'cancelled', message: 'Apple 인증이 취소되었습니다.' };
    }
    return {
      ok: false,
      code: 'failed',
      message: error?.message || 'Apple 인증 확인 중 오류가 발생했습니다. 다시 시도해 주세요.',
    };
  }
}

export interface OAuthReauthChallenge {
  provider: 'google' | 'apple';
  url: string;
  codeVerifier: string;
  redirectUrl: string;
}

export type OAuthReauthResult =
  | { ok: true; provider: 'google' | 'apple'; authCode: string; codeVerifier: string }
  | { ok: false; code: 'cancelled' | 'redirecting' | 'failed'; message: string };

export async function prepareOAuthReauthChallenge(
  provider: 'google' | 'apple',
): Promise<OAuthReauthChallenge | null> {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const memMap = new Map<string, string>();
  const ephemeral = createClient(url, key, {
    auth: {
      storage: {
        getItem: (k: string) => memMap.get(k) ?? null,
        setItem: (k: string, v: string) => { memMap.set(k, v); },
        removeItem: (k: string) => { memMap.delete(k); },
      },
      storageKey: 'oblige-reauth-pkce',
      persistSession: true,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  });

  const redirectUrl =
    Platform.OS === 'web' && typeof window !== 'undefined'
      ? `${window.location.origin}/auth`
      : OAUTH_REDIRECT_URL;

  const baseOptions = getOAuthRequestOptions(provider, redirectUrl, true);
  const options =
    provider === 'google'
      ? {
          ...baseOptions,
          queryParams: {
            ...(baseOptions.queryParams ?? {}),
            prompt: 'select_account',
            access_type: 'offline',
          },
        }
      : baseOptions;

  const { data, error } = await ephemeral.auth.signInWithOAuth({ provider, options });
  if (error || !data?.url) return null;

  const rawVerifier = memMap.get('oblige-reauth-pkce-code-verifier');
  if (!rawVerifier) return null;
  let parsed = rawVerifier;
  if (parsed.startsWith('"')) {
    try { parsed = JSON.parse(parsed); } catch { /* Keep raw string value */ }
  }
  const codeVerifier = parsed.split('/')[0];
  if (!codeVerifier) return null;

  return { provider, url: data.url, codeVerifier, redirectUrl };
}

export async function launchOAuthReauthChallenge(
  challenge: OAuthReauthChallenge,
): Promise<OAuthReauthResult> {
  const label = challenge.provider === 'apple' ? 'Apple' : 'Google';
  const startedAt = Date.now();
  let navigatingAway = false;
  reauthInProgress = true;
  lastReauthUrl = null;
  lastReauthUrlAt = 0;

  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        WEB_REAUTH_STORAGE_KEY,
        JSON.stringify({
          provider: challenge.provider,
          codeVerifier: challenge.codeVerifier,
          expiresAt: Date.now() + 300_000,
        }),
      );
    } catch { /* Non-fatal if storage restricted */ }
  }

  try {
    const result = await WebBrowser.openAuthSessionAsync(challenge.url, challenge.redirectUrl);
    const callbackUrl =
      result.type === 'success' && result.url
        ? result.url
        : lastReauthUrlAt >= startedAt && lastReauthUrl
          ? lastReauthUrl
          : null;

    if (!callbackUrl) {
      return { ok: false, code: 'cancelled', message: `${label} 본인 확인이 취소되었습니다.` };
    }

    const cbError = getQueryParam(callbackUrl, 'error') || getQueryParam(callbackUrl, 'error_code');
    if (cbError) {
      return { ok: false, code: 'cancelled', message: `${label} 본인 확인이 취소되었거나 완료되지 않았습니다.` };
    }

    const authCode = getQueryParam(callbackUrl, 'code');
    if (!authCode) {
      return { ok: false, code: 'failed', message: `${label} 재인증 코드를 받지 못했습니다. 다시 시도해 주세요.` };
    }

    return {
      ok: true,
      provider: challenge.provider,
      authCode,
      codeVerifier: challenge.codeVerifier,
    };
  } catch (error: any) {
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      (error?.code === 'ERR_WEB_BROWSER_BLOCKED' || error?.message?.includes('Popup'))
    ) {
      navigatingAway = true;
      reauthInProgress = false;
      window.location.assign(challenge.url);
      return { ok: false, code: 'redirecting', message: `${label} 본인 확인 페이지로 이동합니다.` };
    }
    return {
      ok: false,
      code: 'failed',
      message: `${label} 재인증 창을 열지 못했습니다. 다시 시도해 주세요.`,
    };
  } finally {
    reauthInProgress = false;
    lastReauthUrl = null;
    if (!navigatingAway && Platform.OS === 'web' && typeof window !== 'undefined') {
      clearWebReauthState();
    }
  }
}

export function extractAuthCodeFromUrl(url: string): string | null {
  return getQueryParam(url, 'code');
}
