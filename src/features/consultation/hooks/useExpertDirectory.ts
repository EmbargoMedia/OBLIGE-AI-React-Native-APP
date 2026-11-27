import { useCallback, useMemo } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useExpertConsultation } from '@/features/consultation/hooks/useExpertConsultation';
import { isConsultationCategory } from '@/features/consultation/constants/consultation';
import { expertDirectoryFields } from '@/features/consultation/constants/expertDirectory';
import type { ProfessionalRole } from '@/features/community/constants/community';
export function useExpertDirectory() {
  const consultation = useExpertConsultation();
  const params = useLocalSearchParams<{ category?: string }>();
  const router = useRouter();
  const code = isConsultationCategory(params.category) ? params.category : null;
  const category = consultation.categories.find(item => item.code === code);
  const field = code ? expertDirectoryFields[code] : null;
  const experts = useMemo(() => consultation.experts.filter(item => item.category_code === code), [consultation.experts, code]);
  const selectCategory = useCallback((value: ProfessionalRole) => router.setParams({ category: value }), [router]);
  const openExpert = useCallback((id: string) => router.push({ pathname: '/(tabs)/expert', params: { id } }), [router]);
  const back = useCallback(() => router.navigate('/(tabs)/community'), [router]);
  return { ...consultation, code, category, field, experts, selectCategory, openExpert, back };
}
