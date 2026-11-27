import React, { createContext, type ReactNode } from 'react';
import { useCognitionState } from '@/features/cognition/hooks/useCognitionState';
export const CognitionContext = createContext<ReturnType<typeof useCognitionState> | undefined>(undefined);
export function CognitionProvider({ children }: { children: ReactNode }) {
  const value = useCognitionState();
  return <CognitionContext.Provider value={value}>{children}</CognitionContext.Provider>;
}
