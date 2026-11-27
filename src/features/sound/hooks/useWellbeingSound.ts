import { useContext } from 'react';
import { WellbeingLibraryContext } from '@/features/sound/contexts/WellbeingLibraryContext';

export function useWellbeingSound() {
  const value = useContext(WellbeingLibraryContext);
  if (!value) throw new Error('useWellbeingSound must be used within WellbeingLibraryProvider');
  return value;
}
