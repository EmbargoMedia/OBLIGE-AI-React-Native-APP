import { Platform } from 'react-native';
import { nativeSecureStorage } from '@/core/storage/secureStorage';

const PROVIDER_TOKENS_KEY = 'oblige.oauth.provider-tokens.v1';

export interface StoredProviderTokens {
  userId: string;
  googleToken?: string;
  appleToken?: string;
  appleFlow?: 'oauth_web' | 'ios_native';
  updatedAt: number;
}

async function readRaw(): Promise<string | null> {
  if (Platform.OS !== 'web') {
    return nativeSecureStorage.getItem(PROVIDER_TOKENS_KEY);
  }
  try {
    return typeof window !== 'undefined' && window.sessionStorage
      ? window.sessionStorage.getItem(PROVIDER_TOKENS_KEY)
      : null;
  } catch {
    return null;
  }
}

async function writeRaw(value: string | null): Promise<void> {
  if (Platform.OS !== 'web') {
    if (value === null) {
      await nativeSecureStorage.removeItem(PROVIDER_TOKENS_KEY);
    } else {
      await nativeSecureStorage.setItem(PROVIDER_TOKENS_KEY, value);
    }
    return;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (value === null) {
        window.sessionStorage.removeItem(PROVIDER_TOKENS_KEY);
      } else {
        window.sessionStorage.setItem(PROVIDER_TOKENS_KEY, value);
      }
    }
  } catch {
    // Non-fatal in private browsing or SSR environments.
  }
}

/**
 * Captures transient OAuth provider tokens returned at Supabase sign-in/refresh,
 * scoped strictly to userId so they can be revoked upon account withdrawal.
 */
export async function saveProviderTokens(
  userId: string,
  provider: string | undefined,
  providerToken?: string | null,
  providerRefreshToken?: string | null,
): Promise<void> {
  if (!userId || (provider !== 'google' && provider !== 'apple')) return;
  const bestToken = (providerRefreshToken || providerToken || '').trim();
  if (!bestToken) return;

  try {
    const existingRaw = await readRaw();
    let current: StoredProviderTokens | null = null;
    if (existingRaw) {
      try {
        const parsed = JSON.parse(existingRaw) as StoredProviderTokens;
        if (parsed && parsed.userId === userId) {
          current = parsed;
        }
      } catch {
        current = null;
      }
    }

    const next: StoredProviderTokens = {
      userId,
      googleToken: current?.googleToken,
      appleToken: current?.appleToken,
      appleFlow: current?.appleFlow,
      updatedAt: Date.now(),
    };

    if (provider === 'google') {
      // Prefer refresh tokens over short-lived access tokens if already stored.
      if (providerRefreshToken || !next.googleToken) {
        next.googleToken = bestToken;
      }
    } else if (provider === 'apple') {
      if (providerRefreshToken || !next.appleToken) {
        next.appleToken = bestToken;
        next.appleFlow = 'oauth_web';
      }
    }

    await writeRaw(JSON.stringify(next));
  } catch {
    // Non-fatal: server-side email verification & deletion still remain available.
  }
}

export async function getProviderTokens(
  userId: string,
): Promise<{ googleToken?: string; appleToken?: string; appleFlow?: 'oauth_web' | 'ios_native' } | null> {
  if (!userId) return null;
  try {
    const raw = await readRaw();
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredProviderTokens;
    if (!parsed || parsed.userId !== userId) return null;
    return {
      ...(parsed.googleToken ? { googleToken: parsed.googleToken } : {}),
      ...(parsed.appleToken ? { appleToken: parsed.appleToken } : {}),
      ...(parsed.appleFlow ? { appleFlow: parsed.appleFlow } : {}),
    };
  } catch {
    return null;
  }
}

export async function clearProviderTokens(): Promise<void> {
  try {
    await writeRaw(null);
  } catch {
    // Preserve clean logout state even when secure storage fails.
  }
}
