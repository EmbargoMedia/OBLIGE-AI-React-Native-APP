import { useContext } from 'react';
import { ConsultationBillingContext } from '@/features/consultation/contexts/ConsultationBillingContext';
export function useConsultationBilling() {
  const context = useContext(ConsultationBillingContext);
  if (!context) throw new Error('useConsultationBilling must be used within ConsultationBillingProvider');
  return context;
}
