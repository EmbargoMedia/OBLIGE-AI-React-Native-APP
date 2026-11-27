import { careFocusOptions, type CareFocus } from '@/features/care/constants/careLounge';
import { careCountries } from '@/features/care/constants/careGeography';
import { filterGlobalCareExamples } from '@/features/care/services/careHospitalDirectoryService';
import { curateCarePreview } from '@/features/care/services/careCurationService';

function check(condition: boolean, message: string): void { if (!condition) throw new Error(message); }
const additions: { value: CareFocus; label: string }[] = [
  { value: 'voiceAmplifier', label: '음성증폭기' }, { value: 'vertigo', label: '어지럼증' },
  { value: 'earFullness', label: '귀먹먹함' }, { value: 'hyperacusis', label: '소리과민증' },
  { value: 'speechRehabilitation', label: '언어재활' }, { value: 'sleepRehabilitation', label: '수면재활' },
  { value: 'cognitiveCounseling', label: '인지상담' },
];
export function runCareFocusChecks(): void {
  check(careFocusOptions.length === 11, 'Keep all four existing categories and add seven new categories.');
  check(new Set(careFocusOptions.map(option => option.value)).size === careFocusOptions.length, 'Category identifiers must be unique.');
  for (const addition of additions) {
    check(careFocusOptions.some(option => option.value === addition.value && option.label === addition.label), 'Requested category labels must match exactly.');
  }
  for (const country of careCountries) {
    for (const city of country.cities) {
      for (const kind of ['hospital', 'center'] as const) {
        const all = curateCarePreview(kind, country.value, city.value, 'all', '', '3000');
        check(all.length === 5, 'Adding categories must not change the fixture count.');
        check(all.every((place, index) => place.id === `preview-${kind}-${city.value}-${String.fromCharCode(97 + index)}`), 'Existing saved fixture identifiers must remain stable.');
        for (const addition of additions) {
          const templates = filterGlobalCareExamples(kind, country.value, city.value, addition.value, '');
          check(templates.length === 1, 'Both kinds must have a matching fictional template for every added topic.');
          const selected = curateCarePreview(kind, country.value, city.value, addition.value, '', '1000');
          check(selected.length > 0 && selected.length < 3, 'Every new category must filter the default 1km list rather than only change chip styling.');
          check(selected.every(place => place.focus.includes(addition.value) && place.tags.includes(addition.label) && place.kind === kind), 'Category content must match the selection and institution kind.');
          const searched = curateCarePreview(kind, country.value, city.value, 'all', ` ${addition.label} `, '3000');
          const filtered = curateCarePreview(kind, country.value, city.value, addition.value, '', '3000');
          check(searched.map(place => place.id).join('|') === filtered.map(place => place.id).join('|'), 'Keyword searches and topic filters must return the same matching fixtures.');
          const nearest = curateCarePreview(kind, country.value, city.value, addition.value, '', '100');
          check(nearest.every(place => (place.previewDistanceMeters ?? Infinity) <= 100 && place.focus.includes(addition.value)), 'Radius and topic filters must remain combined.');
          check(filtered.every(place => place.title.includes('예시') && place.area.includes('가상') && place.photos?.length === 5), 'Fictional labels and five-photo galleries must remain intact.');
        }
      }
    }
  }
}
