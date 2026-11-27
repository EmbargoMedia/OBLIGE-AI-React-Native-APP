import { careCountries } from '@/features/care/constants/careGeography';
import { careFacilityPhotos, carePhotoLimit, careRadiusOptions } from '@/features/care/constants/careCuration';
import { curateCarePreview, formatCarePreviewDistance, isCareRadius } from '@/features/care/services/careCurationService';
function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
export function runCareCurationChecks(): void {
  check(careCountries.length === 50, 'Both screens must retain the shared fifty-country selector.');
  check(careRadiusOptions.map(option => option.label).join('|') === '100m|500m|1km|2km|3km', 'All five requested radii must be selectable.');
  check(!isCareRadius('4000') && !isCareRadius('invalid'), 'Unknown radius choices must be rejected.');
  check(formatCarePreviewDistance(80) === '80m' && formatCarePreviewDistance(1650) === '1.65km', 'Distances must format consistently.');
  for (const country of careCountries) {
    for (const city of country.cities) {
      for (const kind of ['hospital', 'center'] as const) {
        for (const [index, option] of careRadiusOptions.entries()) {
          const places = curateCarePreview(kind, country.value, city.value, 'all', '', option.value);
          check(places.length === index + 1, 'Radius selection must visibly filter the local fixtures.');
          check(places.every(place => place.kind === kind && place.countryCode === country.value && place.cityCode === city.value), 'Results must stay in their selected city and institution category.');
          check(places.every(place => place.title.includes('예시') && place.area.includes('가상') && place.description.includes('실제 전경')), 'Locations and photos must remain explicitly fictional.');
          check(places.every(place => (place.previewDistanceMeters ?? Infinity) <= Number(option.value)), 'Results beyond the selected radius must not appear.');
          check(places.every((place, position) => position === 0 || (places[position - 1].previewDistanceMeters ?? 0) <= (place.previewDistanceMeters ?? 0)), 'Results must be ordered by illustrative distance.');
          check(places.every(place => place.photos?.length === carePhotoLimit && new Set(place.photos.map(photo => photo.id)).size === carePhotoLimit), 'Every institution fixture must expose at most five selectable, distinct photo entries.');
          check(places.every(place => place.photos?.[0].id === 'front'), 'The listing cover must start with the frontage atmosphere photo.');
          check(new Set(places.map(place => place.id)).size === places.length, 'Curated fixture identifiers must be unique.');
        }
      }
    }
  }
  check(curateCarePreview('hospital', 'JP', 'KR-seoul', 'all', '', '3000').length === 0, 'Invalid country/city combinations must stay empty.');
  check(curateCarePreview('center', 'unknown', 'KR-seoul', 'all', '', '3000').length === 0, 'Unknown countries must not generate nearby fixtures.');
  check(curateCarePreview('hospital', 'KR', 'all', 'all', '', '3000').length === 0, 'Distances from multiple cities must never masquerade as one origin.');
  check(curateCarePreview('hospital', 'JP', 'JP-tokyo', 'all', ' Tokyo ', '3000').length === 5, 'English city searches must work on the fictional curation.');
  check(curateCarePreview('center', 'KR', 'KR-seoul', 'all', '없는기관', '3000').length === 0, 'Unmatched search must show an empty state.');
  check(curateCarePreview('center', 'KR', 'KR-seoul', 'hearingAid', '', '100').length === 0, 'Topic and radius must filter together.');
  check(curateCarePreview('hospital', 'KR', 'KR-seoul', 'tinnitus', '', '3000').length === 3, 'Topic changes must alter the radius-scoped results.');
  const hospitals = curateCarePreview('hospital', 'KR', 'KR-seoul', 'all', '', '3000');
  const centers = curateCarePreview('center', 'KR', 'KR-seoul', 'all', '', '3000');
  check(new Set([...hospitals, ...centers].map(place => place.id)).size === 10, 'Hospitals and centers must not share fixture identifiers.');
  check(hospitals[0].photos !== hospitals[1].photos && hospitals[0].photos?.[0] !== careFacilityPhotos[0], 'Gallery data must not mutate the shared photo definitions.');
}
