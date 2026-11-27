import { useContext } from 'react';
import { CognitionContext } from '@/features/cognition/contexts/CognitionContext';
export function useCognition() {
  const value = useContext(CognitionContext);
  if (!value) throw new Error('useCognition must be used within CognitionProvider');
  return value;
}
