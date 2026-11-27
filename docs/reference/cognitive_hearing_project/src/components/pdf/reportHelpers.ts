import {
  UserDemographics,
  SoundScreeningResult,
  CognitiveClockResult,
  CognitiveMemoryResult,
  CognitivePatternResult,
  Language,
} from '../../types';
import { AssessmentSummary } from '../../utils/scoring';
import { getOptionLabel } from '../../utils/localize';

export interface ClinicalReportPdfProps {
  demographics: UserDemographics;
  summary: AssessmentSummary;
  soundResults: SoundScreeningResult[];
  clockResult: CognitiveClockResult | null;
  patternResult?: CognitivePatternResult | null;
  memoryResult?: CognitiveMemoryResult | null;
  questionnaireAnswers?: Record<number, string>;
  language?: Language;
  reportNo?: string;
  translationDictionary?: Record<string, string>;
}

export const EDUCATION_EN_MAP: Record<string, string> = {
  '미취학 또는 해당 없음': 'Pre-school / N/A',
  '초등학교 졸업 이하': 'Elementary School or below',
  '중학교 졸업': 'Middle School Graduate',
  '고등학교 졸업': 'High School Graduate',
  '전문대학 또는 대학교 재학': 'College / University (Enrolled)',
  '전문대학 또는 대학교 졸업': 'College / University Graduate',
  '대학원 재학 또는 졸업': 'Graduate School or higher',
};

export const DEVICE_USAGE_EN_MAP: Record<string, string> = {
  '보청기를 사용하고 있음': 'Currently using hearing aid',
  '음성증폭기를 사용하고 있음': 'Currently using PSAP',
  '보청기와 음성증폭기를 모두 사용하고 있음': 'Using hearing aid & PSAP',
  '사용한 적은 있으나 현재는 사용하지 않음': 'Previously used (not currently)',
  '사용한 적 없음': 'Never used',
  '잘 모르겠음': 'Not sure',
};

export const ANSWER_EN_MAP: Record<string, string> = {
  '예': 'Yes',
  '가끔': 'Sometimes',
  '아니오': 'No',
  '모름': 'Unsure',
  '잘 모르겠음': 'Not sure',
  '양쪽 비슷함': 'Similar in both ears',
  '오른쪽이 더 잘 들림': 'Better in right ear',
  '왼쪽이 더 잘 들림': 'Better in left ear',
};

const NOT_ANSWERED_BY_LANG: Record<Language, string> = {
  ko: '미응답',
  en: 'Not answered',
  ja: '未回答',
  zh: '未作答',
  th: 'ไม่ได้ตอบ',
  hi: 'उत्तर नहीं दिया',
  it: 'Nessuna risposta',
  fr: 'Sans réponse',
};

export function localizeDemographicValue(
  value: string | undefined,
  map: Record<string, string>,
  langOrIsKo: Language | boolean,
  fallbackKo: string,
  fallbackEn: string
): string {
  const lang: Language =
    typeof langOrIsKo === 'boolean' ? (langOrIsKo ? 'ko' : 'en') : langOrIsKo;
  if (!value) {
    if (lang === 'ko') return fallbackKo;
    const mappedFallback = getOptionLabel(lang, fallbackKo);
    return mappedFallback !== fallbackKo ? mappedFallback : fallbackEn;
  }
  if (lang === 'ko') return value;
  const optTranslated = getOptionLabel(lang, value);
  if (optTranslated !== value) {
    return optTranslated;
  }
  return map[value] || value;
}

export function localizeSurveyAnswer(
  ans: string | undefined,
  langOrIsKo: Language | boolean
): string {
  const lang: Language =
    typeof langOrIsKo === 'boolean' ? (langOrIsKo ? 'ko' : 'en') : langOrIsKo;
  if (!ans) return NOT_ANSWERED_BY_LANG[lang] || NOT_ANSWERED_BY_LANG.en;
  if (lang === 'ko') return ans;
  const optTranslated = getOptionLabel(lang, ans);
  if (optTranslated !== ans) {
    return optTranslated;
  }
  return ANSWER_EN_MAP[ans] || ans;
}

export function getFontsBaseUrl(): string {
  if (typeof globalThis !== 'undefined' && 'location' in globalThis && globalThis.location) {
    const baseUrl =
      (typeof import.meta !== 'undefined' &&
        (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL) ||
      '/';
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    return `${globalThis.location.origin}${normalizedBase}fonts`;
  }
  return '/fonts';
}
