import { FunctionsHttpError } from '@supabase/supabase-js';
import { getErrorMessage, getSupabaseClient } from '@/core/supabase/supabaseClient';
import { getWellbeingCandidates, type WellbeingMoodId, type WellbeingTrack, type WellbeingFeelingId, type WellbeingCollectionId } from '@/supabase/functions/_shared/wellbeingCatalog';
import { wellbeingLicenseUrl, wellbeingSourceUrl } from '@/features/sound/constants/wellbeing';
import { Linking } from 'react-native';

export type { WellbeingMoodId, WellbeingTrack, WellbeingFeelingId, WellbeingFeeling, WellbeingCollectionId, WellbeingCollection } from '@/supabase/functions/_shared/wellbeingCatalog';
export { wellbeingFeelings, wellbeingCollections, getWellbeingCollectionTracks } from '@/supabase/functions/_shared/wellbeingCatalog';
export interface WellbeingRecommendation { track: WellbeingTrack; reason: string; }
export interface WellbeingRecommendations { mood: WellbeingMoodId; intro: string; tracks: WellbeingRecommendation[]; }
export interface WellbeingPreferences { feeling?: WellbeingFeelingId | null; collection?: WellbeingCollectionId | null; }

export async function requestWellbeingRecommendations(mood: WellbeingMoodId, signal: AbortSignal, preferences: WellbeingPreferences = {}): Promise<WellbeingRecommendations> {
  const { data, error } = await getSupabaseClient().functions.invoke('wellbeing-recommendations', { body: { mood, feeling: preferences.feeling ?? null, collection: preferences.collection ?? null }, signal });
  if (error) {
    let message = getErrorMessage(error);
    if (error instanceof FunctionsHttpError) {
      try {
        const text = await error.context.text();
        try { message = JSON.parse(text).error || text || message; } catch { message = text || message; }
      } catch { /* Preserve the backend error when a response is unavailable. */ }
    }
    throw new Error(message);
  }
  if (data?.mood !== mood || typeof data?.intro !== 'string' || !Array.isArray(data?.recommendations)) throw new Error('AI 음악 추천을 확인하지 못했습니다. 다시 시도해 주세요.');
  if ((preferences.feeling && data.feeling !== preferences.feeling) || (preferences.collection && data.collection !== preferences.collection)) throw new Error('선택한 기분과 컬렉션의 추천을 확인하지 못했습니다. 다시 시도해 주세요.');
  const candidates = getWellbeingCandidates(mood, preferences.collection);
  const seen = new Set<string>();
  const tracks: WellbeingRecommendation[] = [];
  for (const entry of data.recommendations) {
    const track = candidates.find(item => item.id === entry?.trackId);
    if (!track || seen.has(track.id) || typeof entry.reason !== 'string') continue;
    seen.add(track.id);
    tracks.push({ track, reason: entry.reason.slice(0, 100) });
  }
  if (tracks.length !== 3) throw new Error('추천 음원 목록을 읽지 못했습니다. 다시 시도해 주세요.');
  return { mood, intro: data.intro.slice(0, 120), tracks };
}
export function formatSoundTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(safe / 60).toString().padStart(2, '0')}:${(safe % 60).toString().padStart(2, '0')}`;
}
export async function openWellbeingCredits(kind: 'source' | 'license'): Promise<void> {
  await Linking.openURL(kind === 'source' ? wellbeingSourceUrl : wellbeingLicenseUrl);
}
