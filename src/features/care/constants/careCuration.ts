import type { CareFacilityPhoto } from '@/features/care/constants/careLounge';
export type CareRadius = '100' | '500' | '1000' | '2000' | '3000';
export const careRadiusOptions: { value: CareRadius; label: string }[] = [
  { value: '100', label: '100m' }, { value: '500', label: '500m' },
  { value: '1000', label: '1km' }, { value: '2000', label: '2km' }, { value: '3000', label: '3km' },
];
export const carePreviewDistances = [80, 320, 850, 1650, 2650] as const;
export const carePhotoLimit = 5;
// Generic architectural / hospital / interior stock photography, not provider photos.
// These assets must always be marked as atmosphere examples, never verified facilities.
export const careFacilityPhotos: CareFacilityPhoto[] = [
  { id: 'front', label: '전경 분위기 예시', uri: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=85' },
  { id: 'building', label: '건물 분위기 예시', uri: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=1200&q=85' },
  { id: 'space', label: '실내 분위기 예시', uri: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1200&q=85' },
  { id: 'lounge', label: '라운지 분위기 예시', uri: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=85' },
  { id: 'architecture', label: '건축 분위기 예시', uri: 'https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1200&q=85' },
];
