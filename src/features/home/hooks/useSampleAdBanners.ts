import { useCallback, useMemo } from 'react';
import { useRouter } from 'expo-router';
import { getHomeMedia } from '@/features/home/services/homeService';

export function useSampleAdBanners() {
  const router = useRouter();
  const banners = useMemo(() => getHomeMedia().banners, []);
  const openBanner = useCallback((banner: string) => {
    router.push({ pathname: '/(tabs)/article', params: { banner } });
  }, [router]);
  return { banners, openBanner };
}
