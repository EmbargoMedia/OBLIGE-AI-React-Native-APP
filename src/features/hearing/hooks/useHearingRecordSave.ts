import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { useWellness } from '@/features/wellness/hooks/useWellness';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
import type { HearingResult } from '@/features/hearing/constants/hearingTest';
import { getHearingRecordKey } from '@/features/wellness/services/wellnessService';
export function useHearingRecordSave(result: HearingResult) {
  const wellness = useWellness(); const membership = useMembershipAccess(); const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  useEffect(() => { setAgreed(false); }, [result, wellness.userId]);
  const saved = wellness.screenings.some(item => item.client_record_key === getHearingRecordKey(result));
  const permitted = wellness.preferences.health_storage_consent;
  const save = useCallback(async () => {
    if (!wellness.connected) { await wellness.saveHearing(result); return; }
    if (wellness.loading || wellness.busy || saved || (!agreed && !permitted)) return;
    if (!permitted && !await wellness.updatePreferences({ health_storage_consent: true })) return;
    await wellness.saveHearing(result);
  }, [wellness.connected, wellness.loading, wellness.busy, wellness.updatePreferences, wellness.saveHearing, result, saved, agreed, permitted]);
  const openHistory = useCallback(() => router.push('/hearing-history'), [router]);
  return { ...wellness, canAccessUi: membership.canAccessUi, previewMode: membership.previewMode, saved, agreed, setAgreed, permitted, save, openHistory, openMembership: membership.openMembership };
}
