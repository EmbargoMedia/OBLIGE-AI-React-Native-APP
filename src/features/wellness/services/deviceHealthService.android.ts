import { AppState, Linking } from 'react-native';
import { samsungHealthPackage, type HealthAvailability, type DeviceHealthSnapshot } from '@/features/wellness/constants/deviceHealth';
import { applySleepBlocks, emptyHealthDays, getHealthDayRanges, healthStepTotal, type SleepBlock } from '@/features/wellness/services/deviceHealthDataService';

type HealthConnect = typeof import('react-native-health-connect');
function getHealthConnect(): HealthConnect { return require('react-native-health-connect') as HealthConnect; }
export async function getDeviceHealthAvailability(): Promise<HealthAvailability> {
  try {
    const health = getHealthConnect(); const status = await health.getSdkStatus();
    if (status === health.SdkAvailabilityStatus.SDK_AVAILABLE) return { source: 'samsung_health', status: 'ready', message: 'Health Connect를 통해 삼성 헬스의 걸음 수·수면을 읽습니다.' };
    if (status === health.SdkAvailabilityStatus.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED) return { source: 'samsung_health', status: 'update_required', message: 'Health Connect를 설치하거나 업데이트한 뒤 연결해 주세요. 삼성 헬스에서도 Health Connect 공유를 켜야 합니다.' };
    return { source: 'samsung_health', status: 'unavailable', message: '이 기기에서는 Health Connect를 사용할 수 없습니다. 지원되는 Android 휴대폰에서 확인해 주세요.' };
  } catch { return { source: 'samsung_health', status: 'native_build_required', message: '현재 설치 앱에 Health Connect 모듈이 없습니다. 건강 연동이 포함된 새 Android 설치 빌드가 필요합니다. Expo Go·기존 미리보기 앱에서는 연동되지 않습니다.' }; }
}
export async function authorizeDeviceHealth(): Promise<void> {
  const availability = await getDeviceHealthAvailability();
  if (availability.status !== 'ready') throw new Error(availability.message);
  const health = getHealthConnect();
  if (!await health.initialize()) throw new Error('Health Connect를 시작하지 못했습니다. 설치·업데이트 상태를 확인해 주세요.');
  const permissions = await health.requestPermission([{ accessType: 'read', recordType: 'Steps' }, { accessType: 'read', recordType: 'SleepSession' }]);
  if (!permissions.some(permission => 'recordType' in permission && ['Steps', 'SleepSession'].includes(permission.recordType) && permission.accessType === 'read')) throw new Error('건강 정보 읽기 권한이 선택되지 않았습니다. Health Connect 설정에서 걸음 수 또는 수면 읽기를 허용해 주세요.');
}
export async function readDeviceHealth(): Promise<DeviceHealthSnapshot> {
  if (AppState.currentState !== 'active') throw new Error('앱 화면으로 돌아온 뒤 건강 기록을 다시 불러와 주세요.');
  const health = getHealthConnect();
  if (!await health.initialize()) throw new Error('Health Connect를 시작하지 못했습니다.');
  const granted = await health.getGrantedPermissions();
  const canRead = (recordType: 'Steps' | 'SleepSession') => granted.some(permission => 'recordType' in permission && permission.recordType === recordType && permission.accessType === 'read');
  const permissions = { steps: canRead('Steps'), sleep: canRead('SleepSession') };
  const now = new Date(); const ranges = getHealthDayRanges(now); const days = emptyHealthDays('samsung_health', now); const warnings: string[] = [];
  if (!permissions.steps) warnings.push('걸음 수 읽기 권한이 꺼져 있습니다.');
  if (!permissions.sleep) warnings.push('수면 읽기 권한이 꺼져 있습니다.');
  if (permissions.steps) {
    for (let index = 0; index < ranges.length; index++) {
      const range = ranges[index];
      if (AppState.currentState !== 'active') throw new Error('앱이 비활성화되어 건강 정보 읽기를 중단했습니다.');
      if (range.end.getTime() <= range.start.getTime()) continue;
      try {
        const stats = await health.aggregateRecord({ recordType: 'Steps', dataOriginFilter: [samsungHealthPackage], timeRangeFilter: { operator: 'between', startTime: range.start.toISOString(), endTime: range.end.toISOString() } });
        // A missing origin/aggregate is unknown, not a measured zero.
        days[index].steps = stats.dataOrigins?.includes(samsungHealthPackage) ? healthStepTotal(stats.COUNT_TOTAL) : null;
      } catch { warnings.push('일부 삼성 헬스 걸음 기록을 읽지 못했습니다. 다시 동기화해 주세요.'); }
    }
  }
  let result = days;
  if (AppState.currentState !== 'active') throw new Error('앱이 비활성화되어 건강 정보 읽기를 중단했습니다.');
  if (permissions.sleep) {
    try {
      const start = new Date(ranges[ranges.length - 1].start); start.setDate(start.getDate() - 1);
      const blocks: SleepBlock[] = []; let pageToken: string | undefined = undefined;
      do {
        if (AppState.currentState !== 'active') throw new Error('앱이 비활성화되어 건강 정보 읽기를 중단했습니다.');
        const response: import('react-native-health-connect').ReadRecordsResult<'SleepSession'> = await health.readRecords('SleepSession', { dataOriginFilter: [samsungHealthPackage], timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: now.toISOString() }, pageSize: 500, ...(pageToken ? { pageToken } : {}) });
        for (const record of response.records) {
          if (record.metadata?.dataOrigin !== samsungHealthPackage) continue;
          const startTime = new Date(record.startTime).getTime(); const endTime = new Date(record.endTime).getTime();
          const stages = record.stages ?? [];
          const asleep = stages.filter(stage => [2, 4, 5, 6].includes(stage.stage)).map(stage => ({ start: new Date(stage.startTime).getTime(), end: new Date(stage.endTime).getTime() }));
          // A session with no stage detail is labeled as session duration, never as measured time asleep.
          blocks.push({ start: startTime, end: endTime, intervals: stages.length ? asleep : [{ start: startTime, end: endTime }], source: samsungHealthPackage, basis: stages.length ? 'asleep' : 'session' });
        }
        pageToken = response.pageToken || undefined;
      } while (pageToken);
      result = applySleepBlocks(days, blocks, now);
    } catch { warnings.push('삼성 헬스 수면 기록을 읽지 못했습니다. 수면 공유와 읽기 권한을 확인해 주세요.'); }
  }
  return { source: 'samsung_health', days: result, synced_at: now.toISOString(), permissions, warnings: [...new Set(warnings)] };
}
export async function openDeviceHealthSettings(): Promise<void> {
  const availability = await getDeviceHealthAvailability();
  if (availability.status === 'update_required') { await Linking.openURL('https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata'); return; }
  if (availability.status !== 'ready') throw new Error(availability.message);
  getHealthConnect().openHealthConnectSettings();
}
