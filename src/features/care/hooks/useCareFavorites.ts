import { useContext } from 'react';
import { CareFavoritesContext } from '@/features/care/contexts/CareFavoritesContext';
export function useCareFavorites() {
  const value = useContext(CareFavoritesContext);
  if (!value) throw new Error('useCareFavorites must be used within CareFavoritesProvider');
  return value;
}
