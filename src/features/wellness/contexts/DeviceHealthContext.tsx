import React, { createContext, type ReactNode } from 'react';
import { useDeviceHealthState } from '@/features/wellness/hooks/useDeviceHealthState';
export const DeviceHealthContext = createContext<ReturnType<typeof useDeviceHealthState> | undefined>(undefined);
export function DeviceHealthProvider({ children }: { children: ReactNode }) {
  const value = useDeviceHealthState();
  return <DeviceHealthContext.Provider value={value}>{children}</DeviceHealthContext.Provider>;
}
