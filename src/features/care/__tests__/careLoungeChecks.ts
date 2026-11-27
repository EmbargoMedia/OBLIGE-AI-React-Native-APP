import { carePageCopy, carePlaceExamples, careRoutes, welfareBenefits } from '@/features/care/constants/careLounge';
import { filterCareExamples, filterWelfareBenefits } from '@/features/care/services/careLoungeService';
import { careCountries } from '@/features/care/constants/careGeography';
import { filterGlobalCareExamples, filterGlobalHospitalExamples, getCareCityOptions, isCareCityInCountry } from '@/features/care/services/careHospitalDirectoryService';
import { runCareCurationChecks } from './careCurationChecks';
import { runCareFavoritesChecks } from './careFavoritesChecks';
import { runCareFocusChecks } from './careFocusChecks';
import { getCareCities } from '@/features/care/services/careCityService';
import { runCareCityChecks } from './careCityChecks';
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
export function runCareLoungeChecks(): void {
  runCareCityChecks();
  runCareCurationChecks();
  runCareFavoritesChecks();
  runCareFocusChecks();
  check(carePageCopy.hospital.title === '내게 맞는 청력병원', 'Hospital title must use the personal care wording.');
  check(careCountries.length === 50, 'Hospital and center country selectors must share exactly 50 countries.');
  check(new Set(careCountries.map(country => country.value)).size === 50, 'Country identifiers must be unique.');
  const cityIds = careCountries.flatMap(country => country.cities.map(city => city.value));
  check(new Set(cityIds).size === cityIds.length, 'City identifiers must be unique across countries.');
  for (const country of careCountries) {
    check(country.cities.length > 0, 'Every country needs selectable cities.');
    const options = getCareCityOptions(country.value);
    const allCities = getCareCities(country.value);
    check(options.length === allCities.length + 1 && options[0].value === 'all', 'City options must include the complete registered city list for the selected country.');
    const centerExamples = filterGlobalCareExamples('center', country.value, 'all', 'all', '');
    check(centerExamples.length === allCities.length * 2, 'Centers must offer examples for the same complete city choices as hospitals.');
    check(centerExamples.every(place => place.kind === 'center' && place.countryCode === country.value && place.title.includes('예시') && place.area.includes('예시')), 'Center results must remain country-scoped and visibly fictional.');
    check(centerExamples.every(place => place.description.includes('진단·치료')), 'Center examples must distinguish informational support from medical care.');
    const allExamples = filterGlobalHospitalExamples(country.value, 'all', 'all', '');
    check(allExamples.length === allCities.length * 2, 'Every registered city needs explicitly fictional layout examples.');
    check(allExamples.every(place => place.kind === 'hospital' && place.countryCode === country.value && place.title.includes('예시') && place.area.includes('예시')), 'Global examples must stay hospital-only, country-scoped and visibly fictional.');
    for (const city of country.cities) {
      const examples = filterGlobalHospitalExamples(country.value, city.value, 'all', '');
      check(examples.length === 2 && examples.every(place => place.cityCode === city.value), 'City selection must immediately scope the result list.');
      const cityCenters = filterGlobalCareExamples('center', country.value, city.value, 'all', '');
      check(cityCenters.length === 2 && cityCenters.every(place => place.cityCode === city.value), 'Center city choices must scope the result list.');
      check(new Set([...examples, ...cityCenters].map(place => place.id)).size === 4, 'Hospital and center examples must have separate identifiers.');
      check(filterGlobalCareExamples('center', country.value, city.value, 'hearingAid', '').length === 1, 'Center hearing-aid filters must change the displayed examples.');
      check(filterGlobalCareExamples('center', country.value, city.value, 'tinnitus', '').length === 1, 'Center tinnitus filters must show informational examples only.');
      check(filterGlobalHospitalExamples(country.value, city.value, 'tinnitus', '').length === 1, 'Global clinical-topic filters must change the displayed examples.');
    }
  }
  check(!isCareCityInCountry('JP', 'KR-seoul'), 'Country changes must not retain another country\'s city.');
  check(filterGlobalHospitalExamples('JP', 'KR-seoul', 'all', '').length === 0, 'Mismatched city/country must not fabricate results.');
  check(filterGlobalHospitalExamples('unknown', 'all', 'all', '').length === 0, 'Unknown countries must remain empty.');
  check(filterGlobalHospitalExamples('GB', 'GB-london', 'all', ' London ').length === 2, 'Global local search must accept English city names.');
  check(filterGlobalHospitalExamples('JP', 'JP-tokyo', 'all', '존재하지않는기관').length === 0, 'Unmatched global searches must stay empty.');
  check(filterGlobalCareExamples('center', 'JP', 'KR-seoul', 'all', '').length === 0, 'Center results must reject cities from another country.');
  check(filterGlobalCareExamples('center', 'unknown', 'all', 'all', '').length === 0, 'Center results must reject unknown countries.');
  check(filterGlobalCareExamples('center', 'GB', 'GB-london', 'all', ' London ').length === 2, 'Center search must accept English city names.');
  check(filterGlobalCareExamples('center', 'JP', 'JP-tokyo', 'all', '적합 관리').length === 1, 'Center keyword search must filter consultation services.');
  check(filterGlobalCareExamples('center', 'JP', 'JP-tokyo', 'all', '청력검사').length === 1, 'Center search must find hearing-test informational content.');
  check(filterGlobalCareExamples('center', 'JP', 'JP-tokyo', 'all', '존재하지않는기관').length === 0, 'Unmatched center searches must stay empty.');
  const hospitals = filterCareExamples('hospital', 'all', 'all', '');
  const centers = filterCareExamples('center', 'all', 'all', '');
  check(hospitals.length > 0 && hospitals.every(place => place.kind === 'hospital'), 'Hospital pages must never mix in center examples.');
  check(centers.length > 0 && centers.every(place => place.kind === 'center'), 'Center pages must contain only center examples.');
  check(filterCareExamples('hospital', 'seoul', 'all', '').every(place => place.region === 'seoul'), 'Region selection must filter the displayed examples.');
  check(filterCareExamples('hospital', 'all', 'tinnitus', '').every(place => place.focus.includes('tinnitus')), 'Service filters must affect the results.');
  check(filterCareExamples('hospital', 'all', 'all', ' 강 남 ').length === 1, 'Local search must normalize spaces.');
  check(filterCareExamples('center', 'all', 'tinnitus', '').length === 0, 'Unsupported center services must produce an empty state, not fabricated results.');
  check(filterCareExamples('hospital', 'all', 'all', '존재하지않는기관').length === 0, 'Unmatched queries must stay empty.');
  check(new Set(carePlaceExamples.map(place => place.id)).size === carePlaceExamples.length, 'Example IDs must be unique.');
  check(carePlaceExamples.every(place => place.title.includes('예시') && place.area.includes('예시')), 'Every example must be visibly identified as fictional.');
  check(Object.values(careRoutes).length === 3 && new Set(Object.values(careRoutes)).size === 3, 'Each service must have a separate route.');
  check(filterWelfareBenefits('all', '').length === welfareBenefits.length, 'The welfare default must show all curated benefits.');
  check(filterWelfareBenefits('hearing', '').every(benefit => benefit.category === 'hearing'), 'Welfare topic changes must filter content.');
  check(filterWelfareBenefits('all', '수어통역').some(benefit => benefit.id === 'sign-language'), 'Welfare search must discover communication support.');
  check(welfareBenefits.every(benefit => Boolean(benefit.audience && benefit.application && benefit.preparation && benefit.caution)), 'Every benefit needs eligibility, application, preparation, and limitations.');
  check(welfareBenefits.every(benefit => benefit.sourceUrl.startsWith('https://www.nhis.or.kr/') || benefit.sourceUrl.startsWith('https://www.bokjiro.go.kr/')), 'Benefits must link only to the cited official sources.');
}
