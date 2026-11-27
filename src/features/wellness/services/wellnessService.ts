import * as Crypto from 'expo-crypto';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import type { HearingResult } from '@/features/hearing/constants/hearingTest';
import { getHearingQuestions, hasHearingAnswer } from '@/features/hearing/services/hearingTestService';
import { getHearingRecordMetrics } from '@/features/hearing/services/hearingRecordMetricService';
import { getHearingInsights } from '@/features/hearing/services/hearingInsightService';
import { wellnessConsentVersion } from '@/features/wellness/constants/wellness';
export type ScreeningKind = 'hearing' | 'cognition';
export interface WellnessPreferences { user_id: string; step_goal: number; bedtime_goal: string; wake_time_goal: string; health_storage_consent: boolean; consent_version: string | null; consented_at: string | null; }
export interface DailyRecord { id: string; user_id: string; record_date: string; steps: number | null; sleep_minutes: number | null; step_source: 'manual'; sleep_source: 'manual'; }
export interface ScreeningRecord {
  id: string; user_id: string; client_record_key: string; screening_kind: ScreeningKind; completed_at: string; protocol_version: string;
  completed_count: number; expected_count: number; heard_count: number | null; sound_completed_count: number | null;
  difficulty_count: number | null; difficulty_question_count: number | null; recall_count: number | null;
  pattern_correct_count: number | null; pattern_question_count: number | null; clock_review_status: 'not_reviewed'; record_data: Record<string, unknown>;
}
export interface WellnessSnapshot { preferences: WellnessPreferences; daily: DailyRecord[]; screenings: ScreeningRecord[]; counts: Record<ScreeningKind, number>; }
export function getLocalDate(date = new Date()): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
export function defaultWellnessPreferences(userId: string): WellnessPreferences { return { user_id: userId, step_goal: 8000, bedtime_goal: '23:00', wake_time_goal: '07:00', health_storage_consent: false, consent_version: null, consented_at: null }; }
export function emptyWellnessSnapshot(userId: string): WellnessSnapshot { return { preferences: defaultWellnessPreferences(userId), daily: [], screenings: [], counts: { hearing: 0, cognition: 0 } }; }
export function validRecordDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);
  return year >= 1900 && getLocalDate(parsed) === value && value <= getLocalDate();
}
export function parseWholeNumber(value: string, max: number, label: string): number | null {
  if (!value.trim()) return null;
  if (!/^\d+$/.test(value.trim())) throw new Error(`${label}은 0부터 ${max.toLocaleString('ko-KR')} 사이의 정수로 입력해 주세요.`);
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number > max) throw new Error(`${label}은 0부터 ${max.toLocaleString('ko-KR')} 사이로 입력해 주세요.`);
  return number;
}
export function validateDailyInput(date: string, steps: string, hours: string, minutes: string) {
  if (!validRecordDate(date)) throw new Error('날짜를 오늘 또는 과거의 실제 날짜로 입력해 주세요. 형식: YYYY-MM-DD');
  const parsedSteps = parseWholeNumber(steps, 100000, '걸음 수');
  const parsedHours = parseWholeNumber(hours, 24, '수면 시간');
  const parsedMinutes = parseWholeNumber(minutes, 59, '수면 분');
  const sleep = parsedHours === null && parsedMinutes === null ? null : (parsedHours ?? 0) * 60 + (parsedMinutes ?? 0);
  if (sleep !== null && sleep > 1440) throw new Error('수면시간은 24시간 이내로 입력해 주세요.');
  if (parsedSteps === null && sleep === null) throw new Error('걸음 수 또는 수면시간을 입력해 주세요. 빈 값은 0이 아니라 미기록입니다.');
  return { record_date: date, steps: parsedSteps, sleep_minutes: sleep };
}
export function validateGoals(stepGoal: string, bedtime: string, wake: string) {
  const steps = parseWholeNumber(stepGoal, 100000, '목표 걸음 수');
  if (steps === null || steps < 100) throw new Error('목표 걸음 수를 100~100,000으로 입력해 주세요.');
  if (![bedtime, wake].every(value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value))) throw new Error('취침·기상 목표를 HH:MM 형식으로 입력해 주세요.');
  return { step_goal: steps, bedtime_goal: bedtime, wake_time_goal: wake };
}
export async function loadWellness(userId: string): Promise<WellnessSnapshot> {
  const client = getSupabaseClient();
  const since = new Date(); since.setDate(since.getDate() - 89);
  const [preferences, daily, hearing, cognition] = await Promise.all([
    client.from('wellness_preferences').select('*').eq('user_id', userId).maybeSingle(),
    client.from('wellness_daily_records').select('*').eq('user_id', userId).gte('record_date', getLocalDate(since)).order('record_date', { ascending: false }),
    client.from('wellness_screening_records').select('*', { count: 'exact' }).eq('user_id', userId).eq('screening_kind', 'hearing').order('completed_at', { ascending: false }).limit(50),
    client.from('wellness_screening_records').select('*', { count: 'exact' }).eq('user_id', userId).eq('screening_kind', 'cognition').order('completed_at', { ascending: false }).limit(50),
  ]);
  for (const response of [preferences, daily, hearing, cognition]) if (response.error) throw response.error;
  return { preferences: preferences.data ?? defaultWellnessPreferences(userId), daily: daily.data ?? [], screenings: [...(hearing.data ?? []), ...(cognition.data ?? [])].sort((a, b) => b.completed_at.localeCompare(a.completed_at)), counts: { hearing: hearing.count ?? 0, cognition: cognition.count ?? 0 } };
}
export async function saveWellnessPreferences(userId: string, patch: Partial<Pick<WellnessPreferences, 'step_goal' | 'bedtime_goal' | 'wake_time_goal' | 'health_storage_consent'>>): Promise<WellnessPreferences> {
  const payload = patch.health_storage_consent === true ? { ...patch, consent_version: wellnessConsentVersion, consented_at: new Date().toISOString() } : patch;
  const { data, error } = await getSupabaseClient().from('wellness_preferences').upsert({ user_id: userId, ...payload }, { onConflict: 'user_id' }).select('*').single();
  if (error) throw error;
  return data;
}
export async function saveDailyRecord(userId: string, input: ReturnType<typeof validateDailyInput>): Promise<DailyRecord> {
  const { data, error } = await getSupabaseClient().from('wellness_daily_records').upsert({ user_id: userId, ...input, step_source: 'manual', sleep_source: 'manual' }, { onConflict: 'user_id,record_date' }).select('*').single();
  if (error) throw error;
  return data;
}
const hearingKeys = new WeakMap<HearingResult, string>();
export function getHearingRecordKey(result: HearingResult): string {
  const existing = hearingKeys.get(result); if (existing) return existing;
  const key = Crypto.randomUUID(); hearingKeys.set(result, key); return key;
}
export function buildHearingSnapshot(result: HearingResult, key: string) {
  const metrics = getHearingRecordMetrics(result);
  const infant = result.profile.participant === 'infant';
  if (!result.profile.participant || metrics.combined.percentage !== 100) throw new Error('문진과 소리 테스트를 모두 완료한 기록만 저장할 수 있습니다.');
  const questions = getHearingQuestions(result.profile.participant);
  const answers = Object.fromEntries(questions.filter(q => hasHearingAnswer(result.profile.participant, q, result.answers)).map(q => [q.id, result.answers[q.id]]));
  // Strict whitelist. Never persist identifying profile, consents, purchase choices, or base64/drawings.
  const recordData = {
    participant: result.profile.participant, answers,
    tones: infant ? [] : result.tones.map(t => ({ ear: t.ear, frequency: t.frequency, level: t.level, heard: t.heard })),
    infantSounds: infant ? (result.infantSounds ?? []).map(t => ({ frequency: t.frequency, reaction: t.reaction })) : [],
    insights: getHearingInsights(result).insights, followUp: metrics.followUp, ears: metrics.ears,
  };
  if (JSON.stringify(recordData).length > 20000) throw new Error('검사 기록이 저장 한도를 초과했습니다. PDF로 보관해 주세요.');
  return { client_record_key: key, screening_kind: 'hearing' as const, completed_at: result.completedAt, protocol_version: 'oblige-hearing-user-record-v1', record_source: 'user_recorded',
    completed_count: metrics.combined.count, expected_count: metrics.combined.total,
    heard_count: infant ? null : metrics.heard?.count ?? 0, sound_completed_count: infant ? null : metrics.sound.count,
    difficulty_count: infant || metrics.difficultyQuestionTotal === 0 ? null : metrics.difficultyCount,
    difficulty_question_count: infant || metrics.difficultyQuestionTotal === 0 ? null : metrics.difficultyQuestionTotal,
    clock_review_status: 'not_reviewed', record_data: recordData };
}
export async function requireAuthenticatedOwner(userId: string) {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.getUser();
  if (error) throw error;
  if (!data.user || data.user.id !== userId) throw new Error('본인 계정으로 로그인한 상태에서만 비공개 건강 기록에 접근할 수 있습니다.');
  return client;
}
export async function requireStorageConsent(userId: string) {
  const client = await requireAuthenticatedOwner(userId);
  const { data: pref, error } = await client.from('wellness_preferences').select('health_storage_consent').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  if (!pref?.health_storage_consent) throw new Error('건강 기록 저장 동의가 필요합니다. 동의 확인 후 다시 저장해 주세요.');
  return client;
}
export async function saveHearingSnapshot(userId: string, result: HearingResult): Promise<ScreeningRecord> {
  const key = getHearingRecordKey(result);
  const payload = buildHearingSnapshot(result, key);
  const client = await requireStorageConsent(userId);
  const { data, error } = await client.from('wellness_screening_records').insert({ user_id: userId, ...payload }).select('*').single();
  if (error) {
    if (error.code !== '23505') throw error;
    // Retry a lost response without mutating the immutable record.
    const existing = await client.from('wellness_screening_records').select('*').eq('user_id', userId).eq('client_record_key', key).single();
    if (existing.error) throw existing.error;
    return existing.data;
  }
  return data;
}
export async function deleteWellnessRecord(userId: string, kind: 'daily' | 'screening', id: string): Promise<void> {
  const table = kind === 'daily' ? 'wellness_daily_records' : 'wellness_screening_records';
  const client = await requireAuthenticatedOwner(userId);
  const { data, error } = await client.from(table).delete().eq('user_id', userId).eq('id', id).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('삭제할 기록을 찾을 수 없습니다. 목록을 새로 불러와 주세요.');
}
export function recordCompletion(record?: ScreeningRecord): number | null { return record && record.expected_count > 0 ? Math.round(record.completed_count / record.expected_count * 100) : null; }
export function heardPercentage(record?: ScreeningRecord): number | null { return record?.heard_count !== null && record?.heard_count !== undefined && (record.sound_completed_count ?? 0) > 0 ? Math.round(record.heard_count / record.sound_completed_count! * 100) : null; }
export function formatSleep(minutes: number | null | undefined): string { return minutes === null || minutes === undefined ? '—' : `${Math.floor(minutes / 60)}시간 ${minutes % 60}분`; }
export function getDailyStats(records: DailyRecord[], today = getLocalDate()) {
  const date = new Date(`${today}T12:00:00`); date.setDate(date.getDate() - 6);
  const week = records.filter(item => item.record_date >= getLocalDate(date) && item.record_date <= today);
  const steps = week.filter(item => item.steps !== null); const sleep = week.filter(item => item.sleep_minutes !== null);
  return { stepDays: steps.length, sleepDays: sleep.length, averageSteps: steps.length ? Math.round(steps.reduce((sum, item) => sum + item.steps!, 0) / steps.length) : null, averageSleep: sleep.length ? Math.round(sleep.reduce((sum, item) => sum + item.sleep_minutes!, 0) / sleep.length) : null };
}
