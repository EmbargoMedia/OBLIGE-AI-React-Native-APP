import React, { createContext, type ReactNode } from 'react';
import { useCareFavoritesState, type CareFavoritesValue } from '@/features/care/hooks/useCareFavoritesState';
export const CareFavoritesContext = createContext<CareFavoritesValue | undefined>(undefined);
export function CareFavoritesProvider({ children }: { children: ReactNode }) {
  const value = useCareFavoritesState();
  return <CareFavoritesContext.Provider value={value}>{children}</CareFavoritesContext.Provider>;
}
