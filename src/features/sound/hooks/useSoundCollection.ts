import { useCallback, useMemo } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { wellbeingCollections, getWellbeingCollectionTracks } from '@/features/sound/services/wellbeingService';
import { useWellbeingSound } from '@/features/sound/hooks/useWellbeingSound';
import { useSoundNavigation } from '@/features/sound/hooks/useSoundNavigation';

export function useSoundCollection() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const collectionId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();
  const sound = useWellbeingSound();
  const navigation = useSoundNavigation();
  const collection = wellbeingCollections.find(item => item.id === collectionId) ?? null;
  const tracks = useMemo(() => collection ? getWellbeingCollectionTracks(collection.id) : [], [collection]);
  const play = useCallback((index = 0) => navigation.playTracks(tracks, index), [navigation.playTracks, tracks]);
  const useForRecommendation = useCallback(() => {
    if (!collection) return;
    sound.chooseCollection(collection.id);
    router.replace('/sound/mood');
  }, [collection, sound.chooseCollection, router]);
  const toggleFavorite = useCallback(() => { if (collection) void sound.toggleFavorite(collection.id); }, [collection, sound.toggleFavorite]);
  return { collection, tracks, play, useForRecommendation, toggleFavorite, favorite: collection ? sound.favoriteIds.includes(collection.id) : false, favoriteDisabled: !sound.favoritesReady || sound.favoritesSaving, favoritesError: sound.favoritesError, retryFavorites: sound.restoreFavorites, favoritesReady: sound.favoritesReady, player: navigation.player, openCollections: navigation.openCollections };
}
