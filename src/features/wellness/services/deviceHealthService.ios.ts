import { AppState, Linking } from 'react-native';
import type { HealthAvailability, DeviceHealthSnapshot } from '@/features/wellness/constants/deviceHealth';
import { appleSleepBlocks, applySleepBlocks, emptyHealthDays, getHealthDayRanges, healthStepTotal } from '@/features/wellness/services/deviceHealthDataService';

type AppleHealth = typeof import('@kingstinct/react-native-healthkit');
function getAppleHealth(): AppleHealth {
  // Load only on demand. Expo Go / an older installed client must not crash the app on import.
  require('react-native-nitro-modules');
  return require('@kingstinct/react-native-healthkit') as AppleHealth;
}
let authorizationRequested = false;
export async function getDeviceHealthAvailability(): Promise<HealthAvailability> {
  try {
    const available = await getAppleHealth().isHealthDataAvailable();
    return { source: 'apple_health', status: available ? 'ready' : 'unavailable', message: available ? 'Apple 건강에 기록된 걸음 수·수면을 연결합니다.' : '이 기기에서는 Apple 건강 정보를 읽을 수 없습니다. 지원되는 실제 iPhone에서 확인해 주세요.' };
  } catch { return { source: 'apple_health', status: 'native_build_required', message: '현재 설치 앱에 HealthKit 모듈이 없습니다. 건강 연동이 포함된 새 iOS 빌드가 필요합니다. Expo Go·기존 미리보기 앱에서는 연동되지 않습니다.' }; }
}
export async function authorizeDeviceHealth(): Promise<void> {
  const availability = await getDeviceHealthAvailability();
  if (availability.status !== 'ready') throw new Error(availability.message);
  // Read only. An authorization sheet completing is NOT proof that read permissions were granted.
  await getAppleHealth().requestAuthorization({ toRead: ['HKQuantityTypeIdentifierStepCount', 'HKCategoryTypeIdentifierSleepAnalysis'] });
  authorizationRequested = true;
}
export async function readDeviceHealth(): Promise<DeviceHealthSnapshot> {
  if (AppState.currentState !== 'active') throw new Error('앱 화면으로 돌아온 뒤 건강 기록을 다시 불러와 주세요.');
  if (!authorizationRequested) throw new Error('먼저 Apple 건강 연결 버튼에서 읽기 권한을 선택해 주세요.');
  const health = getAppleHealth(); const now = new Date(); const ranges = getHealthDayRanges(now); const warnings: string[] = [];
  const days = emptyHealthDays('apple_health', now);
  // HealthKit cumulative statistics respect source aggregation. Never sum raw iPhone + Watch steps.
  for (let index = 0; index < ranges.length; index++) {
    const range = ranges[index];
    if (AppState.currentState !== 'active') throw new Error('앱이 비활성화되어 건강 정보 읽기를 중단했습니다.');
    if (range.end.getTime() <= range.start.getTime()) continue;
    try {
      const stats = await health.queryStatisticsForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], { unit: 'count', filter: { date: { startDate: range.start, endDate: range.end } } });
      days[index].steps = healthStepTotal(stats.sumQuantity?.quantity);
    } catch { warnings.push('일부 걸음 기록을 읽지 못했습니다. Apple 건강의 앱 읽기 권한을 확인해 주세요.'); }
  }
  let result = days;
  if (AppState.currentState !== 'active') throw new Error('앱이 비활성화되어 건강 정보 읽기를 중단했습니다.');
  try {
    const start = new Date(ranges[ranges.length - 1].start); start.setDate(start.getDate() - 1);
    const samples = await health.queryCategorySamples('HKCategoryTypeIdentifierSleepAnalysis', { limit: 0, ascending: true, filter: { date: { startDate: start, endDate: now } } });
    const blocks = appleSleepBlocks(samples.filter(sample => !sample.hasUndeterminedDuration).map(sample => ({ start: new Date(sample.startDate).getTime(), end: new Date(sample.endDate).getTime(), value: sample.value, source: sample.sourceRevision?.source?.bundleIdentifier ?? 'apple-health' })));
    result = applySleepBlocks(days, blocks, now);
  } catch { warnings.push('수면 기록을 읽지 못했습니다. Apple 건강의 수면 읽기 권한을 확인해 주세요.'); }
  return { source: 'apple_health', days: result, synced_at: now.toISOString(), permissions: { steps: null, sleep: null }, warnings: [...new Set(warnings)] };
}
export async function openDeviceHealthSettings(): Promise<void> { await Linking.openURL('x-apple-health://'); }
