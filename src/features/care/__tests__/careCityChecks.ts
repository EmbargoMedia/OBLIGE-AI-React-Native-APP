import { City } from 'country-state-city';
import { careCountries } from '@/features/care/constants/careGeography';
import { findCareCity, getCareCities, getCareDirectoryCityOptions } from '@/features/care/services/careCityService';
import { getCareCityOptions, isCareCityInCountry } from '@/features/care/services/careHospitalDirectoryService';
import { curateCarePreview } from '@/features/care/services/careCurationService';

function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
export function runCareCityChecks(): void {
  let extendedCountryCount = 0;
  for (const country of careCountries) {
    const cities = getCareCities(country.value);
    const options = getCareDirectoryCityOptions(country.value);
    check(cities.length > 0 && options.length === cities.length, 'Expose the complete registered city list without pagination truncation.');
    check(getCareCities(country.value) === cities, 'Cache country city indexes rather than rebuilding every render.');
    check(new Set(cities.map(city => city.value)).size === cities.length, 'City identifiers must be unique, including same-name cities in different states.');
    const registered = new Set(cities.map(city => `${city.englishName}|${city.stateCode ?? ''}`));
    for (const city of City.getCitiesOfCountry(country.value) ?? []) {
      check(registered.has(`${city.name}|${city.stateCode}`), 'Every source city must remain selectable, not just major cities.');
    }
    for (const city of country.cities) {
      check(findCareCity(country.value, city.value)?.label === city.label, 'Preserve existing Korean names, default selections and saved city IDs.');
    }
    check(getCareCityOptions(country.value).length === cities.length + 1, 'The shared selector contract includes all registered cities and its aggregate option.');
    const additional = cities.find(city => !country.cities.some(major => major.value === city.value));
    if (additional) {
      extendedCountryCount += 1;
      check(isCareCityInCountry(country.value, additional.value), 'New cities must pass country-scoped validation.');
      check(!isCareCityInCountry(country.value === 'KR' ? 'JP' : 'KR', additional.value), 'A city cannot be selected under another country.');
      for (const kind of ['hospital', 'center'] as const) {
        const places = curateCarePreview(kind, country.value, additional.value, 'all', '', '3000');
        check(places.length === 5 && places.every(place => place.cityCode === additional.value), 'New city selections must update both directory previews.');
        check(places.every(place => place.title.includes('예시')), 'Expanding geography must not claim real hospital or center data.');
      }
    }
  }
  check(extendedCountryCount > 25, 'Most country lists must expand beyond the former small major-city lists.');
  check(getCareCities('unknown').length === 0 && !findCareCity('JP', 'KR-seoul'), 'Reject unknown countries and stale cross-country selections.');
}
