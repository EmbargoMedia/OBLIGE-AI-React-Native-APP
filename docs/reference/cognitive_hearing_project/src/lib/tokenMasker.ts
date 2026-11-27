/**
 * Strict Regex Token Masking Engine
 *
 * Protects dynamic numbers, frequencies, acoustic units, dates, times,
 * and clinical acronyms from being dropped, translated, or mangled by
 * machine translation engines.
 */

// Universal clinical / acoustic / brand tokens that are valid as-is across all languages
export const UNIVERSAL_LATIN_TOKENS_RE =
  /\b(OBLIGE|AI|HEALTHCARE|EMBARGO|MEDIA|Inc|WHO|PTA-?4?|K-?HHIE(-S)?|SSQ-?12|Mini-Cog|MoCA|MMSE|CDT|GCI|ABR|REM|TRT|PSAP|ENT|ORL|ASHA|WAIS-IV|KRW|USD|EUR|JPY|CNY|THB|INR|PDF|GPS|DB|UUID|OTP|URL|API|PC|TV|SNS|LINE|WhatsApp|KakaoTalk|Kakao|Gmail|Google|Tier|II|III|IV|AM|PM)\b/gi;

export const URL_OR_EMAIL_RE = /^(https?:\/\/|www\.|mailto:|tel:|[^\s@]+@[^\s@]+\.[^\s@]+$)/i;
export const REPORT_CODE_RE = /^OBLIGE-\d{4}-\d+$/i;
export const PURE_NUMERIC_OR_SYMBOL_RE =
  /^[\d\s.,:%+\-–—/()[\]{}•·★☆✓✔✕×|<>~#@&*=!?'"`°©®™§■□▲▼◆◇○●]+$/;
export const PURE_ACOUSTIC_UNIT_RE =
  /^[\d,.\s~–+-]+\s*(Hz|kHz|dB|dB\s*HL|dBA|ms|s|%)+$/i;

// Regex matching tokens that MUST be protected during translation
const PROTECTED_PATTERNS = [
  // 1. Numbers with acoustic or clinical units: e.g. "1,000 Hz", "40 dB", "50 dB HL", "20 ms"
  /\b\d{1,3}(?:,\d{3})*(?:\.\d+)?\s*(?:Hz|kHz|dB\s*HL|dB|dBA|ms|s|%|km|m|KRW|USD|EUR)\b/gi,

  // 2. Score fractions or ratios: e.g. "3 / 10", "8/12", "41 Items"
  /\b\d+\s*\/\s*\d+\b/g,

  // 3. Dates and times: e.g. "1955-05-10", "9:00 AM - 7:00 PM"
  /\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b/g,
  /\b\d{1,2}:\d{2}\s*(?:AM|PM|am|pm)?\b/g,

  // 4. Standalone numbers, decimals, or numeric ranges: e.g. "40", "40 → 50 → 60 → 70", "1~3"
  /\b\d+(?:\.\d+)?(?:\s*[-~–—→]\s*\d+(?:\.\d+)?)*\b/g,

  // 5. Explicit placeholders: {var} or {{var}}
  /\{\{?[\w.]+\}?\}|\b[A-Za-z0-9_-]+@[A-Za-z0-9_.-]+\.[A-Za-z]{2,}\b/g,
];

// Unified pattern for token masking
const COMBINED_PROTECT_RE = new RegExp(
  PROTECTED_PATTERNS.map((p) => `(?:${p.source})`).join('|'),
  'gi'
);

export interface MaskedResult {
  maskedText: string;
  tokens: string[];
}

/**
 * Replaces all numbers, units, score ratios, and placeholders with safe tokens like `___TK_0___`.
 * This guarantees the machine translation engine only translates the surrounding human words.
 */
export function maskTokens(text: string): MaskedResult {
  if (!text) return { maskedText: text, tokens: [] };

  const tokens: string[] = [];
  const maskedText = text.replace(COMBINED_PROTECT_RE, (match) => {
    // If it's a single letter or basic whitespace, don't mask
    if (match.trim().length === 0) return match;
    const idx = tokens.length;
    tokens.push(match);
    return `___TK_${idx}___`;
  });

  return { maskedText, tokens };
}

/**
 * Restores the original numbers, units, and placeholders into the translated string.
 * Handles whitespace variations that MT engines might insert around delimiters.
 */
export function unmaskTokens(translatedText: string, tokens: string[]): string {
  if (!translatedText || tokens.length === 0) return translatedText;

  let result = translatedText;
  tokens.forEach((originalToken, idx) => {
    // Matches ___TK_0___, ___ TK _ 0 ___ , __TK_0__, etc.
    const pattern = new RegExp(
      `___?\\s*TK_?\\s*${idx}\\s*___?|\\{\\{\\s*TK_?\\s*${idx}\\s*\\}\\}`,
      'gi'
    );
    result = result.replace(pattern, originalToken);
  });

  return result;
}

