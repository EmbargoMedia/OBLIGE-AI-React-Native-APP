import React, { createContext, type ReactNode } from 'react';
import { useWellbeingPlayback, type WellbeingPlaybackValue } from '@/features/sound/hooks/useWellbeingPlayback';

export const WellbeingContext = createContext<WellbeingPlaybackValue | undefined>(undefined);
export function WellbeingProvider({ children }: { children: ReactNode }) {
  const playback = useWellbeingPlayback();
  return <WellbeingContext.Provider value={playback}>{children}</WellbeingContext.Provider>;
}
