import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { withArticleCounts } from '@/features/community/services/articleActivityService';
import type { CommunityFilters, CommunityRegion } from '@/features/community/constants/community';
export interface CommunityCountry { code: string; name: string; language_code: string; region_code: CommunityRegion; }
export interface CommunityLanguage { code: string; name: string; native_name: string; }
export interface CommunityArticle { like_count?: number; comment_count?: number; id: string; slug: string; title: string; summary: string; body: string; author_name: string; article_kind: 'news' | 'blog'; topic: string; country_code: string | null; language_code: string; banner_id: string | null; source_url: string | null; cover_url: string | null; is_sample: boolean; created_at: string; updated_at: string; }
export async function getCommunityCatalogs() {
  const supabase = getSupabaseClient();
  const [countries, languages] = await Promise.all([supabase.from('community_countries').select('code,name,language_code,region_code').order('sort_order').order('name'), supabase.from('community_languages').select('code,name,native_name').order('sort_order')]);
  if (countries.error) throw countries.error;
  if (languages.error) throw languages.error;
  return { countries: (countries.data ?? []) as CommunityCountry[], languages: (languages.data ?? []) as CommunityLanguage[] };
}
export async function getCommunityArticles(search = '', filters: CommunityFilters = {}): Promise<CommunityArticle[]> {
  const makeQuery = () => {
    let query = getSupabaseClient().from('community_articles').select('*').eq('is_published', true);
    if (filters.country && filters.country !== 'all') query = query.or(`country_code.eq.${filters.country},country_code.is.null`);
    if (filters.topic && filters.topic !== 'all') query = query.eq('topic', filters.topic);
    return query.order('created_at', { ascending: false }).limit(100);
  };
  if (!search.trim()) { const { data, error } = await makeQuery(); if (error) throw error; return withArticleCounts((data ?? []) as CommunityArticle[]); }
  const pattern = `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`;
  const results = await Promise.all([makeQuery().ilike('title', pattern), makeQuery().ilike('summary', pattern)]);
  for (const result of results) if (result.error) throw result.error;
  return withArticleCounts(Array.from(new Map(results.flatMap(result => (result.data ?? []) as CommunityArticle[]).map(item => [item.id, item])).values()));
}
export async function getCommunityArticle(selector: { id?: string; slug?: string; banner?: string }): Promise<CommunityArticle | null> {
  let query = getSupabaseClient().from('community_articles').select('*').eq('is_published', true);
  if (selector.id) query = query.eq('id', selector.id);
  else if (selector.slug) query = query.eq('slug', selector.slug);
  else if (selector.banner) query = query.eq('banner_id', selector.banner);
  else throw new Error('콘텐츠 주소가 올바르지 않습니다.');
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data ? (await withArticleCounts([data as CommunityArticle]))[0] : null;
}
