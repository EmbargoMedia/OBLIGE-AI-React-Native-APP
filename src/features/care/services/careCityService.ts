import { City, State, type ICity } from 'country-state-city';
import { careCountries, type CareCity } from '@/features/care/constants/careGeography';

// Bundled geographic data only. No API, GPS, institution lookup or credentials.
// All cities in the installed dataset are included, not just the curated labels.
export interface CareDirectoryCity extends CareCity { stateCode?: string; stateName?: string; }
interface CityIndex { cities: CareDirectoryCity[]; byId: Map<string, CareDirectoryCity>; }
const countryIndexes = new Map<string, CityIndex>();

function normalizeName(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().replace(/[\s\-_'’]/g, '');
}
function cityIdentity(city: ICity): string {
  return `${city.countryCode}-${city.stateCode}-${encodeURIComponent(city.name.toLocaleLowerCase())}-${city.latitude ?? ''}-${city.longitude ?? ''}`;
}
function getCountryIndex(countryCode: string): CityIndex {
  const cached = countryIndexes.get(countryCode);
  if (cached) return cached;
  const country = careCountries.find(item => item.value === countryCode);
  if (!country) return { cities: [], byId: new Map() };

  const states = new Map(State.getStatesOfCountry(countryCode).map(state => [state.isoCode, state.name]));
  const aliases = new Map(country.cities.map(city => [normalizeName(city.englishName), city]));
  const usedAliases = new Set<string>();
  const byId = new Map<string, CareDirectoryCity>();
  const seenRecords = new Set<string>();
  for (const city of City.getCitiesOfCountry(countryCode) ?? []) {
    const identity = cityIdentity(city);
    if (seenRecords.has(identity)) continue;
    seenRecords.add(identity);
    const alias = aliases.get(normalizeName(city.name));
    const useAlias = Boolean(alias && !usedAliases.has(alias.value));
    const value = useAlias && alias ? alias.value : identity;
    if (byId.has(value)) continue;
    if (useAlias && alias) usedAliases.add(alias.value);
    byId.set(value, {
      value,
      label: useAlias && alias ? alias.label : city.name,
      englishName: city.name,
      stateCode: city.stateCode,
      stateName: states.get(city.stateCode) ?? city.stateCode,
    });
  }
  // Preserve Korean labels, default selections and existing saved favorite IDs.
  for (const city of country.cities) {
    if (!byId.has(city.value)) byId.set(city.value, { ...city });
  }
  const cities = Array.from(byId.values()).sort((a, b) => a.englishName.localeCompare(b.englishName) || (a.stateName ?? '').localeCompare(b.stateName ?? '') || a.value.localeCompare(b.value));
  const index = { cities, byId };
  countryIndexes.set(countryCode, index);
  return index;
}
export function getCareCities(countryCode: string): CareDirectoryCity[] {
  return getCountryIndex(countryCode).cities;
}
export function findCareCity(countryCode: string, cityCode: string): CareDirectoryCity | undefined {
  return getCountryIndex(countryCode).byId.get(cityCode);
}
export function getCareDirectoryCityOptions(countryCode: string) {
  const country = careCountries.find(item => item.value === countryCode);
  return getCareCities(countryCode).map(city => ({
    value: city.value,
    label: city.label,
    detail: [city.englishName, city.stateName, country?.label].filter(Boolean).join(' · '),
  }));
}
