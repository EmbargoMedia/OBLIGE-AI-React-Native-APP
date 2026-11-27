import { deviceHealthWebNotice, type HealthAvailability, type DeviceHealthSnapshot } from '@/features/wellness/constants/deviceHealth';
// Expo Web/SSR never imports either native health module. Native platform files implement the same contract.
export async function getDeviceHealthAvailability(): Promise<HealthAvailability> { return { status: 'web', source: null, message: deviceHealthWebNotice }; }
export async function authorizeDeviceHealth(): Promise<void> { throw new Error(deviceHealthWebNotice); }
export async function readDeviceHealth(): Promise<DeviceHealthSnapshot> { throw new Error(deviceHealthWebNotice); }
export async function openDeviceHealthSettings(): Promise<void> { throw new Error(deviceHealthWebNotice); }
