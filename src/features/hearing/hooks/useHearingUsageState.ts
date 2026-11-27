import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { beginHearingUsage, evaluateHearingUsage, getHearingUsageRecord, type HearingUsageStatus } from '@/features/hearing/services/hearingUsageService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { hearingPreReleaseAccess } from '@/features/hearing/constants/hearingUsage';
export function useHearingUsageState(member: boolean, membershipLoading: boolean, identity: string | null) {
  const { localDataVersion } = useAuth();
  const [status, setStatus] = useState<HearingUsageStatus | null>(() => hearingPreReleaseAccess ? evaluateHearingUsage({ version: 1, starts: [] }, member) : null);
  const [loading, setLoading] = useState(!hearingPreReleaseAccess);
  const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [admitted, setAdmitted] = useState(false);
  const lock = useRef(false); const active = useRef(false); const mounted = useRef(false);
  const revision = useRef(0); const loadRevision = useRef(0);
  const suspendedGuest = useRef(false); const previousIdentity = useRef(identity); const resumeGuest = useRef(false); const cleanupVersion = useRef(localDataVersion);
  const refresh = useCallback(async () => {
    const request = ++loadRevision.current;
    try {
      const record = await getHearingUsageRecord(); const value = evaluateHearingUsage(record, member);
      if (mounted.current && request === loadRevision.current) { setStatus(value); setError(''); }
    } catch (reason) { if (mounted.current && request === loadRevision.current) { setStatus(null); setError(getErrorMessage(reason)); } }
    finally { if (mounted.current && request === loadRevision.current) setLoading(false); }
  }, [member]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; ++revision.current; ++loadRevision.current; }; }, []);
  // Capture the existing visitor admission BEFORE clearing account usage state.
  useEffect(() => {
    const cleanup = cleanupVersion.current !== localDataVersion; cleanupVersion.current = localDataVersion;
    if (cleanup) { suspendedGuest.current = false; resumeGuest.current = false; }
    else {
      if (previousIdentity.current === null && identity !== null) suspendedGuest.current = active.current;
      if (previousIdentity.current !== null && identity === null) { resumeGuest.current = suspendedGuest.current; suspendedGuest.current = false; }
    }
    previousIdentity.current = identity;
  }, [identity, localDataVersion]);
  useEffect(() => {
    if (hearingPreReleaseAccess) return;
    ++revision.current; ++loadRevision.current; active.current = false; lock.current = false;
    setAdmitted(false); setBusy(false); setLoading(true); setStatus(null); setError(''); void refresh();
  }, [identity, member, refresh, localDataVersion]);
  useEffect(() => {
    if (hearingPreReleaseAccess) return;
    const timer = setInterval(() => { if (!lock.current) void refresh(); }, 60000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active' && !lock.current) void refresh(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [refresh]);
  const begin = useCallback(async (): Promise<boolean> => {
    if (lock.current || (!hearingPreReleaseAccess && (loading || membershipLoading))) return false;
    if (active.current) return true;
    lock.current = true; setBusy(true); setError(''); const operation = revision.current; ++loadRevision.current;
    try {
      const result = await beginHearingUsage(member);
      if (!mounted.current || operation !== revision.current) return false;
      setStatus(evaluateHearingUsage(result.record, member));
      if (result.started) { active.current = true; setAdmitted(true); }
      return result.started;
    } catch (reason) { if (mounted.current && operation === revision.current) { setStatus(null); setError(getErrorMessage(reason)); } return false; }
    finally { if (mounted.current && operation === revision.current) { lock.current = false; setBusy(false); } }
  }, [member, loading, membershipLoading]);
  const release = useCallback(() => {
    ++revision.current; active.current = false; lock.current = false;
    // Resume only an already-counted visitor draft; never add a second start.
    if (resumeGuest.current) { resumeGuest.current = false; active.current = true; setAdmitted(true); }
    else setAdmitted(false);
    setBusy(false); void refresh();
  }, [refresh]);
  return { status, previewMode: hearingPreReleaseAccess, loading: !hearingPreReleaseAccess && (loading || membershipLoading), busy, error, admitted, canEnter: hearingPreReleaseAccess || admitted || Boolean(status?.allowed), begin, release, refresh };
}
