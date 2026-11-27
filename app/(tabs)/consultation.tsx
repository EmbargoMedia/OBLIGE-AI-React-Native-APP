import React from 'react';
import { HealthConsultationScreen } from '@/features/consultation/components/HealthConsultationScreen';
import { MemberOnly } from '@/core/auth/components/MemberOnly';
export function ConsultationPage() {
  return <MemberOnly feature="LUNE AI 건강 상담" next="consultation"><HealthConsultationScreen/></MemberOnly>;
}
export default ConsultationPage;
