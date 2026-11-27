import { useContext } from 'react';
import { DeviceHealthContext } from '@/features/wellness/contexts/DeviceHealthContext';
export function useDeviceHealth() {
  const value = useContext(DeviceHealthContext);
  if (!value) throw new Error('useDeviceHealth must be used within DeviceHealthProvider');
  return value;
}
