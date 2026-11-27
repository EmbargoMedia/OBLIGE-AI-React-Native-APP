import { careCountries, allCareCities, type CareCountry } from '@/features/care/constants/careGeography';
import { careFocusOptions, type CareFocus, type CarePlace } from '@/features/care/constants/careLounge';
import { findCareCity, getCareCities, getCareDirectoryCityOptions } from '@/features/care/services/careCityService';

// Shared fictional topic coverage for both directories, not verified services.
const additionalFocusGroups: CareFocus[][] = [
  ['vertigo', 'earFullness', 'hyperacusis', 'cognitiveCounseling'],
  ['voiceAmplifier', 'speechRehabilitation', 'sleepRehabilitation'],
];

export function findCareCountry(code: string): CareCountry | undefined {
  return careCountries.find(item => item.value === code);
}
export function getCareCityOptions(countryCode: string) {
  return [allCareCities, ...getCareDirectoryCityOptions(countryCode)];
}
export function isCareCityInCountry(countryCode: string, cityCode: string): boolean {
  return Boolean(findCareCountry(countryCode) && (cityCode === 'all' || findCareCity(countryCode, cityCode)));
}
function normalizeQuery(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '');
}
// Fictional hospital and center layout fixtures only, not verified provider coverage.
// Never synthesize real addresses, contact data, or medical qualifications.
export function filterGlobalCareExamples(kind: CarePlace['kind'], countryCode: string, cityCode: string, focus: CareFocus, query: string): CarePlace[] {
  const country = findCareCountry(countryCode);
  if (!country || !isCareCityInCountry(countryCode, cityCode)) return [];
  const search = normalizeQuery(query);
  const selectedCity = cityCode === 'all' ? undefined : findCareCity(countryCode, cityCode);
  const cities = cityCode === 'all' ? getCareCities(countryCode) : selectedCity ? [selectedCity] : [];
  return cities.flatMap(city => {
    const area = `${country.label} · ${city.label} · 지역 예시`;
    const examples: CarePlace[] = kind === 'hospital' ? [
      { id: `global-hospital-${city.value}-a`, kind, countryCode, cityCode: city.value, title: `${city.label} · 청력 진료 예시 A`, area, subtitle: '청력검사 · 이명 상담 화면 예시', tags: ['청력검사', '이명 상담'], focus: ['test', 'tinnitus'], description: `${country.label} ${city.label}을 선택했을 때의 병원 소개 화면 예시입니다. 실제 의료기관이나 현지 진료 서비스를 확인한 정보가 아닙니다. 주소·의료진·예약·비용은 연결되지 않았습니다.` },
      { id: `global-hospital-${city.value}-b`, kind, countryCode, cityCode: city.value, title: `${city.label} · 귀 건강 진료 예시 B`, area, subtitle: '청력검사 · 보청기 상담 화면 예시', tags: ['청력검사', '보청기 상담'], focus: ['test', 'hearingAid'], description: `${country.label} ${city.label}의 검색·상세 레이아웃을 확인하기 위한 가상 카드입니다. 현지 보청기 처방 제도나 서비스 제공 여부를 의미하지 않으며 실제 방문 정보가 아닙니다.` },
    ] : [
      { id: `global-center-${city.value}-a`, kind, countryCode, cityCode: city.value, title: `${city.label} · 청력 케어센터 예시 A`, area, subtitle: '청력 확인 · 이명 관리 안내 화면 예시', tags: ['청력 확인', '청력검사 안내', '이명 관리 안내'], focus: ['test', 'tinnitus'], description: `${country.label} ${city.label}의 센터 검색·상세 화면을 확인하기 위한 가상 카드입니다. 실제 센터·전문 자격·현지 서비스 제공 여부를 확인한 정보가 아닙니다. 이명 관리 안내는 진단·치료가 아니며, 질환 진료가 필요하면 의료기관을 방문하세요. 주소·연락처·예약은 연결되지 않았습니다.` },
      { id: `global-center-${city.value}-b`, kind, countryCode, cityCode: city.value, title: `${city.label} · 보청기 적합센터 예시 B`, area, subtitle: '보청기 상담 · 적합 관리 화면 예시', tags: ['보청기 상담', '적합 관리', '청력 확인', '사후 관리'], focus: ['test', 'hearingAid'], description: `${country.label} ${city.label}에서 보청기 상담·적합 관리·사후 관리 정보를 배치하는 센터 화면 예시입니다. 실제 센터나 제품 가격·등록 여부·운영 정보를 의미하지 않습니다. 청력센터는 의료기관의 질환 진단·치료를 대체하지 않습니다.` },
    ];
    return examples.map((place, index): CarePlace => {
      const additionalFocus = additionalFocusGroups[index] ?? [];
      const additionalTags = careFocusOptions.filter(option => additionalFocus.includes(option.value)).map(option => option.label);
      return { ...place, focus: [...place.focus, ...additionalFocus], tags: [...place.tags, ...additionalTags] };
    }).filter(place => (focus === 'all' || place.focus.includes(focus)) && (!search || normalizeQuery([place.title, place.area, place.subtitle, country.englishName, city.englishName, ...place.tags].join(' ')).includes(search)));
  });
}
// Preserve the existing hospital service contract for callers and checks.
export function filterGlobalHospitalExamples(countryCode: string, cityCode: string, focus: CareFocus, query: string): CarePlace[] {
  return filterGlobalCareExamples('hospital', countryCode, cityCode, focus, query);
}
