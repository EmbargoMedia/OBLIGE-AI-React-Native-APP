import type { Language, QuestionnaireStage } from '../types';
import type { AssessmentSummary } from './scoring';
import { getCachedTranslation } from '../lib/autoTranslate';
import {
  INFANT_QUESTIONNAIRE_MAP,
  ADOLESCENT_QUESTIONNAIRE,
  ADULT_QUESTIONNAIRE,
} from '../data/questionnaires';
import { UI_STRINGS, UiStrings, UiCopy } from '../data/uiStrings';

export type { UiStrings, UiCopy };

/** BCP-47 locale used for dates and numbers on screen and in the export. */
export const LOCALES: Record<Language, string> = {
  ko: 'ko-KR',
  en: 'en-US',
  ja: 'ja-JP',
  zh: 'zh-CN',
  th: 'th-TH',
  hi: 'hi-IN',
  it: 'it-IT',
  fr: 'fr-FR',
};

export function formatDate(
  date: Date,
  language: Language,
  options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }
): string {
  try {
    return new Intl.DateTimeFormat(LOCALES[language] ?? LOCALES.en, options).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function localizeAssessmentSummary(
  summary: AssessmentSummary,
  _language: Language
): AssessmentSummary {
  return summary;
}

const MEMORY_WORD_TRANSLATIONS: Record<string, Record<Language, string>> = {
  banana: {
    ko: '바나나',
    en: 'Banana',
    ja: 'バナナ',
    zh: '香蕉',
    th: 'กล้วย',
    hi: 'केला',
    it: 'Banana',
    fr: 'Banane',
  },
  apple: {
    ko: '사과',
    en: 'Apple',
    ja: 'りんご',
    zh: '苹果',
    th: 'แอปเปิล',
    hi: 'सेब',
    it: 'Mela',
    fr: 'Pomme',
  },
  bicycle: {
    ko: '자전거',
    en: 'Bicycle',
    ja: '自転車',
    zh: '自行车',
    th: 'จักรยาน',
    hi: 'साइकिल',
    it: 'Bicicletta',
    fr: 'Vélo',
  },
  airplane: {
    ko: '비행기',
    en: 'Airplane',
    ja: '飛行機',
    zh: '飞机',
    th: 'เครื่องบิน',
    hi: 'हवाई जहाज़',
    it: 'Aeroplano',
    fr: 'Avion',
  },
  umbrella: {
    ko: '우산',
    en: 'Umbrella',
    ja: '傘',
    zh: '雨伞',
    th: 'ร่ม',
    hi: 'छाता',
    it: 'Ombrello',
    fr: 'Parapluie',
  },
  wallet: {
    ko: '지갑',
    en: 'Wallet',
    ja: '財布',
    zh: '钱包',
    th: 'กระเป๋าสตางค์',
    hi: 'बटुआ',
    it: 'Portafoglio',
    fr: 'Portefeuille',
  },
  chair: {
    ko: '의자',
    en: 'Chair',
    ja: '椅子',
    zh: '椅子',
    th: 'เก้าอี้',
    hi: 'कुर्سی',
    it: 'Sedia',
    fr: 'Chaise',
  },
};

const CANONICAL_MEMORY_KEY_BY_VARIANT: Record<string, string> = {};
for (const [canonicalKey, langMap] of Object.entries(MEMORY_WORD_TRANSLATIONS)) {
  CANONICAL_MEMORY_KEY_BY_VARIANT[canonicalKey] = canonicalKey;
  for (const val of Object.values(langMap)) {
    CANONICAL_MEMORY_KEY_BY_VARIANT[val.toLowerCase()] = canonicalKey;
  }
}

export function formatMemoryWord(word: string, langOrIsKo: Language | boolean): string {
  const clean = word.replace(/\s*[（(].*?[)）]/g, '').trim();
  const lang: Language =
    typeof langOrIsKo === 'boolean' ? (langOrIsKo ? 'ko' : 'en') : langOrIsKo;

  const key = CANONICAL_MEMORY_KEY_BY_VARIANT[clean.toLowerCase()];
  if (key && MEMORY_WORD_TRANSLATIONS[key]) {
    return MEMORY_WORD_TRANSLATIONS[key][lang] || MEMORY_WORD_TRANSLATIONS[key].en;
  }
  return clean;
}

/**
 * Maps canonical stored database/scoring option keys to their clean English display labels.
 * Stored keys remain unchanged for Supabase schema and clinical scoring compatibility.
 */
export const OPTION_LABELS_EN: Record<string, string> = {
  "미취학 또는 해당 없음": "Preschool / not applicable",
  "초등학교 졸업 이하": "Elementary school or below",
  "중학교 졸업": "Middle school graduate",
  "고등학교 졸업": "High school graduate",
  "전문대학 또는 대학교 재학": "Currently in college or university",
  "전문대학 또는 대학교 졸업": "College or university graduate",
  "대학원 재학 또는 졸업": "Graduate school (enrolled or completed)",
  "매우 여유로움": "Very comfortable",
  "다소 여유로움": "Somewhat comfortable",
  "보통": "Average",
  "다소 부담스러움": "Somewhat burdensome",
  "매우 부담스러움": "Very burdensome",
  "보청기를 사용하고 있음": "I use a hearing aid",
  "음성증폭기를 사용하고 있음": "I use a sound amplifier",
  "보청기와 음성증폭기를 모두 사용하고 있음": "I use both a hearing aid and a sound amplifier",
  "사용한 적은 있으나 현재는 사용하지 않음": "I have used one before but do not use one now",
  "사용한 적 없음": "I have never used one",
  "잘 모르겠음": "I’m not sure",
  "구매할 의향이 있음": "I intend to buy one",
  "제품 및 가격을 비교한 후 결정하고 싶음": "I want to compare products and prices before deciding",
  "전문가 상담 후 결정하고 싶음": "I want to decide after consulting a specialist",
  "현재는 구매 계획이 없음": "I have no plans to buy one at the moment",
  "이미 보청기를 사용하고 있음": "I already use a hearing aid",
  "응답하고 싶지 않음": "I prefer not to answer",
  "가능한 한 빨리": "As soon as possible",
  "1~3개월 이내": "Within 1–3 months",
  "3~6개월 이내": "Within 3–6 months",
  "6개월 이후": "After 6 months",
  "아직 정하지 않음": "Not decided yet",
  "가격": "Price",
  "음질 및 음성 명료도": "Sound quality and speech clarity",
  "착용감 및 무게": "Comfort and weight",
  "디자인 및 외관": "Design and appearance",
  "눈에 잘 띄지 않는 형태": "Discreet, hard-to-notice shape",
  "스마트폰 연동": "Smartphone connectivity",
  "배터리 지속 시간": "Battery life",
  "충전 편의성": "Ease of charging",
  "소음 감소 기능": "Noise reduction feature",
  "사용 편의성": "Ease of use",
  "전문가의 추천": "Specialist recommendation",
  "사후관리 및 보증": "After-sales care and warranty",
  "기타": "Other",
  "아직 고려하지 않음": "Haven’t considered yet",
  "예산을 아직 정하지 않음": "Budget not decided yet",
  "30만 원 미만": "Under KRW 300,000",
  "30만~60만 원 미만": "KRW 300,000 to under 600,000",
  "60만~100만 원 미만": "KRW 600,000 to under 1,000,000",
  "100만~200만 원 미만": "KRW 1,000,000 to under 2,000,000",
  "200만 원 이상": "KRW 2,000,000 or more",
  "남성": "Male",
  "여성": "Female",
  "선택안함": "Prefer not to say",
  "양쪽 귀 기준": "Both ears",
  "한쪽 귀 기준": "One ear",
  "예": "Yes",
  "아니오": "No",
  "불확실함": "Not sure",
  "가끔 그렇다": "Sometimes",
  "그렇지 않다": "Not true",
  "항상 그렇다": "Always",
  "양쪽 비슷함": "About the same in both ears",
  "오른쪽이 더 잘 들림": "Better in the right ear",
  "왼쪽이 더 잘 들림": "Better in the left ear"
};

/**
 * Accessor for UI text rendered in components.
 * Returns the default interface copy; all multi-language translations
 * are handled dynamically by AutoTranslateProvider on the rendered DOM.
 */
export function getT(_language?: Language): UiStrings {
  return UI_STRINGS;
}

/**
 * Returns the display label for a canonical stored option value.
 */
export function getOptionLabel(lang: Language, storedValue: string): string {
  if (lang === 'ko') return storedValue;
  const en = OPTION_LABELS_EN[storedValue] ?? storedValue;
  if (lang === 'en') return en;
  const hit = getCachedTranslation(en, lang);
  return hit ?? en;
}

/** Fill {placeholders} or {{placeholders}}: fmt('{n} selected', { n: 3 }) -> '3 selected' */
export function fmt(template: string, vars: Record<string, string | number>): string {
  if (!template) return '';
  return template.replace(/\{\{?(\w+)\}?\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Returns the questionnaire stage localized dynamically from runtime cache. */
export function localizeQuestionnaire(language: Language, stage: QuestionnaireStage): QuestionnaireStage {
  if (language === 'en') return stage;
  return {
    ...stage,
    title: getCachedTranslation(stage.title, language) ?? stage.title,
    description: getCachedTranslation(stage.description, language) ?? stage.description,
    questions: stage.questions.map((q) => {
      const qText = getCachedTranslation(q.text, language) ?? q.text;
      const qNote = q.note ? (getCachedTranslation(q.note, language) ?? q.note) : undefined;
      return {
        ...q,
        text: qText,
        note: qNote,
        options: q.options?.map((opt) => getCachedTranslation(opt, language) ?? opt),
      };
    }),
  };
}

/**
 * Resolves any string dynamically from the runtime translation engine.
 */
export function tr(text: string, lang: Language): string {
  if (!text || lang === 'en') return text;
  return getCachedTranslation(text, lang) ?? text;
}
