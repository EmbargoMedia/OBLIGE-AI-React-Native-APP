import { useCallback, useMemo } from 'react';
import { usePathname, useRouter } from 'expo-router';
import { useWellbeingPlayer } from '@/features/sound/hooks/useWellbeingPlayer';
import { useWellbeingSound } from '@/features/sound/hooks/useWellbeingSound';
import type { WellbeingCollectionId, WellbeingTrack } from '@/features/sound/services/wellbeingService';

export function useSoundNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const playback = useWellbeingPlayer();
  const sound = useWellbeingSound();
  const openMood = useCallback(() => router.push('/sound/mood'), [router]);
  const openCollections = useCallback(() => router.push('/sound/collections'), [router]);
  const openRecommendations = useCallback(() => router.push('/sound/recommendations'), [router]);
  const openPlayer = useCallback(() => { if (!pathname.endsWith('/player')) router.push('/sound/player'); }, [router, pathname]);
  const closePlayer = useCallback(() => { if (router.canGoBack()) router.back(); else router.replace('/sound'); }, [router]);
  const openCollection = useCallback((id: WellbeingCollectionId) => {
    router.push({ pathname: '/sound/collection', params: { id } });
  }, [router]);
  const requestRecommendations = useCallback(() => {
    if (!sound.feeling || sound.isRecommending) return;
    sound.recommend(); openRecommendations();
  }, [sound.feeling, sound.isRecommending, sound.recommend, openRecommendations]);
  const playTracks = useCallback((tracks: WellbeingTrack[], index = 0) => {
    if (!tracks.length) return;
    void playback.playQueue(tracks, index); openPlayer();
  }, [playback.playQueue, openPlayer]);
  const playRecommendation = useCallback((index: number) => {
    if (sound.recommendations) playTracks(sound.recommendations.tracks.map(item => item.track), index);
  }, [sound.recommendations, playTracks]);
  const player = useMemo(() => ({ ...playback, openPlayer, closePlayer }), [playback, openPlayer, closePlayer]);
  return { player, openMood, openCollections, openCollection, openRecommendations, openPlayer, closePlayer, requestRecommendations, playTracks, playRecommendation };
}
