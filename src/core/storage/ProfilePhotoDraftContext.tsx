import React, { createContext, type ReactNode } from 'react';
import { useProfilePhotoDraftState } from '@/core/storage/useProfilePhotoDraftState';
export const ProfilePhotoDraftContext = createContext<ReturnType<typeof useProfilePhotoDraftState> | undefined>(undefined);
export function ProfilePhotoDraftProvider({ children }: { children: ReactNode }) {
  const photo = useProfilePhotoDraftState();
  return <ProfilePhotoDraftContext.Provider value={photo}>{children}</ProfilePhotoDraftContext.Provider>;
}
