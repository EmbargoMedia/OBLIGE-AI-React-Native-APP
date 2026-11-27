import { useContext } from 'react';
import { ExpertBookingPreviewContext } from '@/features/consultation/contexts/ExpertBookingPreviewContext';
export function useExpertBookingPreview() {
  const value = useContext(ExpertBookingPreviewContext);
  if (!value) throw new Error('useExpertBookingPreview must be used within ExpertBookingPreviewProvider');
  return value;
}
