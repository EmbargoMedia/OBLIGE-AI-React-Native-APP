import { useCallback } from 'react';
import type { CarePlace, CareFacilityPhoto } from '@/features/care/constants/careLounge';
import { useCareGallery } from '@/features/care/hooks/useCareGallery';
import { useCarePlaceView } from '@/features/care/hooks/useCarePlaceView';
const emptyPhotos: CareFacilityPhoto[] = [];
export function useCarePlaceDetail(place: CarePlace, onClose: () => void) {
  const gallery = useCareGallery(place.photos ?? emptyPhotos);
  const presentation = useCarePlaceView(place);
  const close = useCallback(() => { if (gallery.viewerOpen) gallery.closeViewer(); else onClose(); }, [gallery.viewerOpen, gallery.closeViewer, onClose]);
  return { gallery, presentation, close };
}
