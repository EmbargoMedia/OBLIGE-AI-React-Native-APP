import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { careRoutes, type CarePage } from '@/features/care/constants/careLounge';
export function useCareLoungeNavigation() {
  const router = useRouter();
  const openPage = useCallback((page: CarePage) => router.navigate(careRoutes[page]), [router]);
  const openHome = useCallback(() => router.navigate('/(tabs)'), [router]);
  return { openPage, openHome };
}
