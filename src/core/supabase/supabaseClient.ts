import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import { nativeSecureStorage } from '@/core/storage/secureStorage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let client: SupabaseClient | null = null;
const storage = {
  async getItem(key: string) {
    if (Platform.OS !== 'web') return nativeSecureStorage.getItem(key);
    try { return typeof window !== 'undefined' ? window.localStorage.getItem(key) : null; } catch { return null; }
  },
  async setItem(key: string, value: string) {
    if (Platform.OS !== 'web') return nativeSecureStorage.setItem(key, value);
    try { if (typeof window !== 'undefined') window.localStorage.setItem(key, value); } catch { /* Storage can be unavailable in private browsing. */ }
  },
  async removeItem(key: string) {
    if (Platform.OS !== 'web') return nativeSecureStorage.removeItem(key);
    try { if (typeof window !== 'undefined') window.localStorage.removeItem(key); } catch { /* Keep sign-out functional when browser storage is unavailable. */ }
  },
};
export function getSupabaseClient(): SupabaseClient {
  if (client) return client;
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Supabase 연결 설정을 불러오지 못했습니다. 연결 상태를 확인한 뒤 앱을 다시 열어 주세요.');
  client = createClient(url, key, { auth: { storage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce' } });
  return client;
}
export function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message);
  return typeof error === 'string' ? error : '요청을 처리하지 못했습니다. 다시 시도해 주세요.';
}
