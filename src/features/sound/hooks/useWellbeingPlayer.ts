import { useContext } from 'react';
import { WellbeingContext } from '@/features/sound/contexts/WellbeingContext';

export function useWellbeingPlayer() {
  const value = useContext(WellbeingContext);
  if (!value) throw new Error('useWellbeingPlayer must be used within WellbeingProvider');
  return value;
}
