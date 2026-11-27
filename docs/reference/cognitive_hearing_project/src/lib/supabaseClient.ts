import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.types';

// Vite exposes variables prefixed with VITE_ via import.meta.env.
//   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
//   VITE_SUPABASE_ANON_KEY=<your-anon-public-key>

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  rawUrl &&
  rawAnonKey &&
  typeof rawUrl === 'string' &&
  rawUrl.startsWith('http') &&
  !rawUrl.includes('placeholder')
);

const supabaseUrl = isSupabaseConfigured ? rawUrl : 'https://mock.supabase.co';
const supabaseAnonKey = isSupabaseConfigured ? rawAnonKey : 'mock-anon-key';

if (!isSupabaseConfigured) {
  console.warn(
    '[OBLIGE AI] Supabase environment variables not configured. Operating in local / mock persistence mode.'
  );
}

/**
 * Typed Supabase client. Table, column and RPC names are checked against
 * src/types/database.types.ts. Only the public anon key belongs in the browser.
 */
export const supabase: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl,
  supabaseAnonKey,
);

export default supabase;