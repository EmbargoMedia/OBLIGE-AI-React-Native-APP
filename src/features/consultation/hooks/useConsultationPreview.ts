import { useContext } from 'react';
import { ConsultationPreviewContext } from '@/features/consultation/contexts/ConsultationPreviewContext';
export function useConsultationPreview() {
  const context = useContext(ConsultationPreviewContext);
  if (!context) throw new Error('useConsultationPreview must be used within ConsultationPreviewProvider');
  return context;
}
