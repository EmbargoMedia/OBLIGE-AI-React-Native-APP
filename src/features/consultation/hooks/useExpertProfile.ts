import { useCallback, useEffect, useMemo, useState } from 'react';
import { getExpertProfilePresentation } from '@/features/consultation/services/expertProfileService';
import type { ConsultationCategory, ConsultationExpert } from '@/features/consultation/services/expertConsultationService';

export function useExpertProfile(expert: ConsultationExpert, category?: ConsultationCategory) {
  const presentation = useMemo(() => getExpertProfilePresentation(expert, category), [expert, category]);
  return presentation;
}
export function useExpertPortrait(expert: ConsultationExpert) {
  const { photoUrl } = useExpertProfile(expert);
  const [failedUrl, setFailedUrl] = useState('');
  useEffect(() => { setFailedUrl(''); }, [photoUrl, expert.id]);
  const onPhotoError = useCallback(() => setFailedUrl(photoUrl ?? ''), [photoUrl]);
  return { photoUrl: photoUrl && failedUrl !== photoUrl ? photoUrl : null, onPhotoError, photoUnavailable: Boolean(photoUrl && failedUrl === photoUrl) };
}
