import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { authorizeDeviceHealth, getDeviceHealthAvailability, openDeviceHealthSettings, readDeviceHealth } from '@/features/wellness/services/deviceHealthService';
import { deviceHealthStats, healthLocalDate } from '@/features/wellness/services/deviceHealthDataService';
import { deviceHealthRefreshMilliseconds, type DeviceHealthSnapshot, type HealthAvailability } from '@/features/wellness/constants/deviceHealth';

interface HealthState { owner: string | null; snapshot: DeviceHealthSnapshot | null; enabled: boolean; busy: boolean; error: string; }
export function useDeviceHealthState() {
  const { user, localDataVersion } = useAuth(); const userId = user?.id ?? null;
  const identity = useRef(userId); identity.current = userId;
  const mounted = useRef(true); const revision = useRef(0); const lock = useRef(false); const enabled = useRef(false);
  const [availability, setAvailability] = useState<HealthAvailability | null>(null);
  const [state, setState] = useState<HealthState>({ owner: userId, snapshot: null, enabled: false, busy: false, error: '' });
  const [todayDate, setTodayDate] = useState(() => healthLocalDate());
  useEffect(() => {
    mounted.current = true;
    void getDeviceHealthAvailability().then(value => { if (mounted.current) setAvailability(value); });
    return () => { mounted.current = false; ++revision.current; enabled.current = false; };
  }, []);
  useEffect(() => {
    ++revision.current; lock.current = false; enabled.current = false;
    setState({ owner: userId, snapshot: null, enabled: false, busy: false, error: '' });
    setTodayDate(healthLocalDate());
  }, [userId, localDataVersion]);
  const runRead = useCallback(async (requestAuthorization: boolean): Promise<void> => {
    if (lock.current || (!requestAuthorization && !enabled.current)) return;
    const token = ++revision.current; const owner = userId; lock.current = true;
    const current = () => mounted.current && token === revision.current && identity.current === owner;
    setState(previous => ({ ...previous, owner, busy: true, error: '' }));
    try {
      const support = await getDeviceHealthAvailability();
      if (!current()) return;
      setAvailability(support);
      if (support.status !== 'ready') throw new Error(support.message);
      if (requestAuthorization) {
        await authorizeDeviceHealth();
        if (!current()) return;
        enabled.current = true;
      }
      const snapshot = await readDeviceHealth();
      if (current()) { setTodayDate(healthLocalDate()); setState({ owner, snapshot, enabled: true, busy: false, error: '' }); }
    } catch (reason) {
      if (current()) setState({ owner, snapshot: null, enabled: enabled.current, busy: false, error: reason instanceof Error ? reason.message : '기기 건강 정보를 읽지 못했습니다. 권한과 연결 상태를 확인해 주세요.' });
    } finally { if (current()) { lock.current = false; setState(previous => ({ ...previous, busy: false })); } }
  }, [userId, localDataVersion]);
  const connect = useCallback(() => runRead(true), [runRead]);
  const refresh = useCallback(() => runRead(false), [runRead]);
  const disconnect = useCallback(() => {
    ++revision.current; lock.current = false; enabled.current = false;
    setState({ owner: userId, snapshot: null, enabled: false, busy: false, error: '' });
  }, [userId, localDataVersion]);
  const openSettings = useCallback(async () => {
    try { await openDeviceHealthSettings(); }
    catch (reason) { if (mounted.current) setState(previous => ({ ...previous, error: reason instanceof Error ? reason.message : '건강 앱 설정을 열지 못했습니다.' })); }
  }, []);
  useEffect(() => {
    const activeRefresh = () => { if (!mounted.current) return; setTodayDate(healthLocalDate()); if (AppState.currentState === 'active' && enabled.current) void refresh(); };
    const subscription = AppState.addEventListener('change', status => { if (status === 'active') activeRefresh(); });
    const timer = setInterval(activeRefresh, deviceHealthRefreshMilliseconds);
    return () => { subscription.remove(); clearInterval(timer); };
  }, [refresh]);
  const visible = state.owner === userId;
  const snapshot = visible ? state.snapshot : null;
  const days = snapshot?.days ?? [];
  const stats = useMemo(() => deviceHealthStats(days), [snapshot, todayDate]);
  const today = days.find(day => day.record_date === todayDate);
  const hasData = days.some(day => day.steps !== null || day.sleep_minutes !== null);
  return { availability, snapshot, days, stats, today, hasData, enabled: visible && state.enabled, busy: visible && state.busy, error: visible ? state.error : '', connect, refresh, disconnect, openSettings };
}
