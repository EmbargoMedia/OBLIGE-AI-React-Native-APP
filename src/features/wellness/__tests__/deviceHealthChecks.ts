import { applySleepBlocks, appleSleepBlocks, deviceHealthStats, emptyHealthDays, getHealthDayRanges, healthLocalDate, healthStepTotal, unionSleepIntervals } from '@/features/wellness/services/deviceHealthDataService';

function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
// Pure, explicitly callable checks. No native permissions, network requests, or example UI data are created.
export function runDeviceHealthChecks(): boolean {
  const now = new Date(2026, 10, 20, 12, 0, 0);
  const ranges = getHealthDayRanges(now);
  check(ranges.length === 7, 'Read seven local dates only.');
  check(ranges[0].end.getTime() === now.getTime(), 'Today must stop at current time, not a future end of day.');
  check(ranges[1].start.getHours() === 0, 'Step buckets must start at local midnight.');
  check(healthStepTotal(null) === null && healthStepTotal(undefined) === null, 'Missing steps are not a measured zero.');
  check(healthStepTotal(0) === 0, 'A received zero must remain zero.');
  check(healthStepTotal(-1) === null && healthStepTotal(Infinity) === null, 'Invalid step aggregates must not display.');
  const start = new Date(2026, 10, 19, 23).getTime();
  const midnight = new Date(2026, 10, 20, 0).getTime();
  const wake = new Date(2026, 10, 20, 7).getTime();
  const awakeStart = new Date(2026, 10, 20, 3).getTime();
  const awakeEnd = new Date(2026, 10, 20, 3, 30).getTime();
  const merged = unionSleepIntervals([{ start, end: midnight }, { start, end: midnight }]);
  check(merged.length === 1 && merged[0].end - merged[0].start === 60 * 60000, 'Overlapping sources/stages must not double count.');
  const blocks = appleSleepBlocks([
    { start, end: wake, value: 0, source: 'watch' }, // InBed: never counted.
    { start, end: awakeStart, value: 3, source: 'watch' },
    { start: awakeStart, end: awakeEnd, value: 2, source: 'watch' }, // Awake: excluded.
    { start: awakeEnd, end: wake, value: 5, source: 'watch' },
    { start, end: awakeStart, value: 3, source: 'watch' }, // Duplicate stage.
    { start, end: wake, value: 2, source: 'phone' }, // Awake-only second source.
  ]);
  const days = applySleepBlocks(emptyHealthDays('apple_health', now), blocks, now);
  check(days[0].record_date === healthLocalDate(now), 'Cross-midnight sleep belongs to its wake date.');
  check(days[0].sleep_minutes === 450, 'Exclude thirty awake minutes from eight hours in bed.');
  check(days[1].sleep_minutes === null, 'Do not split one overnight sleep across two dates.');
  const onlyInBed = applySleepBlocks(emptyHealthDays('apple_health', now), appleSleepBlocks([{ start, end: wake, value: 0, source: 'phone' }]), now);
  check(onlyInBed[0].sleep_minutes === null, 'In-bed-only data is not time asleep.');
  const sessionDays = applySleepBlocks(emptyHealthDays('samsung_health', now), [{ start, end: wake, intervals: [{ start, end: wake }], source: 'samsung', basis: 'session' }], now);
  check(sessionDays[0].sleep_basis === 'session' && sessionDays[0].sleep_minutes === 480, 'Stage-free Samsung data must remain explicitly session duration.');
  const future = applySleepBlocks(emptyHealthDays('apple_health', now), [{ start, end: now.getTime() + 60000, intervals: [{ start, end: now.getTime() + 60000 }], source: 'watch', basis: 'asleep' }], now);
  check(future[0].sleep_minutes === null, 'Do not count an unfinished future session.');
  const statsDays = emptyHealthDays('apple_health', now); statsDays[0].steps = 9999; statsDays[1].steps = 0; statsDays[2].steps = 1000;
  const stats = deviceHealthStats(statsDays, now);
  check(stats.stepDays === 2 && stats.averageSteps === 500, 'Exclude current accumulating day and missing dates, but include received zero.');
  check(stats.sleepDays === 0 && stats.averageSleep === null, 'No sleep data must not become zero hours.');
  return true;
}
