import { curateCarePreview } from '@/features/care/services/careCurationService';
import { getCarePlaceDisplayName, makeCareFavorite, resolveSavedCarePlace, validateCareFavorites } from '@/features/care/services/careFavoritesService';
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
export function runCareFavoritesChecks(): void {
  const hospital = curateCarePreview('hospital', 'KR', 'KR-seoul', 'all', '', '3000')[0];
  const center = curateCarePreview('center', 'JP', 'JP-tokyo', 'all', '', '3000')[0];
  check(Boolean(hospital && center), 'The favorites fixtures must exist.');
  const first = { ...makeCareFavorite(hospital), savedAt: '2026-11-18T08:00:00.000Z' };
  const second = { ...makeCareFavorite(center), savedAt: '2026-11-18T09:00:00.000Z' };
  const restored = validateCareFavorites(JSON.parse(JSON.stringify([first, second])));
  check(restored.length === 2 && restored[0].placeId === center.id, 'Favorites must restore both types and show the latest save first.');
  check(resolveSavedCarePlace(restored[0])?.id === center.id, 'Reopened items must resolve to their original fixture.');
  check(resolveSavedCarePlace(restored[1])?.photos?.length === 5, 'Reopened fixtures must retain their five reference photos.');
  check(validateCareFavorites([first, first]).length === 1, 'A fixture must never be stored twice.');
  check(validateCareFavorites([null, 5, {}, { ...first, savedAt: 'not-a-date' }, { ...first, countryCode: 'JP' }, { ...first, kind: 'center' }]).length === 0, 'Malformed and mismatched records must be rejected.');
  check(validateCareFavorites({ records: [first] }).length === 0, 'Unknown storage structures must not become saved records.');
  check(validateCareFavorites(restored.filter(record => record.placeId !== center.id)).length === 1, 'Removing one favorite must preserve the other.');
  check(validateCareFavorites([]).length === 0, 'An empty persisted list must remain empty.');
  const sanitized = validateCareFavorites([{ ...first, photos: ['private-data'], latitude: 37, longitude: 127, userId: 'example' }])[0];
  check(Object.keys(sanitized).sort().join('|') === 'cityCode|countryCode|kind|placeId|savedAt', 'Only fixture metadata may be stored, never images, account IDs or GPS coordinates.');
  check(getCarePlaceDisplayName(hospital) === '청력병원 A' && getCarePlaceDisplayName(center) === '청력센터 A', 'Cards must use concise names instead of removed introduction blocks.');
}
