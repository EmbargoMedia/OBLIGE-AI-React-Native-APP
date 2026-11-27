export type DeviceHealthSource = 'apple_health' | 'samsung_health';
export type DeviceHealthAvailability = 'ready' | 'web' | 'native_build_required' | 'unavailable' | 'update_required';
export interface HealthAvailability { status: DeviceHealthAvailability; source: DeviceHealthSource | null; message: string; }
export interface DeviceHealthDay {
  id: string;
  record_date: string;
  steps: number | null;
  sleep_minutes: number | null;
  sleep_started_at: string | null;
  sleep_ended_at: string | null;
  sleep_basis: 'asleep' | 'session' | null;
  source: DeviceHealthSource;
}
export interface DeviceHealthSnapshot {
  source: DeviceHealthSource;
  days: DeviceHealthDay[];
  synced_at: string;
  permissions: { steps: boolean | null; sleep: boolean | null };
  warnings: string[];
}
export const deviceHealthNames: Record<DeviceHealthSource, string> = { apple_health: 'Apple 건강', samsung_health: '삼성 헬스' };
export const deviceHealthReadNotice = '걸음 수와 수면만 읽습니다. 로그인 없이 이용하며, 가져온 정보는 앱 실행 중 기기에서만 표시하고 서버·AI·광고 서비스에 전송하지 않습니다.';
export const deviceHealthWebNotice = '건강 정보는 브라우저 미리보기에서 접근할 수 없습니다. 건강 연동 모듈이 포함된 새 iOS·Android 설치 빌드에서 이용해 주세요.';
export const deviceHealthRefreshMilliseconds = 60000;
export const samsungHealthPackage = 'com.sec.android.app.shealth';
export const deviceHealthHistoryDays = 7;
