import type { ImageSource } from 'expo-image';
import type { WellbeingMoodId, WellbeingCollectionId } from '@/supabase/functions/_shared/wellbeingCatalog';

// Oblige's black-violet stage, luxury resort photography, and muted gold accents.
export interface WellbeingMood {
  id: WellbeingMoodId;
  title: string;
  english: string;
  caption: string;
  intention: string;
}
export const wellbeingMoods: WellbeingMood[] = [
  { id: 'focus', title: '집중', english: 'FOCUS', caption: '생각을 선명하게', intention: '집중하고 싶은 순간' },
  { id: 'relax', title: '휴식', english: 'RELAX', caption: '마음의 긴장을 내려놓고', intention: '잠시 쉬고 싶은 순간' },
  { id: 'sleep', title: '수면', english: 'SLEEP', caption: '하루를 편안히 마무리', intention: '잠들기 전 조용한 순간' },
  { id: 'meditate', title: '명상', english: 'MEDITATE', caption: '온전히 나에게 머무는 시간', intention: '나에게 집중하는 순간' },
];
export const wellbeingCollectionArtwork: Record<WellbeingCollectionId, any> = {
  // meditation: require('@/assets/resort-meditation.webp'),
  // yoga: require('@/assets/resort-yoga.webp'),
  // pilates: require('@/assets/resort-pilates.webp'),
  // focus: require('@/assets/resort-focus.webp'),
  // stillness: require('@/assets/resort-stillness.webp'),
  // spa: require('@/assets/resort-spa.webp'),
  meditation: undefined,
  yoga: undefined,
  pilates: undefined,
  focus: undefined,
  stillness: undefined,
  spa: undefined,
};
export const wellbeingArtwork: Record<WellbeingMoodId, any> = {
  focus: undefined,
  relax: undefined,
  sleep: undefined,
  meditate: undefined,
};
export const wellbeingTimers: (number | null)[] = [10, 20, 30, null];
export const wellbeingVolumes = [
  { label: '작게', value: 0.2 },
  { label: '보통', value: 0.35 },
  { label: '조금 더', value: 0.5 },
];
export const wellbeingLicenseUrl = 'https://creativecommons.org/licenses/by/4.0/';
export const wellbeingSourceUrl = 'https://chriszabriskie.com/cylinders/';
