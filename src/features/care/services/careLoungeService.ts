import { Linking } from 'react-native';
import { carePlaceExamples, welfareBenefits, type BenefitCategory, type CareFocus, type CarePlace, type CareRegion } from '@/features/care/constants/careLounge';

function normalizeQuery(value: string): string { return value.normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, ''); }
export function filterCareExamples(kind: CarePlace['kind'], region: CareRegion, focus: CareFocus, query: string): CarePlace[] {
  const search = normalizeQuery(query);
  return carePlaceExamples.filter(place => place.kind === kind && (region === 'all' || place.region === region) && (focus === 'all' || place.focus.includes(focus)) && (!search || normalizeQuery([place.title, place.area, place.subtitle, ...place.tags].join(' ')).includes(search)));
}
export function filterWelfareBenefits(category: BenefitCategory, query: string) {
  const search = normalizeQuery(query);
  return welfareBenefits.filter(benefit => (category === 'all' || benefit.category === category) && (!search || normalizeQuery([benefit.title, benefit.summary, benefit.audience, benefit.categoryLabel].join(' ')).includes(search)));
}
export async function openWelfareSource(url: string): Promise<void> {
  if (!url.startsWith('https://www.nhis.or.kr/') && !url.startsWith('https://www.bokjiro.go.kr/')) throw new Error('공식 안내 주소를 확인해 주세요.');
  await Linking.openURL(url);
}
