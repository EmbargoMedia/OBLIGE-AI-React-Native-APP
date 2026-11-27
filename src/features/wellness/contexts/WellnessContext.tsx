import React, { createContext, type ReactNode } from 'react';
import { useWellnessState } from '@/features/wellness/hooks/useWellnessState';
export const WellnessContext = createContext<ReturnType<typeof useWellnessState> | undefined>(undefined);
export function WellnessProvider({ children }: { children: ReactNode }) {
  const value = useWellnessState();
  return <WellnessContext.Provider value={value}>{children}</WellnessContext.Provider>;
}
