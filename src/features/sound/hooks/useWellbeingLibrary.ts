import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { wellbeingFeelings, wellbeingCollections, getWellbeingCollectionTracks, requestWellbeingRecommendations, type WellbeingFeelingId, type WellbeingCollectionId, type WellbeingRecommendations } from '@/features/sound/services/wellbeingService';
import { useWellbeingFavorites } from '@/features/sound/hooks/useWellbeingFavorites';

interface RecommendationRequest { feeling: WellbeingFeelingId; collection: WellbeingCollectionId | null; }
export function useWellbeingLibrary() {
  const favorites = useWellbeingFavorites();
  const [feelingId, setFeelingId] = useState<WellbeingFeelingId | null>(null);
  const [collectionId, setCollectionId] = useState<WellbeingCollectionId | null>(null);
  const [request, setRequest] = useState<RecommendationRequest | null>(null);
  const [recommendations, setRecommendations] = useState<WellbeingRecommendations | null>(null);
  const [isRecommending, setIsRecommending] = useState(false);
  const [error, setError] = useState('');
  const cache = useRef(new Map<string, WellbeingRecommendations>());
  const feeling = wellbeingFeelings.find(item => item.id === feelingId) ?? null;
  const collection = wellbeingCollections.find(item => item.id === collectionId) ?? null;
  const collectionTracks = useMemo(() => collectionId ? getWellbeingCollectionTracks(collectionId) : [], [collectionId]);
  const clearRecommendation = useCallback(() => { setRequest(null); setRecommendations(null); setError(''); setIsRecommending(false); }, []);
  const chooseFeeling = useCallback((next: WellbeingFeelingId) => {
    if (next !== feelingId) { clearRecommendation(); setFeelingId(next); }
  }, [clearRecommendation, feelingId]);
  const chooseCollection = useCallback((next: WellbeingCollectionId) => {
    if (next !== collectionId) { clearRecommendation(); setCollectionId(next); }
  }, [clearRecommendation, collectionId]);
  const clearCollection = useCallback(() => { clearRecommendation(); setCollectionId(null); }, [clearRecommendation]);
  const recommend = useCallback(() => {
    if (feelingId && !isRecommending) { setIsRecommending(true); setError(''); setRequest({ feeling: feelingId, collection: collectionId }); }
  }, [feelingId, collectionId, isRecommending]);
  const retry = useCallback(() => {
    if (!feelingId || isRecommending) return;
    cache.current.delete(`${feelingId}:${collectionId ?? 'all'}`);
    setIsRecommending(true); setError(''); setRequest({ feeling: feelingId, collection: collectionId });
  }, [feelingId, collectionId, isRecommending]);
  useEffect(() => {
    if (!request) return;
    const selectedFeeling = wellbeingFeelings.find(item => item.id === request.feeling);
    if (!selectedFeeling) return;
    const key = `${request.feeling}:${request.collection ?? 'all'}`;
    const cached = cache.current.get(key);
    if (cached) { setError(''); setRecommendations(cached); setIsRecommending(false); return; }
    let active = true; let timedOut = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 45000);
    setIsRecommending(true); setError(''); setRecommendations(null);
    void requestWellbeingRecommendations(selectedFeeling.mood, controller.signal, { feeling: request.feeling, collection: request.collection }).then(result => {
      if (active) { cache.current.set(key, result); setRecommendations(result); }
    }).catch(reason => {
      if (active) setError(timedOut ? 'AI 선곡이 지연되고 있습니다. 다시 시도해 주세요.' : getErrorMessage(reason));
    }).finally(() => { clearTimeout(timeout); if (active) setIsRecommending(false); });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [request]);
  return { ...favorites, feelings: wellbeingFeelings, collections: wellbeingCollections, feeling, feelingId, collection, collectionId, collectionTracks, recommendations, isRecommending, error, chooseFeeling, chooseCollection, clearCollection, recommend, retry };
}
export type WellbeingLibraryValue = ReturnType<typeof useWellbeingLibrary>;
