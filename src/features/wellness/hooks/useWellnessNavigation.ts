import { useCallback } from 'react';
import { useRouter } from 'expo-router';
export function useWellnessNavigation() {
  const router = useRouter();
  const openDashboard = useCallback(() => router.push('/wellness-dashboard'), [router]);
  const openHearing = useCallback(() => router.push('/hearing-history'), [router]);
  const openCognition = useCallback(() => router.push('/cognition-history'), [router]);
  const openPlans = useCallback(() => router.push('/membership-plans'), [router]);
  return { openDashboard, openHearing, openCognition, openPlans };
}
