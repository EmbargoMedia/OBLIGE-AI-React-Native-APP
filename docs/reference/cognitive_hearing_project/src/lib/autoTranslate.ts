import { Language } from '../types';
import {
  maskTokens,
  unmaskTokens,
  UNIVERSAL_LATIN_TOKENS_RE,
  URL_OR_EMAIL_RE,
  REPORT_CODE_RE,
  PURE_NUMERIC_OR_SYMBOL_RE,
  PURE_ACOUSTIC_UNIT_RE,
} from './tokenMasker';

export const ALL_SUPPORTED_LANGUAGES: Language[] = [
  'ko',
  'en',
  'ja',
  'zh',
  'th',
  'hi',
  'it',
  'fr',
];

const TARGET_LANG_API_CODE: Record<Language, string> = {
  ko: 'ko',
  en: 'en',
  ja: 'ja',
  zh: 'zh-CN',
  th: 'th',
  hi: 'hi',
  it: 'it',
  fr: 'fr',
};

const STORAGE_KEY_PREFIX = 'oblige_auto_i18n_v3_';

// Script character class detectors
const HANGUL_RE = /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/;
const KANA_RE = /[\u3040-\u30FF]/;
const CJK_IDEO_RE = /[\u4E00-\u9FFF]/;
const THAI_RE = /[\u0E00-\u0E7F]/;
const DEVANAGARI_RE = /[\u0900-\u097F]/;

// In-memory runtime caches (backed by browser localStorage + Vite server disk cache)
const runtimeTranslationMaps = new Map<Language, Map<string, string>>();
const knownTargetStrings = new Map<Language, Set<string>>();
const loadedFromStorage = new Set<Language>();

for (const lang of ALL_SUPPORTED_LANGUAGES) {
  runtimeTranslationMaps.set(lang, new Map());
  knownTargetStrings.set(lang, new Set());
}

type TranslationUpdateListener = (lang: Language) => void;
const translationUpdateListeners = new Set<TranslationUpdateListener>();

export function addTranslationUpdateListener(listener: TranslationUpdateListener): () => void {
  translationUpdateListeners.add(listener);
  return () => {
    translationUpdateListeners.delete(listener);
  };
}

function notifyTranslationUpdate(lang: Language): void {
  translationUpdateListeners.forEach((fn) => {
    try {
      fn(lang);
    } catch (e) {
      console.warn('[autoTranslate] listener error:', e);
    }
  });
}

function hasBrowserLocalStorage(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    return typeof window.localStorage !== 'undefined' && typeof window.localStorage.getItem === 'function';
  } catch {
    return false;
  }
}

function ensureStorageLoaded(lang: Language): void {
  if (loadedFromStorage.has(lang)) return;
  loadedFromStorage.add(lang);

  if (!hasBrowserLocalStorage()) return;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY_PREFIX}${lang}`);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, string>;
    const rMap = runtimeTranslationMaps.get(lang)!;
    const kSet = knownTargetStrings.get(lang)!;
    for (const [src, dst] of Object.entries(parsed)) {
      if (typeof dst === 'string' && dst.trim()) {
        // Discard poisoned entries where non-English target was stored as identical to English source
        if (lang !== 'en' && dst === src && /[a-zA-Z]{3,}/.test(src)) {
          continue;
        }
        rMap.set(src, dst);
        kSet.add(dst);
      }
    }
  } catch {
    // Ignore storage read issues
  }
}

export function persistStorageImmediate(lang: Language): void {
  if (!hasBrowserLocalStorage()) return;
  try {
    const rMap = runtimeTranslationMaps.get(lang);
    if (!rMap) return;
    const obj: Record<string, string> = {};
    rMap.forEach((dst, src) => {
      obj[src] = dst;
    });
    window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${lang}`, JSON.stringify(obj));
  } catch {
    // Ignore quota issues
  }
}

export function isNonTranslatableToken(core: string): boolean {
  if (!core) return true;
  if (URL_OR_EMAIL_RE.test(core)) return true;
  if (REPORT_CODE_RE.test(core)) return true;
  if (PURE_NUMERIC_OR_SYMBOL_RE.test(core)) return true;
  if (PURE_ACOUSTIC_UNIT_RE.test(core)) return true;

  const upper = core.toUpperCase();
  if (
    upper === 'OBLIGE AI' ||
    upper === 'OBLIGE AI HEALTHCARE' ||
    upper === 'EMBARGO MEDIA' ||
    upper === 'O'
  ) {
    return true;
  }

  if (core.length === 1 && core.charCodeAt(0) < 128) {
    return true;
  }

  return false;
}

function hasTranslatableLatinWords(text: string): boolean {
  const stripped = text.replace(UNIVERSAL_LATIN_TOKENS_RE, ' ');
  return /[A-Za-z\u00C0-\u024F]{2,}/.test(stripped);
}

function hasForeignScriptForLanguage(core: string, targetLang: Language): boolean {
  const hasHangul = HANGUL_RE.test(core);
  const hasKana = KANA_RE.test(core);
  const hasCjk = CJK_IDEO_RE.test(core);
  const hasThai = THAI_RE.test(core);
  const hasDeva = DEVANAGARI_RE.test(core);
  const hasLatin = hasTranslatableLatinWords(core);

  switch (targetLang) {
    case 'en':
    case 'it':
    case 'fr':
      return hasHangul || hasKana || hasCjk || hasThai || hasDeva;
    case 'ko':
      return hasKana || hasThai || hasDeva || hasLatin;
    case 'ja':
      return hasHangul || hasThai || hasDeva || hasLatin;
    case 'zh':
      return hasHangul || hasKana || hasThai || hasDeva || hasLatin;
    case 'th':
      return hasHangul || hasKana || hasCjk || hasDeva || hasLatin;
    case 'hi':
      return hasHangul || hasKana || hasCjk || hasThai || hasLatin;
    default:
      return true;
  }
}

export function sanitizeTranslatedText(raw: string, targetLang: Language): string {
  if (!raw) return raw;
  let out = raw;

  out = out.replace(/([^()]+?)\s*\(([^()]+)\)/g, (full, before: string, inside: string) => {
    const b = before.trim();
    const i = inside.trim();
    if (!b || !i) return full;
    if (b.toLowerCase() === i.toLowerCase()) {
      return b;
    }
    return full;
  });

  if (targetLang !== 'en') {
    out = out.replace(/\s*\(Select Language\)/gi, '');
  }

  if (targetLang === 'ja') {
    // Translate international "Copyright" token into Japanese standard "著作権"
    out = out.replace(/\bCopyright\b/gi, '著作権');
  }

  if (targetLang === 'en') {
    out = out.replace(
      /\s*\([^()]*[\uAC00-\uD7AF\u3040-\u30FF\u4E00-\u9FFF\u0E00-\u0E7F\u0900-\u097F][^()]*\)/g,
      ''
    );
  }

  return out.trim() || raw;
}

export function needsTranslation(core: string, targetLang: Language): boolean {
  const trimmed = core.trim();
  if (isNonTranslatableToken(trimmed)) {
    return false;
  }

  ensureStorageLoaded(targetLang);

  const runtimeHit = runtimeTranslationMaps.get(targetLang)?.get(trimmed);
  if (runtimeHit !== undefined) {
    if (targetLang !== 'en' && runtimeHit === trimmed && /[a-zA-Z]{3,}/.test(trimmed)) {
      runtimeTranslationMaps.get(targetLang)?.delete(trimmed);
    } else {
      return runtimeHit !== trimmed;
    }
  }

  if (knownTargetStrings.get(targetLang)?.has(trimmed)) {
    if (!hasForeignScriptForLanguage(trimmed, targetLang)) {
      return false;
    }
  }

  if (hasForeignScriptForLanguage(trimmed, targetLang)) {
    return true;
  }

  if (targetLang !== 'en' && hasTranslatableLatinWords(trimmed)) {
    return true;
  }

  return false;
}

export function getCachedTranslation(core: string, targetLang: Language): string | null {
  const trimmed = core.trim();
  if (!trimmed || isNonTranslatableToken(trimmed)) {
    return trimmed;
  }

  ensureStorageLoaded(targetLang);

  const runtimeHit = runtimeTranslationMaps.get(targetLang)?.get(trimmed);
  if (runtimeHit !== undefined) {
    if (targetLang !== 'en' && runtimeHit === trimmed && /[a-zA-Z]{3,}/.test(trimmed)) {
      return null;
    }
    return runtimeHit;
  }

  if (
    knownTargetStrings.get(targetLang)?.has(trimmed) &&
    !hasForeignScriptForLanguage(trimmed, targetLang)
  ) {
    return trimmed;
  }

  if (!needsTranslation(trimmed, targetLang)) {
    return trimmed;
  }

  return null;
}

// -----------------------------------------------------------------------------
// Network Batch Client with Strict Token Masking Protection
// -----------------------------------------------------------------------------
async function fetchDirectBrowserGtxSingle(text: string, tl: string): Promise<string> {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
    tl
  )}&dt=t&q=${encodeURIComponent(text)}`;
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Browser GTX HTTP ${resp.status}`);
  }
  const data = (await resp.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    return text;
  }
  const segs = data[0] as Array<[string, ...unknown[]]>;
  return segs.map((s) => (Array.isArray(s) && typeof s[0] === 'string' ? s[0] : '')).join('');
}

async function fetchDirectBrowserGtxBatch(texts: string[], targetLang: Language): Promise<string[]> {
  const tl = TARGET_LANG_API_CODE[targetLang] || targetLang;
  const chunks: string[][] = [];
  let cur: string[] = [];
  let curLen = 0;

  for (const t of texts) {
    if (cur.length >= 35 || (curLen + t.length > 2500 && cur.length > 0)) {
      chunks.push(cur);
      cur = [];
      curLen = 0;
    }
    cur.push(t);
    curLen += t.length + 2;
  }
  if (cur.length > 0) chunks.push(cur);

  const chunkResults = await Promise.all(
    chunks.map(async (chunk) => {
      if (chunk.length === 1 || chunk.some((s) => s.includes('\n'))) {
        return Promise.all(chunk.map((s) => fetchDirectBrowserGtxSingle(s, tl)));
      }

      try {
        const joined = chunk.join('\n\n');
        const resJoined = await fetchDirectBrowserGtxSingle(joined, tl);
        const split = resJoined.split(/\n\s*\n/);
        if (split.length === chunk.length && split.every((p) => p.trim().length > 0)) {
          return split.map((p) => p.trim());
        }
      } catch {
        // Fallback
      }

      return Promise.all(chunk.map((s) => fetchDirectBrowserGtxSingle(s, tl)));
    })
  );

  return chunkResults.flat();
}

async function requestNeuralBatch(texts: string[], targetLang: Language): Promise<string[]> {
  if (texts.length === 0) return [];

  // Apply strict Regex Token Masking to preserve all numbers, acoustic units, and placeholders
  const maskedBatches = texts.map((t) => maskTokens(t));
  const stringsToSend = maskedBatches.map((m) => m.maskedText);

  let rawResults: string[] = new Array<string>(texts.length);

  try {
    const resp = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: stringsToSend, targetLang }),
    });
    if (resp.ok) {
      const json = (await resp.json()) as { translations?: string[] };
      if (Array.isArray(json.translations) && json.translations.length === texts.length) {
        rawResults = [...json.translations];
      }
    }
  } catch {
    // Fallback to client GTX
  }

  // Detect which specific items remained untranslated in English
  const untranslatedIndices: number[] = [];
  texts.forEach((_, idx) => {
    const val = rawResults[idx];
    const isUntranslated =
      !val || (targetLang !== 'en' && val === stringsToSend[idx] && /[a-zA-Z]{3,}/.test(val));
    if (isUntranslated) {
      untranslatedIndices.push(idx);
    }
  });

  // Only retry direct browser GTX on the specific untranslated indices
  if (untranslatedIndices.length > 0) {
    try {
      const retryTexts = untranslatedIndices.map((i) => stringsToSend[i]);
      const retryResults = await fetchDirectBrowserGtxBatch(retryTexts, targetLang);
      untranslatedIndices.forEach((origIdx, rIdx) => {
        if (retryResults[rIdx] && retryResults[rIdx].trim()) {
          rawResults[origIdx] = retryResults[rIdx];
        }
      });
    } catch (err) {
      console.warn('[autoTranslate] Direct browser GTX fallback warning:', err);
    }
  }

  // Ensure no undefined slots
  for (let i = 0; i < texts.length; i++) {
    if (!rawResults[i]) {
      rawResults[i] = stringsToSend[i];
    }
  }

  // Unmask tokens back into exact original numbers, frequencies, and punctuation
  return rawResults.map((translatedMasked, idx) => {
    const tokens = maskedBatches[idx].tokens;
    const restored = unmaskTokens(translatedMasked || stringsToSend[idx], tokens);
    return sanitizeTranslatedText(restored, targetLang);
  });
}

/**
 * Translates a comma-separated street address part-by-part.
 * Preserves house numbers, unit codes, and postal numbers while translating
 * street names, roads, layout/blocks, districts, cities, and countries into
 * the target language.
 */
export async function translateAddress(rawAddress: string, targetLang: Language): Promise<string> {
  if (!rawAddress || targetLang === 'en') return rawAddress;
  const parts = rawAddress.split(/,\s*/);
  if (parts.length <= 1) {
    return translateText(rawAddress, targetLang);
  }

  const translatedParts = await Promise.all(
    parts.map(async (part) => {
      const trimmed = part.trim();
      if (!trimmed || /^[\d\s\/-]+$/.test(trimmed)) {
        return trimmed;
      }
      return translateText(trimmed, targetLang);
    })
  );

  const delimiter = targetLang === 'ja' ? '、' : targetLang === 'zh' ? '，' : ', ';
  return translatedParts.join(delimiter);
}

/**
 * Translates compound clinic and doctor titles separated by ' | ' or ' - ' or ' — '.
 * Ensures doctor names and specialties translate cleanly and can be transliterated
 * into native scripts (e.g. Katakana, Hangul, Devanagari) without truncation damage.
 */
export async function translateClinicName(rawName: string, targetLang: Language): Promise<string> {
  if (!rawName || targetLang === 'en') return rawName;
  const tokens = rawName.split(/(\s+[|\-–—]\s+)/);
  if (tokens.length <= 1) {
    return translateText(rawName, targetLang);
  }

  const translatedTokens = await Promise.all(
    tokens.map(async (tok) => {
      if (/^\s*[|\-–—]\s*$/.test(tok)) return tok;
      const trimmed = tok.trim();
      if (!trimmed) return tok;
      return translateText(trimmed, targetLang);
    })
  );

  return translatedTokens.join('');
}

// -----------------------------------------------------------------------------
// Zero-Delay Micro-Batched Async Queue
// -----------------------------------------------------------------------------
interface PendingQueueState {
  items: Map<string, Array<(translated: string) => void>>;
  timer: ReturnType<typeof setTimeout> | null;
}

const queuesByLang = new Map<Language, PendingQueueState>();
const inflightPromises = new Map<string, Promise<string>>();

function flushLanguageQueue(lang: Language): void {
  const q = queuesByLang.get(lang);
  if (!q || q.items.size === 0) return;

  const entries = Array.from(q.items.entries());
  q.items.clear();
  q.timer = null;

  const uniqueTexts = entries.map(([src]) => src);

  void requestNeuralBatch(uniqueTexts, lang).then((rawResults) => {
    const rMap = runtimeTranslationMaps.get(lang)!;
    const kSet = knownTargetStrings.get(lang)!;
    let updatedStorage = false;

    entries.forEach(([src, resolvers], idx) => {
      const clean = rawResults[idx] ?? src;
      inflightPromises.delete(`${lang}::${src}`);

      const isUntranslatedEnglish = lang !== 'en' && clean === src && /[a-zA-Z]{3,}/.test(src);
      if (!isUntranslatedEnglish && (clean !== src || !hasForeignScriptForLanguage(clean, lang))) {
        rMap.set(src, clean);
        kSet.add(clean);
        updatedStorage = true;
      }

      for (const resolve of resolvers) {
        resolve(clean);
      }
    });

    if (updatedStorage) {
      persistStorageImmediate(lang);
      notifyTranslationUpdate(lang);
    }
  });
}

export function translateText(rawText: string, targetLang: Language): Promise<string> {
  if (!rawText) return Promise.resolve(rawText);

  const match = rawText.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match) return Promise.resolve(rawText);
  const [, leadingWs, core, trailingWs] = match;

  if (!core || !needsTranslation(core, targetLang)) {
    const cachedSame = getCachedTranslation(core, targetLang);
    return Promise.resolve(`${leadingWs}${cachedSame ?? core}${trailingWs}`);
  }

  const syncHit = getCachedTranslation(core, targetLang);
  if (syncHit !== null) {
    return Promise.resolve(`${leadingWs}${syncHit}${trailingWs}`);
  }

  const inflightKey = `${targetLang}::${core}`;
  let corePromise = inflightPromises.get(inflightKey);

  if (!corePromise) {
    corePromise = new Promise<string>((resolve) => {
      let q = queuesByLang.get(targetLang);
      if (!q) {
        q = { items: new Map(), timer: null };
        queuesByLang.set(targetLang, q);
      }
      const list = q.items.get(core);
      if (list) {
        list.push(resolve);
      } else {
        q.items.set(core, [resolve]);
      }

      if (!q.timer) {
        q.timer = setTimeout(() => flushLanguageQueue(targetLang), 0);
      }
    });
    inflightPromises.set(inflightKey, corePromise);
  }

  return corePromise.then((translatedCore) => `${leadingWs}${translatedCore}${trailingWs}`);
}

export async function translateBatch(texts: string[], targetLang: Language): Promise<string[]> {
  if (texts.length === 0) return [];
  return Promise.all(texts.map((t) => translateText(t, targetLang)));
}

export async function warmTranslationsForLanguage(
  texts: string[],
  targetLang: Language
): Promise<void> {
  if (targetLang === 'en' || texts.length === 0) return;
  ensureStorageLoaded(targetLang);

  const missing: string[] = [];
  const rMap = runtimeTranslationMaps.get(targetLang)!;

  for (const raw of texts) {
    const trimmed = (raw || '').trim();
    if (!trimmed || isNonTranslatableToken(trimmed)) continue;
    if (rMap.has(trimmed)) continue;
    if (needsTranslation(trimmed, targetLang)) {
      missing.push(trimmed);
    }
  }

  if (missing.length === 0) return;

  const uniqueMissing = Array.from(new Set(missing));
  const translated = await requestNeuralBatch(uniqueMissing, targetLang);
  const kSet = knownTargetStrings.get(targetLang)!;
  let updated = false;

  uniqueMissing.forEach((src, idx) => {
    const clean = translated[idx] ?? src;
    if (clean !== src || !hasForeignScriptForLanguage(clean, targetLang)) {
      rMap.set(src, clean);
      kSet.add(clean);
      updated = true;
    }
  });

  if (updated) {
    persistStorageImmediate(targetLang);
    notifyTranslationUpdate(targetLang);
  }
}

// -----------------------------------------------------------------------------
// Language Warmed Status Checks
// -----------------------------------------------------------------------------
export function isLanguageWarmed(lang: Language): boolean {
  if (lang === 'en') return true;
  ensureStorageLoaded(lang);
  const rMap = runtimeTranslationMaps.get(lang);
  return Boolean(rMap && rMap.size > 0);
}

export function exportRuntimeCacheSnapshot(lang: Language): Record<string, string> {
  ensureStorageLoaded(lang);
  const out: Record<string, string> = {};
  runtimeTranslationMaps.get(lang)?.forEach((dst, src) => {
    out[src] = dst;
  });
  return out;
}

export function importRuntimeCacheEntries(lang: Language, entries: Record<string, string>): void {
  if (!entries) return;
  ensureStorageLoaded(lang);
  const rMap = runtimeTranslationMaps.get(lang);
  const kSet = knownTargetStrings.get(lang);
  if (!rMap || !kSet) return;

  let changed = false;
  for (const [src, dst] of Object.entries(entries)) {
    if (typeof dst === 'string' && dst.trim() && rMap.get(src) !== dst) {
      rMap.set(src, dst);
      kSet.add(dst);
      changed = true;
    }
  }
  if (changed) {
    persistStorageImmediate(lang);
  }
}

