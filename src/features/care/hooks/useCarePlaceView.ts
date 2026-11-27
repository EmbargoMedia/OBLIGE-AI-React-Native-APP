import { useCallback, useMemo } from 'react';
import type { CarePlace } from '@/features/care/constants/careLounge';
import { getCarePlaceDisplayName } from '@/features/care/services/careFavoritesService';
import { useCareFavorites } from '@/features/care/hooks/useCareFavorites';
export function useCarePlaceView(place: CarePlace) {
  const favorites = useCareFavorites();
  const name = useMemo(() => getCarePlaceDisplayName(place), [place]);
  const saved = favorites.savedIds.includes(place.id);
  const toggleFavorite = useCallback(() => { void favorites.toggle(place); }, [favorites.toggle, place]);
  return { name, saved, toggleFavorite, disabled: !favorites.ready || favorites.loading || favorites.busy };
}
