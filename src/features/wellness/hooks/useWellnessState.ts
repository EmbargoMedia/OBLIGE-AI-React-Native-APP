import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { loadWellness, emptyWellnessSnapshot, saveWellnessPreferences, saveDailyRecord, saveHearingSnapshot, deleteWellnessRecord, getLocalDate, type WellnessPreferences, type WellnessSnapshot, type DailyRecord, type ScreeningRecord } from '@/features/wellness/services/wellnessService';
import type { HearingResult } from '@/features/hearing/constants/hearingTest';
import type { CognitionResult } from '@/features/cognition/constants/cognition';
import { saveCognitionSnapshot } from '@/features/cognition/services/cognitionService';
export function useWellnessState() {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const currentId = useRef(userId); currentId.current = userId;
  const revision = useRef(0); const lock = useRef(false);
  const [state, setState] = useState<{ owner: string | null; snapshot: WellnessSnapshot }>({ owner: null, snapshot: emptyWellnessSnapshot('') });
  const [loading, setLoading] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const reload = useCallback(async () => {
    if (!userId || lock.current) return;
    const token = ++revision.current; setLoading(true); setError('');
    try { const snapshot = await loadWellness(userId); if (currentId.current === userId && revision.current === token) setState({ owner: userId, snapshot }); }
    catch (reason) { if (currentId.current === userId && revision.current === token) setError(getErrorMessage(reason)); }
    finally { if (currentId.current === userId && revision.current === token) setLoading(false); }
  }, [userId]);
  useEffect(() => {
    ++revision.current; lock.current = false; setState({ owner: userId, snapshot: emptyWellnessSnapshot(userId ?? '') }); setError(''); setNotice(''); setBusy(false); setLoading(false);
    if (userId) void reload();
    return () => { ++revision.current; };
  }, [userId, reload]);
  useEffect(() => { const sub = AppState.addEventListener('change', status => { if (status === 'active') void reload(); }); return () => sub.remove(); }, [reload]);
  const mutate = useCallback(async <T,>(operation: (id: string) => Promise<T>, apply: (previous: WellnessSnapshot, data: T) => WellnessSnapshot, success: string): Promise<boolean> => {
    if (!userId) { setError('화면은 로그인 없이 이용할 수 있습니다. 계정에 기록을 저장하려면 로그인해 주세요. 현재 입력은 서버에 저장되지 않았습니다.'); return false; }
    if (lock.current) return false;
    lock.current = true; const token = ++revision.current; setBusy(true); setLoading(false); setError(''); setNotice('');
    try {
      const data = await operation(userId);
      if (currentId.current !== userId || token !== revision.current) return false;
      setState(previous => ({ owner: userId, snapshot: apply(previous.owner === userId ? previous.snapshot : emptyWellnessSnapshot(userId), data) }));
      setNotice(success); return true;
    } catch (reason) { if (currentId.current === userId && token === revision.current) setError(getErrorMessage(reason)); return false; }
    finally { if (currentId.current === userId && token === revision.current) { lock.current = false; setBusy(false); } }
  }, [userId]);
  const updatePreferences = useCallback((patch: Partial<Pick<WellnessPreferences, 'step_goal' | 'bedtime_goal' | 'wake_time_goal' | 'health_storage_consent'>>) => mutate(id => {
    const previous = state.owner === id ? state.snapshot.preferences : emptyWellnessSnapshot(id).preferences;
    return saveWellnessPreferences(id, { step_goal: previous.step_goal, bedtime_goal: previous.bedtime_goal, wake_time_goal: previous.wake_time_goal, health_storage_consent: previous.health_storage_consent, ...patch });
  }, (previous, data) => ({ ...previous, preferences: data }), patch.health_storage_consent === false ? '저장 동의를 철회했습니다. 기존 기록은 직접 삭제할 수 있습니다.' : '설정을 저장했습니다.'), [mutate, state]);
  const saveDaily = useCallback((input: { record_date: string; steps: number | null; sleep_minutes: number | null }) => mutate(id => saveDailyRecord(id, input), (previous, data: DailyRecord) => {
    const since = new Date(); since.setDate(since.getDate() - 89);
    return { ...previous, daily: [data, ...previous.daily.filter(item => item.record_date !== data.record_date)].filter(item => item.record_date >= getLocalDate(since)).sort((a, b) => b.record_date.localeCompare(a.record_date)) };
  }, '걸음 수·수면 기록을 저장했습니다.'), [mutate]);
  const saveHearing = useCallback((result: HearingResult) => mutate(id => saveHearingSnapshot(id, result), (previous, data: ScreeningRecord) => {
    const exists = previous.screenings.some(item => item.id === data.id);
    return { ...previous, screenings: [data, ...previous.screenings.filter(item => item.id !== data.id)].sort((a, b) => b.completed_at.localeCompare(a.completed_at)), counts: { ...previous.counts, hearing: previous.counts.hearing + (exists ? 0 : 1) } };
  }, '청력 기록을 저장했습니다. 청력 기록 섹션과 건강 대시보드에 반영됩니다.'), [mutate]);
  const saveCognition = useCallback((result: CognitionResult) => mutate(id => saveCognitionSnapshot(id, result), (previous, data: ScreeningRecord) => {
    const exists = previous.screenings.some(item => item.id === data.id);
    return { ...previous, screenings: [data, ...previous.screenings.filter(item => item.id !== data.id)].sort((a, b) => b.completed_at.localeCompare(a.completed_at)), counts: { ...previous.counts, cognition: previous.counts.cognition + (exists ? 0 : 1) } };
  }, '인지 활동 기록을 저장했습니다. 인지 기록과 건강 대시보드에 반영됩니다.'), [mutate]);
  const removeRecord = useCallback((kind: 'daily' | 'screening', id: string) => mutate(owner => deleteWellnessRecord(owner, kind, id), previous => {
    const record = previous.screenings.find(item => item.id === id);
    return kind === 'daily' ? { ...previous, daily: previous.daily.filter(item => item.id !== id) } : { ...previous, screenings: previous.screenings.filter(item => item.id !== id), counts: record ? { ...previous.counts, [record.screening_kind]: Math.max(0, previous.counts[record.screening_kind] - 1) } : previous.counts };
  }, '기록을 삭제했습니다.'), [mutate]);
  const visible = state.owner === userId;
  return { userId, connected: Boolean(userId), ready: visible && !authLoading && !loading && !error, ...(visible ? state.snapshot : emptyWellnessSnapshot(userId ?? '')), loading: authLoading || loading || !visible, busy: visible && busy, error: visible ? error : '', notice: visible ? notice : '', reload, updatePreferences, saveDaily, saveHearing, saveCognition, removeRecord };
}
