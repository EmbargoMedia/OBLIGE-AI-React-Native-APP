import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { isLocalDataClearing, registerLocalDataDrain, waitForLocalDataIdle } from '@/core/storage/localDataLifecycleService';
import { loadWellbeingFavorites, saveWellbeingFavorites } from '@/features/sound/services/wellbeingFavoritesService';
import { wellbeingCollections, type WellbeingCollectionId } from '@/features/sound/services/wellbeingService';

export function useWellbeingFavorites() {
  const { localDataVersion } = useAuth();
  const cleanupVersion = useRef(localDataVersion);
  const [favoriteIds, setFavoriteIds] = useState<WellbeingCollectionId[]>([]);
  const [favoritesReady, setFavoritesReady] = useState(false);
  const [favoritesLoading, setFavoritesLoading] = useState(true);
  const [favoritesSaving, setFavoritesSaving] = useState(false);
  const [favoritesError, setFavoritesError] = useState('');
  const mounted = useRef(false);
  const idsRef = useRef<WellbeingCollectionId[]>([]);
  const busyRef = useRef(false);
  const readyRef = useRef(false);
  const restoreFavorites = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setFavoritesLoading(true); setFavoritesError('');
    try {
      const saved = await loadWellbeingFavorites();
      if (!mounted.current) return;
      idsRef.current = saved; readyRef.current = true;
      setFavoriteIds(saved); setFavoritesReady(true);
    } catch (reason) {
      if (mounted.current) setFavoritesError(reason instanceof Error ? reason.message : '즐겨찾기를 불러오지 못했습니다. 다시 시도해 주세요.');
    } finally {
      busyRef.current = false;
      if (mounted.current) setFavoritesLoading(false);
    }
  }, []);
  useEffect(() => { mounted.current = true; void restoreFavorites(); return () => { mounted.current = false; }; }, [restoreFavorites]);
  useEffect(() => registerLocalDataDrain(() => waitForLocalDataIdle(() => busyRef.current)), []);
  useEffect(() => {
    if (cleanupVersion.current === localDataVersion) return;
    cleanupVersion.current = localDataVersion; idsRef.current = []; readyRef.current = false;
    setFavoriteIds([]); setFavoritesReady(false); void restoreFavorites();
  }, [localDataVersion, restoreFavorites]);
  const toggleFavorite = useCallback(async (id: WellbeingCollectionId) => {
    if (!readyRef.current || busyRef.current || isLocalDataClearing()) return;
    busyRef.current = true;
    const previous = idsRef.current;
    const next = previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id];
    idsRef.current = next; setFavoriteIds(next); setFavoritesSaving(true); setFavoritesError('');
    try { await saveWellbeingFavorites(next); }
    catch {
      idsRef.current = previous;
      if (mounted.current) { setFavoriteIds(previous); setFavoritesError('즐겨찾기를 저장하지 못해 이전 상태로 되돌렸습니다. 다시 눌러 주세요.'); }
    } finally { busyRef.current = false; if (mounted.current) setFavoritesSaving(false); }
  }, []);
  const dismissFavoritesError = useCallback(() => setFavoritesError(''), []);
  const favoriteCollections = useMemo(() => favoriteIds.flatMap(id => {
    const collection = wellbeingCollections.find(item => item.id === id);
    return collection ? [collection] : [];
  }), [favoriteIds]);
  return { favoriteIds, favoriteCollections, favoritesReady, favoritesLoading, favoritesSaving, favoritesError, toggleFavorite, restoreFavorites, dismissFavoritesError };
}
