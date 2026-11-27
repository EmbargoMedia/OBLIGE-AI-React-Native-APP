import { buildHearingSnapshot, validateDailyInput, validateGoals, validRecordDate, getDailyStats, formatSleep, recordCompletion, heardPercentage, type DailyRecord, type ScreeningRecord } from '@/features/wellness/services/wellnessService';
import { hearingFrequencies, hearingLevels, type HearingResult } from '@/features/hearing/constants/hearingTest';
import { createHearingProfile, createHearingDevices, getHearingQuestions, getHearingQuestionOptions } from '@/features/hearing/services/hearingTestService';
// Explicitly callable checks in the Expo test environment. No backend writes or real user data.
function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
function rejects(action: () => unknown) { try { action(); return false; } catch { return true; } }
function hearingFixture(heard: boolean): HearingResult {
  const profile = { ...createHearingProfile(), participant: 'adult' as const, name: 'PRIVATE_NAME', email: 'private@example.invalid', guardianName: 'PRIVATE_GUARDIAN' };
  return { completedAt: '2026-11-17T00:00:00Z', profile, consents: { purpose: true, minimum: true, research: false }, devices: { ...createHearingDevices(), other: 'PRIVATE_PURCHASE' }, answers: Object.fromEntries(getHearingQuestions('adult').map(question => [question.id, getHearingQuestionOptions('adult', question)[0]])), tones: (['right', 'left'] as const).flatMap(ear => hearingFrequencies.flatMap(frequency => (heard ? [40] : hearingLevels).map(level => ({ ear, frequency, level, heard })))) };
}
export function runWellnessRecordChecks(): boolean {
  check(validRecordDate('2024-02-29') && !validRecordDate('2023-02-29'), 'Dates must respect leap years.');
  check(!validRecordDate('2026-02-30') && !validRecordDate('2026-13-01') && !validRecordDate('2099-01-01'), 'Invalid and future dates must be rejected.');
  check(rejects(() => validateDailyInput('2026-11-17', '', '', '')), 'Missing data must not become fabricated zero values.');
  check(rejects(() => validateDailyInput('2026-11-17', '-2', '', '')), 'Negative steps must be rejected.');
  check(rejects(() => validateDailyInput('2026-11-17', '6.2', '', '')), 'Fractional steps must be rejected.');
  check(rejects(() => validateDailyInput('2026-11-17', '100001', '', '')), 'Steps must respect storage bounds.');
  check(rejects(() => validateDailyInput('2026-11-17', '', '24', '1')), 'Sleep cannot exceed 24 hours.');
  check(rejects(() => validateDailyInput('2026-11-17', '', '7', '60')), 'Minutes must be in range 0-59.');
  const zero = validateDailyInput('2026-11-17', '0', '', '');
  check(zero.steps === 0 && zero.sleep_minutes === null, 'Recorded zero steps and unrecorded sleep must remain distinct.');
  const sleep = validateDailyInput('2026-11-17', '', '7', '12');
  check(sleep.steps === null && sleep.sleep_minutes === 432, 'Sleep must be stored in minutes without inventing step observations.');
  check(formatSleep(null) === '—' && formatSleep(0) === '0시간 0분', 'Missing sleep and recorded zero must remain distinct.');
  check(rejects(() => validateGoals('99', '23:00', '07:00')) && rejects(() => validateGoals('8000', '24:00', '07:00')), 'Goals must respect step and time limits.');
  const goals = validateGoals('8000', '23:00', '07:00');
  check(goals.step_goal === 8000 && !('alarm' in goals), 'Goal setting must not imply scheduling notifications.');
  const daily: DailyRecord[] = [
    { id: 'one', user_id: 'fixture', record_date: '2026-11-17', steps: 0, sleep_minutes: null, step_source: 'manual', sleep_source: 'manual' },
    { id: 'two', user_id: 'fixture', record_date: '2026-11-16', steps: 8000, sleep_minutes: 480, step_source: 'manual', sleep_source: 'manual' },
    { id: 'three', user_id: 'fixture', record_date: '2026-11-10', steps: 90000, sleep_minutes: 1000, step_source: 'manual', sleep_source: 'manual' },
  ];
  const stats = getDailyStats(daily, '2026-11-17');
  check(stats.stepDays === 2 && stats.averageSteps === 4000 && stats.sleepDays === 1 && stats.averageSleep === 480, 'Average only recorded days in the seven-day window, including actual zero values.');
  const absent = getDailyStats([], '2026-11-17');
  check(absent.averageSteps === null && absent.averageSleep === null, 'Empty history must not show a fabricated baseline.');
  const result = hearingFixture(false); result.answers['private-extra'] = 'PRIVATE_EXTRA';
  const snapshot = buildHearingSnapshot(result, '00000000-0000-4000-8000-000000000001');
  const text = JSON.stringify(snapshot);
  check(!['PRIVATE_NAME', 'private@example.invalid', 'PRIVATE_GUARDIAN', 'PRIVATE_PURCHASE', 'PRIVATE_EXTRA'].some(value => text.includes(value)), 'Persisted snapshots must redact identifiers, purchase choices, and unknown answers.');
  check(snapshot.completed_count === 55 && snapshot.expected_count === 55 && snapshot.heard_count === 0 && snapshot.sound_completed_count === 14, 'Full recording is not the same as hearing all sounds.');
  const record = { ...snapshot, id: 'fixture', user_id: 'fixture', recall_count: null, pattern_correct_count: null, pattern_question_count: null } as ScreeningRecord;
  check(recordCompletion(record) === 100 && heardPercentage(record) === 0, 'A 100% recording with zero heard responses must not become a normal-health score.');
  check(!('hearing_score' in snapshot) && !('mini_cog_score' in snapshot) && !('risk' in snapshot), 'No invented calibrated, standard cognitive, or composite scores.');
  check(rejects(() => buildHearingSnapshot({ ...result, tones: [] }, snapshot.client_record_key)), 'Incomplete screenings must not be saved as complete.');
  check(recordCompletion(undefined) === null && heardPercentage(undefined) === null, 'Absent screening records must remain unknown.');
  return true;
}
