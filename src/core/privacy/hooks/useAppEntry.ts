import { useContext } from 'react';
import { AppEntryContext } from '@/core/privacy/contexts/AppEntryContext';
export function useAppEntry() {
  const value = useContext(AppEntryContext);
  if (!value) throw new Error('useAppEntry must be used within AppEntryProvider');
  return value;
}
