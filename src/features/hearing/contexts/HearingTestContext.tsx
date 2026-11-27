import React, { createContext, type ReactNode } from 'react';
import { useHearingTestState } from '@/features/hearing/hooks/useHearingTestState';
export const HearingTestContext = createContext<ReturnType<typeof useHearingTestState> | undefined>(undefined);
export function HearingTestProvider({ children }: { children: ReactNode }) {
  const value = useHearingTestState();
  return <HearingTestContext.Provider value={value}>{children}</HearingTestContext.Provider>;
}
