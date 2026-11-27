import { deviceHealthHistoryDays, type DeviceHealthDay, type DeviceHealthSource } from '@/features/wellness/constants/deviceHealth';

export interface SleepInterval { start: number; end: number; }
export interface SleepBlock { start: number; end: number; intervals: SleepInterval[]; source: string; basis: 'asleep' | 'session'; }
export function healthLocalDate(date = new Date()): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
export function getHealthDayRanges(now = new Date()) {
  return Array.from({ length: deviceHealthHistoryDays }, (_, index) => {
    const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - index);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    return { date: healthLocalDate(start), start, end: new Date(Math.min(end.getTime(), now.getTime())) };
  });
}
export function emptyHealthDays(source: DeviceHealthSource, now = new Date()): DeviceHealthDay[] {
  return getHealthDayRanges(now).map(range => ({ id: `${source}:${range.date}`, record_date: range.date, steps: null, sleep_minutes: null, sleep_started_at: null, sleep_ended_at: null, sleep_basis: null, source }));
}
export function healthStepTotal(value: unknown): number | null { return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.round(value) : null; }
export function unionSleepIntervals(intervals: SleepInterval[]): SleepInterval[] {
  const sorted = intervals.filter(item => Number.isFinite(item.start) && Number.isFinite(item.end) && item.end > item.start).map(item => ({ ...item })).sort((a, b) => a.start - b.start);
  const result: SleepInterval[] = [];
  for (const item of sorted) {
    const last = result[result.length - 1];
    if (last && item.start <= last.end) last.end = Math.max(last.end, item.end);
    else result.push(item);
  }
  return result;
}
// HealthKit sleep stages often span midnight. Group adjacent stages per source before assigning wake date.
export function appleSleepBlocks(samples: { start: number; end: number; value: number; source: string }[]): SleepBlock[] {
  const sources = new Map<string, SleepInterval[]>();
  for (const sample of samples) {
    // InBed (0) and Awake (2) must never count as sleep.
    if (![1, 3, 4, 5].includes(sample.value) || sample.end <= sample.start) continue;
    const intervals = sources.get(sample.source) ?? []; intervals.push({ start: sample.start, end: sample.end }); sources.set(sample.source, intervals);
  }
  const blocks: SleepBlock[] = [];
  for (const [source, samplesForSource] of sources) {
    let block: SleepBlock | null = null;
    for (const interval of unionSleepIntervals(samplesForSource)) {
      if (!block || interval.start - block.end > 90 * 60000) { block = { start: interval.start, end: interval.end, intervals: [interval], source, basis: 'asleep' }; blocks.push(block); }
      else { block.end = interval.end; block.intervals.push(interval); }
    }
  }
  return blocks;
}
// Use the longest completed sleep block per wake date. Do not add naps or duplicate watch/app sources.
export function applySleepBlocks(days: DeviceHealthDay[], blocks: SleepBlock[], now = new Date()): DeviceHealthDay[] {
  return days.map(day => {
    const matching = blocks.filter(block => block.end <= now.getTime() && healthLocalDate(new Date(block.end)) === day.record_date);
    const candidates = matching.map(block => {
      const intervals = unionSleepIntervals(block.intervals.map(interval => ({ start: Math.max(block.start, interval.start), end: Math.min(block.end, interval.end) })));
      const milliseconds = intervals.reduce((sum, interval) => sum + interval.end - interval.start, 0);
      return { block, milliseconds };
    }).filter(item => item.milliseconds > 0 && item.milliseconds <= 24 * 60 * 60000).sort((a, b) => b.milliseconds - a.milliseconds);
    const best = candidates[0];
    return best ? { ...day, sleep_minutes: Math.round(best.milliseconds / 60000), sleep_started_at: new Date(best.block.start).toISOString(), sleep_ended_at: new Date(best.block.end).toISOString(), sleep_basis: best.block.basis } : day;
  });
}
export function deviceHealthStats(days: DeviceHealthDay[], now = new Date()) {
  // Averages use completed days only: today's steps are still accumulating.
  const today = healthLocalDate(now);
  const since = new Date(now); since.setDate(since.getDate() - deviceHealthHistoryDays + 1);
  const week = days.filter(day => day.record_date >= healthLocalDate(since) && day.record_date <= today);
  const steps = week.filter(day => day.record_date !== today && day.steps !== null);
  const sleep = week.filter(day => day.sleep_minutes !== null);
  return { stepDays: steps.length, sleepDays: sleep.length, averageSteps: steps.length ? Math.round(steps.reduce((sum, day) => sum + day.steps!, 0) / steps.length) : null, averageSleep: sleep.length ? Math.round(sleep.reduce((sum, day) => sum + day.sleep_minutes!, 0) / sleep.length) : null };
}
export function healthTime(value?: string | null): string { if (!value) return '—'; const date = new Date(value); return Number.isFinite(date.getTime()) ? `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}` : '—'; }
