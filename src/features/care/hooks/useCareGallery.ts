import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CareFacilityPhoto } from '@/features/care/constants/careLounge';
import { carePhotoLimit } from '@/features/care/constants/careCuration';

export function useCareGallery(photos: CareFacilityPhoto[]) {
  const [selectedId, setSelectedId] = useState(photos[0]?.id ?? '');
  const [viewerOpen, setViewerOpen] = useState(false);
  const openViewer = useCallback(() => setViewerOpen(true), []);
  const closeViewer = useCallback(() => setViewerOpen(false), []);
  const images = useMemo(() => photos.slice(0, carePhotoLimit), [photos]);
  const foundIndex = images.findIndex(photo => photo.id === selectedId);
  const index = Math.max(0, foundIndex);
  const activePhoto = images[index];
  const selectPhoto = useCallback((id: string) => { if (images.some(photo => photo.id === id)) setSelectedId(id); }, [images]);
  const previous = useCallback(() => { const photo = images[(index - 1 + images.length) % Math.max(1, images.length)]; if (photo) setSelectedId(photo.id); }, [images, index]);
  const next = useCallback(() => { const photo = images[(index + 1) % Math.max(1, images.length)]; if (photo) setSelectedId(photo.id); }, [images, index]);
  return { images, activePhoto, index, selectPhoto, previous, next, viewerOpen, openViewer, closeViewer };
}
export type CareGalleryValue = ReturnType<typeof useCareGallery>;
export function useCarePhotoStatus(uri: string) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { setFailed(false); setAttempt(0); }, [uri]);
  const fail = useCallback(() => setFailed(true), []);
  const retry = useCallback(() => { setFailed(false); setAttempt(value => value + 1); }, []);
  return { failed, attempt, fail, retry };
}
