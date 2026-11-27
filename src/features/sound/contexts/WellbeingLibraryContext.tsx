import React, { createContext, type ReactNode } from 'react';
import { useWellbeingLibrary, type WellbeingLibraryValue } from '@/features/sound/hooks/useWellbeingLibrary';

export const WellbeingLibraryContext = createContext<WellbeingLibraryValue | undefined>(undefined);
export function WellbeingLibraryProvider({ children }: { children: ReactNode }) {
  const library = useWellbeingLibrary();
  return <WellbeingLibraryContext.Provider value={library}>{children}</WellbeingLibraryContext.Provider>;
}
