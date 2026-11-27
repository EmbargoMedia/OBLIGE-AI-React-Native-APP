import { careFacilityPhotos, carePhotoLimit, carePreviewDistances, careRadiusOptions, type CareRadius } from '@/features/care/constants/careCuration';
import type { CareFocus, CarePlace } from '@/features/care/constants/careLounge';
import { filterGlobalCareExamples, findCareCountry, isCareCityInCountry } from '@/features/care/services/careHospitalDirectoryService';
import { findCareCity } from '@/features/care/services/careCityService';

export function isCareRadius(value: string): value is CareRadius {
  return careRadiusOptions.some(option => option.value === value);
}
export function formatCarePreviewDistance(meters: number): string {
  return meters < 1000 ? `${meters}m` : `${Number((meters / 1000).toFixed(2))}km`;
}
export function curateCarePreview(kind: CarePlace['kind'], countryCode: string, cityCode: string, focus: CareFocus, query: string, radius: CareRadius): CarePlace[] {
  if (!isCareRadius(radius) || cityCode === 'all' || !isCareCityInCountry(countryCode, cityCode)) return [];
  const country = findCareCountry(countryCode);
  const city = findCareCity(countryCode, cityCode);
  if (!country || !city) return [];
  const templates = filterGlobalCareExamples(kind, countryCode, cityCode, 'all', '');
  if (templates.length === 0) return [];
  const normalized = query.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '');
  // All five fixtures share one selected-city fictional origin. No geolocation,
  // calculated real distances, medical rankings or inferred provider availability.
  return carePreviewDistances.map((distance, index): CarePlace => {
    const base = templates[index % templates.length];
    const letter = String.fromCharCode(65 + index);
    return {
      ...base, id: `preview-${kind}-${cityCode}-${letter.toLowerCase()}`,
      title: `${city.label} · ${kind === 'hospital' ? '청력 진료' : '청력 케어센터'} 예시 ${letter}`,
      area: `${country.label} · ${city.label} · 가상 기준점 주변 예시`,
      previewDistanceMeters: distance, previewDistanceLabel: formatCarePreviewDistance(distance),
      photos: careFacilityPhotos.slice(0, carePhotoLimit).map(photo => ({ ...photo })),
      description: `${base.description} 표시된 거리는 선택한 도시의 가상 기준점을 중심으로 만든 UI 예시입니다. 사진은 일반 시설 분위기 참고용으로 기관의 실제 전경·시설 사진이 아닙니다.`,
    };
  }).filter(place => (place.previewDistanceMeters ?? Infinity) <= Number(radius)
    && (focus === 'all' || place.focus.includes(focus))
    && (!normalized || [place.title, place.subtitle, place.area, country.englishName, city.englishName, ...place.tags].join(' ').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '').includes(normalized)))
    .sort((a, b) => (a.previewDistanceMeters ?? 0) - (b.previewDistanceMeters ?? 0));
}
