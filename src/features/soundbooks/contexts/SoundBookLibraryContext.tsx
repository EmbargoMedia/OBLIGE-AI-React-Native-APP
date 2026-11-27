import React, { createContext, type ReactNode } from 'react';
import { useSoundBookLibraryState, type SoundBookLibraryValue } from '@/features/soundbooks/hooks/useSoundBookLibraryState';

export const SoundBookLibraryContext = createContext<SoundBookLibraryValue | undefined>(undefined);
export function SoundBookLibraryProvider({ children }: { children: ReactNode }) {
  const library = useSoundBookLibraryState();
  return <SoundBookLibraryContext.Provider value={library}>{children}</SoundBookLibraryContext.Provider>;
}
