import { useContext } from 'react';
import { AlertContext } from '@/shared/contexts/AlertContext';
export function useAlert() {
  const value = useContext(AlertContext);
  if (!value) throw new Error('useAlert must be used within AlertProvider');
  return value;
}
