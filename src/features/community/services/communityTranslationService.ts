import { FunctionsHttpError } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { registerInMemoryCacheClearer } from '@/core/auth/services/sessionCleanupService';
export interface TranslationRef { id: string; kind: 'post' | 'article' | 'comment'; mode: 'preview' | 'full'; version: string; }
export interface TranslatedFields { title?: string; body?: string; summary?: string; author?: string; }
export function translationKey(ref: Pick<TranslationRef, 'id' | 'kind' | 'mode'>): string { return `${ref.kind}:${ref.id}:${ref.mode}`; }
const cache = new Map<string, { fields: TranslatedFields; expires: number }>();
export function clearCommunityTranslationCache(): void { cache.clear(); }
registerInMemoryCacheClearer(clearCommunityTranslationCache);
export async function translateCommunityContent(refs: TranslationRef[], language: string, cancelled: () => boolean = () => false): Promise<Record<string, TranslatedFields>> {
  const output: Record<string, TranslatedFields> = {};
  const missing: TranslationRef[] = [];
  for (const ref of refs) {
    const cached = cache.get(`${language}:${translationKey(ref)}:${ref.version}`);
    if (cached && cached.expires > Date.now()) output[translationKey(ref)] = cached.fields;
    else missing.push(ref);
  }
  // Smaller sequential batches keep translation responses bounded on mobile.
  for (let offset = 0; offset < missing.length; offset += 8) {
    if (cancelled()) return output;
    const batch = missing.slice(offset, offset + 8);
    const { data, error } = await getSupabaseClient().functions.invoke('community-translation', { body: { language, items: batch.map(({ id, kind, mode }) => ({ id, kind, mode })) } });
    if (error) {
      let message = error.message;
      if (error instanceof FunctionsHttpError) { try { const raw = await error.context.text(); try { message = JSON.parse(raw).error ?? raw; } catch { message = raw || message; } } catch { /* preserve network message */ } }
      throw new Error(message);
    }
    if (data?.error) throw new Error(data.error);
    if (!Array.isArray(data?.items)) throw new Error('번역 응답을 확인하지 못했습니다.');
    for (const ref of batch) {
      const match = data.items.find((item: { key: string; fields: TranslatedFields }) => item.key === translationKey(ref));
      if (!match?.fields) throw new Error('일부 번역이 누락되었습니다.');
      output[translationKey(ref)] = match.fields;
      if (cache.size >= 500) cache.delete(cache.keys().next().value as string);
      cache.set(`${language}:${translationKey(ref)}:${ref.version}`, { fields: match.fields, expires: Date.now() + 1800000 });
    }
  }
  return output;
}
