import { useCallback } from 'react';
import { useRouter } from 'expo-router';
export function useDeviceHealthNavigation() {
  const router = useRouter();
  const openPrivacy = useCallback(() => router.push('/device-health-privacy'), [router]);
  return { openPrivacy };
}
