import { useContext } from 'react';
import { ExpertConsultationContext } from '@/features/consultation/contexts/ExpertConsultationContext';
export function useExpertConsultation() {
  const value = useContext(ExpertConsultationContext);
  if (!value) throw new Error('useExpertConsultation must be used within ExpertConsultationProvider');
  return value;
}
