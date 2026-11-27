import AsyncStorage from '@react-native-async-storage/async-storage';
import { hearingPreReleaseAccess, hearingUsagePolicy } from '@/features/hearing/constants/hearingUsage';

export interface HearingUsageRecord { version: 1; starts: string[]; }
export interface HearingUsageStatus {
  monthCount: number;
  weekUsed: boolean;
  requiresMembership: boolean;
  allowed: boolean;
  nextWeekAt: string;
  nextMonthAt: string;
}
const dayMs = 24 * 60 * 60 * 1000;
const koreaOffsetMs = 9 * 60 * 60 * 1000;
let pending: Promise<unknown> = Promise.resolve();

// Fixed Korean calendar boundaries, independent of the device's selected time zone.
export function getHearingUsagePeriod(now: Date) {
  const local = new Date(now.getTime() + koreaOffsetMs);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const weekStart = midnight - ((local.getUTCDay() + 6) % 7) * dayMs - koreaOffsetMs;
  const monthStart = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - koreaOffsetMs;
  const nextMonth = Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 1) - koreaOffsetMs;
  return { weekStart, monthStart, nextWeek: weekStart + 7 * dayMs, nextMonth };
}
export function evaluateHearingUsage(record: HearingUsageRecord, member: boolean, now = new Date()): HearingUsageStatus {
  const period = getHearingUsagePeriod(now);
  if (hearingPreReleaseAccess) return { monthCount: 0, weekUsed: false, requiresMembership: false, allowed: true, nextWeekAt: new Date(period.nextWeek).toISOString(), nextMonthAt: new Date(period.nextMonth).toISOString() };
  const dates = record.starts.map(value => Date.parse(value));
  if (dates.some(value => value > now.getTime())) throw new Error('기기의 날짜·시간 설정을 확인해 주세요. 저장된 이용 일시보다 현재 시간이 이릅니다.');
  const monthCount = dates.filter(value => value >= period.monthStart && value < period.nextMonth).length;
  const weekUsed = dates.some(value => value >= period.weekStart && value < period.nextWeek);
  const requiresMembership = !member && monthCount >= hearingUsagePolicy.guestMonthlyLimit;
  return { monthCount, weekUsed, requiresMembership, allowed: !weekUsed && !requiresMembership, nextWeekAt: new Date(period.nextWeek).toISOString(), nextMonthAt: new Date(period.nextMonth).toISOString() };
}
async function readRecord(): Promise<HearingUsageRecord> {
  const text = await AsyncStorage.getItem(hearingUsagePolicy.storageKey);
  if (text === null) return { version: 1, starts: [] };
  try {
    const value = JSON.parse(text) as HearingUsageRecord;
    if (value.version !== 1 || !Array.isArray(value.starts) || value.starts.length > 100 || value.starts.some(date => typeof date !== 'string' || !Number.isFinite(Date.parse(date)))) throw new Error('invalid');
    return { version: 1, starts: [...value.starts] };
  } catch { throw new Error('기기의 청력테스트 이용 기록을 읽을 수 없습니다. 앱을 다시 열고 확인해 주세요.'); }
}
export async function getHearingUsageRecord(): Promise<HearingUsageRecord> {
  if (hearingPreReleaseAccess) return { version: 1, starts: [] };
  await pending.catch(() => undefined);
  return readRecord();
}
export function beginHearingUsage(member: boolean): Promise<{ record: HearingUsageRecord; started: boolean }> {
  if (hearingPreReleaseAccess) return Promise.resolve({ record: { version: 1, starts: [] }, started: true });
  // Serialize starts so rapid taps, remounts and overlapping requests cannot double-count.
  const operation = pending.catch(() => undefined).then(async () => {
    const record = await readRecord();
    const now = new Date();
    const status = evaluateHearingUsage(record, member, now);
    if (!status.allowed) return { record, started: false };
    const period = getHearingUsagePeriod(now);
    const retainFrom = Math.min(period.monthStart, period.weekStart);
    const next: HearingUsageRecord = { version: 1, starts: [...record.starts.filter(value => Date.parse(value) >= retainFrom), now.toISOString()] };
    await AsyncStorage.setItem(hearingUsagePolicy.storageKey, JSON.stringify(next));
    return { record: next, started: true };
  });
  pending = operation;
  return operation;
}
export function formatHearingUsageDate(iso: string): string {
  const local = new Date(Date.parse(iso) + koreaOffsetMs);
  return `${local.getUTCFullYear()}년 ${local.getUTCMonth() + 1}월 ${local.getUTCDate()}일`;
}
