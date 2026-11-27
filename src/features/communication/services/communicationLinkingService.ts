import { Linking, Platform } from 'react-native';
import {
  isAllowedExternalUrl,
  planExternalTargetSelection,
} from '@/features/communication/services/communicationPolicyService';

export interface DefensiveOpenResult {
  opened: boolean;
  mode: 'native_app' | 'web_fallback' | 'unavailable';
  openedUrl: string | null;
}

/**
 * Safely checks whether an external URL or messaging scheme can be opened.
 * Prevents iOS/Android crashes when external apps are missing or schemes are undeclared.
 */
export async function safeCanOpenURL(url: string): Promise<boolean> {
  if (!isAllowedExternalUrl(url)) {
    return false;
  }

  if (Platform.OS === 'web') {
    return /^https?:/i.test(url.trim());
  }

  try {
    return await Linking.canOpenURL(url);
  } catch {
    return false;
  }
}

/**
 * Checks canOpenURL before calling openURL and absorbs platform errors safely.
 */
export async function safeOpenURL(url: string): Promise<boolean> {
  const canOpen = await safeCanOpenURL(url);
  if (!canOpen) {
    return false;
  }

  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

export async function resolveAvailableExternalUrl(candidates: string[]): Promise<string | null> {
  for (const candidate of candidates) {
    if (await safeCanOpenURL(candidate)) {
      return candidate;
    }
  }
  return null;
}

export async function openWithDefensiveFallback(input: {
  nativeSchemes: string[];
  webUrl: string | null;
}): Promise<DefensiveOpenResult> {
  const canOpenMap: Record<string, boolean> = {};

  if (Platform.OS !== 'web') {
    for (const scheme of input.nativeSchemes) {
      canOpenMap[scheme] = await safeCanOpenURL(scheme);
    }
  }

  if (input.webUrl) {
    canOpenMap[input.webUrl] = await safeCanOpenURL(input.webUrl);
  }

  const planned = planExternalTargetSelection({
    platformOS: Platform.OS,
    nativeSchemes: input.nativeSchemes,
    webUrl: input.webUrl,
    canOpenMap,
  });

  if (planned && (await safeOpenURL(planned.url))) {
    return {
      opened: true,
      mode: planned.mode,
      openedUrl: planned.url,
    };
  }

  // If preferred target failed at launch time, try secondary web fallback if not already tried.
  if (
    planned?.mode === 'native_app' &&
    input.webUrl &&
    input.webUrl !== planned.url &&
    (await safeOpenURL(input.webUrl))
  ) {
    return {
      opened: true,
      mode: 'web_fallback',
      openedUrl: input.webUrl,
    };
  }

  return {
    opened: false,
    mode: 'unavailable',
    openedUrl: null,
  };
}
