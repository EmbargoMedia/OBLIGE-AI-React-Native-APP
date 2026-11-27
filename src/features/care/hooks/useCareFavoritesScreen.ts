import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import type { CarePlace } from '@/features/care/constants/careLounge';
import { useCareFavorites } from '@/features/care/hooks/useCareFavorites';
export function useCareFavoritesScreen() {
  const favorites = useCareFavorites();
  const [selectedPlace, setSelectedPlace] = useState<CarePlace | null>(null);
  const closePlace = useCallback(() => setSelectedPlace(null), []);
  return { favorites, selectedPlace, selectPlace: setSelectedPlace, closePlace };
}
export function useCareFavoritesNavigation() {
  const router = useRouter();
  const openFavorites = useCallback(() => router.push('/care-favorites'), [router]);
  return { openFavorites };
}
