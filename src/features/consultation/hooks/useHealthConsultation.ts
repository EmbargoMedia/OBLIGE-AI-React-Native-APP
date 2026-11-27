import { useContext } from 'react';
import { HealthConsultationContext } from '@/features/consultation/contexts/HealthConsultationContext';

export function useHealthConsultation() {
  const context = useContext(HealthConsultationContext);
  if (!context) throw new Error('useHealthConsultation must be used within HealthConsultationProvider');
  return context;
}
