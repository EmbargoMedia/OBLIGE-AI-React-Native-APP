import { useContext } from 'react';
import { WellnessContext } from '@/features/wellness/contexts/WellnessContext';
export function useWellness() {
  const value = useContext(WellnessContext);
  if (!value) throw new Error('useWellness must be used within WellnessProvider');
  return value;
}
