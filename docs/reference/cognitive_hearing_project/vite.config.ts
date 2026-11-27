import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import dotenv from 'dotenv';

// Load .env into process.env
dotenv.config();

const LANG_CODE_MAP: Record<string, string> = {
  ko: 'ko',
  en: 'en',
  ja: 'ja',
  zh: 'zh-CN',
  th: 'th',
  hi: 'hi',
  it: 'it',
  fr: 'fr',
};

const CACHE_FILE_PATH = path.resolve(
  import.meta.dirname,
  'node_modules',
  '.cache',
  'oblige-i18n-cache.json'
);

const serverTranslationCache = new Map<string, string>();
let cacheLoaded = false;
let cacheSaveTimer: ReturnType<typeof setTimeout> | null = null;

function ensureServerCacheLoaded(): void {
  if (cacheLoaded) return;
  cacheLoaded = true;
  try {
    if (fs.existsSync(CACHE_FILE_PATH)) {
      const raw = fs.readFileSync(CACHE_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, string>;
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string') {
          const [lang, ...rest] = k.split('::');
          const src = rest.join('::');
          if (lang !== 'en' && v === src && /[a-zA-Z]{3,}/.test(src)) {
            continue;
          }
          serverTranslationCache.set(k, v);
        }
      }
    }
  } catch {
    // Ignore corrupt or missing cache
  }
}

function scheduleServerCacheSave(): void {
  if (cacheSaveTimer) return;
  cacheSaveTimer = setTimeout(() => {
    cacheSaveTimer = null;
    try {
      const dir = path.dirname(CACHE_FILE_PATH);
      fs.mkdirSync(dir, { recursive: true });
      const obj: Record<string, string> = {};
      serverTranslationCache.forEach((v, k) => {
        obj[k] = v;
      });
      fs.writeFileSync(CACHE_FILE_PATH, JSON.stringify(obj), 'utf8');
    } catch {
      // Ignore disk write issues
    }
  }, 1000);
}

async function translateSingleGtx(text: string, targetLangCode: string): Promise<string> {
  if (!text.trim()) return text;
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
    targetLangCode
  )}&dt=t&q=${encodeURIComponent(text)}`;

  const resp = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      Accept: 'application/json',
    },
  });
  if (!resp.ok) {
    throw new Error(`GTX status ${resp.status}`);
  }
  const data = (await resp.json()) as unknown;
  if (!Array.isArray(data) || !Array.isArray(data[0])) {
    return text;
  }
  const segments = data[0] as Array<[string, ...unknown[]]>;
  return segments.map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : '')).join('');
}

async function translateChunkGtx(chunk: string[], targetLangCode: string): Promise<string[]> {
  if (chunk.length === 0) return [];
  if (chunk.length === 1) {
    return [await translateSingleGtx(chunk[0], targetLangCode)];
  }

  // If any string contains internal newlines, translate per-item to preserve exact line structure
  if (chunk.some((s) => s.includes('\n'))) {
    return Promise.all(chunk.map((item) => translateSingleGtx(item, targetLangCode)));
  }

  const joined = chunk.join('\n\n');
  try {
    const translatedJoined = await translateSingleGtx(joined, targetLangCode);
    const parts = translatedJoined.split(/\n\s*\n/);
    if (parts.length === chunk.length && parts.every((p) => p.trim().length > 0)) {
      return parts.map((p) => p.trim());
    }
  } catch {
    // Fall through to per-item parallel translation
  }

  return Promise.all(chunk.map((item) => translateSingleGtx(item, targetLangCode)));
}

async function translateViaCloudApi(texts: string[], targetLangCode: string, apiKey: string): Promise<string[] | null> {
  try {
    const resp = await fetch(
      `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          q: texts,
          target: targetLangCode,
          format: 'text',
        }),
      }
    );
    if (!resp.ok) return null;
    const json = (await resp.json()) as {
      data?: { translations?: Array<{ translatedText?: string }> };
    };
    const list = json.data?.translations;
    if (!Array.isArray(list) || list.length !== texts.length) return null;
    return list.map((item, idx) => item.translatedText ?? texts[idx]);
  } catch {
    return null;
  }
}

async function translateBatchOnServer(texts: string[], targetLang: string): Promise<string[]> {
  ensureServerCacheLoaded();
  const tl = LANG_CODE_MAP[targetLang] || targetLang || 'en';
  const results = new Array<string>(texts.length);
  const missingIndices: number[] = [];
  const missingUnique = new Map<string, number[]>();

  texts.forEach((raw, idx) => {
    const trimmed = (raw || '').trim();
    if (!trimmed) {
      results[idx] = raw;
      return;
    }
    const cacheKey = `${tl}::${trimmed}`;
    const hit = serverTranslationCache.get(cacheKey);
    if (hit !== undefined) {
      results[idx] = hit;
      return;
    }
    missingIndices.push(idx);
    const arr = missingUnique.get(trimmed);
    if (arr) {
      arr.push(idx);
    } else {
      missingUnique.set(trimmed, [idx]);
    }
  });

  if (missingUnique.size === 0) {
    return results;
  }

  const uniqueTexts = Array.from(missingUnique.keys());
  const cloudApiKey = (
    process.env.GOOGLE_TRANSLATE_API_KEY ||
    process.env.VITE_GOOGLE_TRANSLATE_API_KEY ||
    ''
  ).trim();

  let translatedUnique: string[] | null = null;
  if (cloudApiKey) {
    translatedUnique = await translateViaCloudApi(uniqueTexts, tl, cloudApiKey);
  }

  if (!translatedUnique) {
    translatedUnique = [];
    const chunks: string[][] = [];
    let currentChunk: string[] = [];
    let currentLen = 0;

    for (const item of uniqueTexts) {
      if (currentChunk.length >= 15 || (currentLen + item.length > 1200 && currentChunk.length > 0)) {
        chunks.push(currentChunk);
        currentChunk = [];
        currentLen = 0;
      }
      currentChunk.push(item);
      currentLen += item.length + 2;
    }
    if (currentChunk.length > 0) {
      chunks.push(currentChunk);
    }

    // Process all chunks in parallel concurrently
    const sliceResults = await Promise.all(chunks.map((ch) => translateChunkGtx(ch, tl)));
    for (const arr of sliceResults) {
      translatedUnique.push(...arr);
    }
  }

  let wroteCache = false;
  uniqueTexts.forEach((srcText, uIdx) => {
    let translated = (translatedUnique?.[uIdx] || srcText).trim() || srcText;
    if (tl === 'ja') {
      translated = translated.replace(/\bCopyright\b/gi, '著作権');
    }
    const isUntranslated = tl !== 'en' && translated === srcText && /[a-zA-Z]{3,}/.test(srcText);
    if (!isUntranslated) {
      const cacheKey = `${tl}::${srcText}`;
      serverTranslationCache.set(cacheKey, translated);
      wroteCache = true;
    }
    const indices = missingUnique.get(srcText) || [];
    for (const rIdx of indices) {
      results[rIdx] = translated;
    }
  });

  if (wroteCache) {
    scheduleServerCacheSave();
  }

  for (const idx of missingIndices) {
    if (results[idx] === undefined) {
      results[idx] = texts[idx];
    }
  }

  return results;
}

function handleTranslateMiddleware(req: IncomingMessage, res: ServerResponse): void {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  let body = '';
  req.on('data', (chunk) => {
    body += chunk;
  });

  req.on('end', async () => {
    try {
      const parsed = JSON.parse(body || '{}') as {
        texts?: unknown;
        targetLang?: unknown;
      };
      const texts = Array.isArray(parsed.texts)
        ? parsed.texts.map((t) => (typeof t === 'string' ? t : String(t ?? '')))
        : [];
      const targetLang = typeof parsed.targetLang === 'string' ? parsed.targetLang : 'en';

      if (texts.length === 0) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ translations: [] }));
        return;
      }

      const translations = await translateBatchOnServer(texts, targetLang);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ translations }));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Translation failed';
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: msg }));
    }
  });
}

function autoTranslationApiPlugin(): Plugin {
  return {
    name: 'auto-translation-api-plugin',
    configureServer(server) {
      server.middlewares.use('/api/translate', handleTranslateMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/translate', handleTranslateMiddleware);
    },
  };
}

function nodemailerPlugin(): Plugin {
  const attachMiddlewares = (server: { middlewares: any }) => {
    server.middlewares.use('/api/send-email-otp', async (req: IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk) => {
          body += chunk;
        });

        req.on('end', async () => {
          try {
            const parsed = JSON.parse(body || '{}');
            const { email, code } = parsed;

            if (!email || !code) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: 'Email and code are required' }));
              return;
            }

            const gmailUser = (process.env.GMAIL_USER || process.env.VITE_GMAIL_USER || '').trim();
            const gmailPass = (process.env.GMAIL_APP_PASSWORD || process.env.VITE_GMAIL_APP_PASSWORD || '').trim();

            if (!gmailUser || !gmailPass || gmailUser.includes('your-email')) {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  requiresConfig: true,
                  error: 'GMAIL_USER or GMAIL_APP_PASSWORD not configured in .env',
                })
              );
              return;
            }

            const nodemailer = await import('nodemailer');
            const transporter = nodemailer.createTransport({
              service: 'gmail',
              auth: {
                user: gmailUser,
                pass: gmailPass,
              },
            });

            await transporter.sendMail({
              from: `"OBLIGE AI" <${gmailUser}>`,
              to: email,
              subject: `[OBLIGE AI] Your Verification Code is ${code}`,
              html: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background-color: #ffffff;">
                  <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 20px;">
                    <span style="font-weight: 900; font-size: 18px; color: #7e22ce;">OBLIGE AI</span>
                    <span style="font-size: 11px; background: #f3e8ff; color: #6b21a8; padding: 2px 8px; border-radius: 6px; font-weight: bold;">Clinical Care</span>
                  </div>
                  <h2 style="color: #0f172a; font-size: 20px; font-weight: 800; margin-bottom: 8px;">Email Verification</h2>
                  <p style="color: #475569; font-size: 14px; line-height: 1.5; margin-bottom: 24px;">Please enter the 6-digit verification code below to verify your email address on the OBLIGE AI Hearing & Cognitive Wellness Platform.</p>
                  
                  <div style="background-color: #f8fafc; border: 2px dashed #cbd5e1; border-radius: 12px; padding: 18px; text-align: center; margin-bottom: 24px;">
                    <span style="font-family: monospace; font-size: 32px; font-weight: 900; letter-spacing: 6px; color: #7e22ce;">${code}</span>
                  </div>
                  
                  <p style="color: #64748b; font-size: 12px; line-height: 1.4;">This verification code is valid for 3 minutes. If you did not request this verification, please disregard this email.</p>
                  <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
                  <p style="color: #94a3b8; font-size: 11px; text-align: center;">Copyright © EMBARGO MEDIA Inc. All rights reserved.</p>
                </div>
              `,
            });

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: true, message: `Verification code sent to ${email} via Gmail` }));
          } catch (err: unknown) {
            console.error('[Nodemailer] Failed to send email:', err);
            const message = err instanceof Error ? err.message : 'Failed to send email via Gmail';
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, error: message }));
          }
        });
      });

      server.middlewares.use('/api/send-retest-reminder', async (req: IncomingMessage, res: ServerResponse) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        let body = '';
        req.on('data', (chunk: any) => {
          body += chunk;
        });

        req.on('end', async () => {
          try {
            const parsed = JSON.parse(body || '{}');
            const {
              email,
              categories, // e.g. ['1m', '3m', '6m'] or 'all' or '1m'
              participantName = 'Participant',
              birthYear = '',
              age = '',
              hearingSummary = {},
              cognitiveSummary = {},
              dualRiskSummary = {},
              language = 'en',
            } = parsed;

            if (!email) {
              res.statusCode = 400;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ success: false, error: 'Email is required' }));
              return;
            }

            const targetCategories: Array<'1m' | '3m' | '6m'> = Array.isArray(categories)
              ? categories.filter((c: string): c is '1m' | '3m' | '6m' => ['1m', '3m', '6m'].includes(c))
              : categories === 'all'
              ? ['1m', '3m', '6m']
              : ['1m', '3m', '6m'].includes(categories)
              ? [categories as '1m' | '3m' | '6m']
              : ['3m'];

            const gmailUser = (process.env.GMAIL_USER || process.env.VITE_GMAIL_USER || '').trim();
            const gmailPass = (process.env.GMAIL_APP_PASSWORD || process.env.VITE_GMAIL_APP_PASSWORD || '').trim();

            if (!gmailUser || !gmailPass || gmailUser.includes('your-email')) {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  success: false,
                  requiresConfig: true,
                  error: 'GMAIL_USER or GMAIL_APP_PASSWORD not configured in .env',
                })
              );
              return;
            }

            const nodemailer = await import('nodemailer');
            const transporter = nodemailer.createTransport({
              service: 'gmail',
              auth: {
                user: gmailUser,
                pass: gmailPass,
              },
            });

            const sentList: Array<{ category: '1m' | '3m' | '6m'; messageId?: string; sentAt: string }> = [];

            const categoryConfigs: Record<'1m' | '3m' | '6m', {
              days: number;
              badgeEn: string;
              badgeKo: string;
              color: string;
              bgColor: string;
              borderColor: string;
              titleEn: string;
              titleKo: string;
              directiveEn: string;
              directiveKo: string;
              guidanceEn: string[];
              guidanceKo: string[];
            }> = {
              '1m': {
                days: 30,
                badgeEn: '1-Month Intensive Retest Protocol',
                badgeKo: '1개월 집중 재검사 프로토콜',
                color: '#d97706',
                bgColor: '#fffbeb',
                borderColor: '#fde68a',
                titleEn: '1-Month Clinical Retest Reminder: Hearing & Cognitive Re-evaluation',
                titleKo: '1개월 정기 재검사 알림: 청각 및 인지 기능 집중 추적 평가',
                directiveEn: 'High-attention short-term screening interval recommended to verify hearing threshold stability and cognitive working memory resilience.',
                directiveKo: '단기 청각 역치 변동성 및 인지 작업 기억 안정성을 면밀히 확인하기 위한 1개월 집중 재검사 주기입니다.',
                guidanceEn: [
                  'Practice acoustic hygiene: Limit exposure to sounds above 80 dBA and apply the 60-60 rule (max 60% volume for max 60 min).',
                  'Stimulate working memory with daily recall drills and geometric pattern exercises.',
                  'If you notice sudden unilateral hearing loss or acute tinnitus, seek immediate ENT audiometric evaluation.',
                ],
                guidanceKo: [
                  '청각 음향 위생 실천: 80 dBA 이상 고소음 노출을 제한하고 60-60 법칙(최대 볼륨 60%, 하루 60분 이내)을 준수하세요.',
                  '일일 단어 회상 및 도형 추론 과제를 통해 작업 기억 및 뇌 인지 기능을 지속적으로 자극하세요.',
                  '돌발성 난청 의심 증상이나 급성 이명이 느껴지면 지체 없이 이비인후과 전문의 정밀 검사를 받으세요.',
                ],
              },
              '3m': {
                days: 90,
                badgeEn: '3-Month Standard Clinical Protocol',
                badgeKo: '3개월 표준 임상 재검사 프로토콜',
                color: '#7e22ce',
                bgColor: '#fbf7ff',
                borderColor: '#e9d5ff',
                titleEn: '3-Month Periodic Re-examination Reminder: Progress & Monitoring',
                titleKo: '3개월 정기 재검사 알림: 청각 및 인지 진행 경과 점검',
                directiveEn: 'Standard clinical quarterly interval to evaluate hearing aid adaptation, speech comprehension in noise, and Mini-Cog stability.',
                directiveKo: '보청기 적응도, 소음 환경 어음 변별력, Mini-Cog 인지 선별 안정성을 종합 평가하는 3개월 정기 점검 주기입니다.',
                guidanceEn: [
                  'Review hearing clarity during family dinners and social gatherings; note any difficulty understanding speech in noise.',
                  'Maintain aerobic cardiovascular exercises (brisk walking 30 min/day) to sustain microvascular cochlear and brain perfusion.',
                  'Re-assess Pure-Tone Average (PTA4) to ensure thresholds remain within safe clinical boundaries.',
                ],
                guidanceKo: [
                  '가족 식사 및 사회적 모임 시 대화 선명도를 관찰하고, 소음 속 말소리 구분 난이도를 점검하세요.',
                  '하루 30분 유산소 걷기 운동을 지속하여 달팽이관 및 해마 부위 미세혈류 순환을 촉진하세요.',
                  '순음청력평가(PTA4)를 재실시하여 청력 역치가 안전 기준선 내에 안정적으로 유지되는지 확인하세요.',
                ],
              },
              '6m': {
                days: 180,
                badgeEn: '6-Month Longitudinal Maintenance Protocol',
                badgeKo: '6개월 장기 추적 모니터링 프로토콜',
                color: '#0284c7',
                bgColor: '#f0f9ff',
                borderColor: '#bae6fd',
                titleEn: '6-Month Comprehensive Longitudinal Check: Hearing & Cognitive Health',
                titleKo: '6개월 종합 건강 재검진 알림: 청각 및 인지 기능 장기 추적 모니터링',
                directiveEn: 'Semi-annual longitudinal health tracking to benchmark against age-related hearing decline curves (< 5 dB annual drift threshold).',
                directiveKo: '연령 관련 청력 저하(연간 5 dB 이내 유지) 및 장기적 인지 활성도를 종합 점검하는 6개월 종합 모니터링 주기입니다.',
                guidanceEn: [
                  'Benchmark current hearing status against your baseline to detect subtle early presbycusis progression.',
                  'Incorporate antioxidant-rich Mediterranean/MIND nutrition (leafy greens, omega-3 fatty acids, berries).',
                  'Schedule an annual clinical audiometry and cognitive consultation with an accredited ENT institution.',
                ],
                guidanceKo: [
                  '초기 기준선 결과와 비교하여 연령대별 초기 노인성 난청 진행 여부를 정밀 분석하세요.',
                  '항산화 영양소가 풍부한 지중해식/MIND 식단(녹황색 채소, 오메가-3, 베리류)을 일상화하세요.',
                  '정기적인 전문 이비인후과 및 인지건강센터 내원 상담 일정을 함께 점검하세요.',
                ],
              },
            };

            const appUrl = (process.env.APP_URL || 'http://localhost:3000').trim();

            for (const category of targetCategories) {
              const cfg = categoryConfigs[category];
              const dueDate = new Date();
              dueDate.setDate(dueDate.getDate() + cfg.days);
              const dueDateStr = dueDate.toISOString().slice(0, 10);

              const isKo = language === 'ko';
              const subject = isKo
                ? `[OBLIGE AI] ${cfg.badgeKo}: ${participantName}님의 청각·인지 웰니스 정기 재검사 안내`
                : `[OBLIGE AI] ${cfg.badgeEn}: Retest Due for ${participantName}`;

              const html = `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; padding: 28px; border: 1px solid #e2e8f0; border-radius: 20px; background-color: #ffffff; color: #1e293b;">
                  
                  <!-- Top Bar -->
                  <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f8fafc; padding-bottom: 16px; margin-bottom: 20px;">
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="font-weight: 900; font-size: 20px; color: #7e22ce; letter-spacing: -0.5px;">OBLIGE AI</span>
                      <span style="font-size: 11px; background: ${cfg.bgColor}; color: ${cfg.color}; padding: 3px 10px; border-radius: 9999px; font-weight: 800; border: 1px solid ${cfg.borderColor};">
                        ${isKo ? cfg.badgeKo : cfg.badgeEn}
                      </span>
                    </div>
                    <span style="font-size: 11px; color: #64748b; font-weight: 700;">${isKo ? '정기 재검사 통지' : 'Periodic Retest Notice'}</span>
                  </div>

                  <!-- Header Title -->
                  <h2 style="color: #0f172a; font-size: 20px; font-weight: 900; line-height: 1.35; margin-bottom: 8px;">
                    ${isKo ? cfg.titleKo : cfg.titleEn}
                  </h2>
                  <p style="color: #475569; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
                    ${isKo ? `안녕하세요, <strong>${participantName}</strong>님. OBLIGE AI 임상 프로토콜에 따라 설정된 정기 재검사 안내입니다.` : `Dear <strong>${participantName}</strong>, this is your scheduled clinical retest notification according to the OBLIGE AI enterprise monitoring protocol.`}
                  </p>

                  <!-- Due Date Banner -->
                  <div style="background-color: ${cfg.bgColor}; border: 1px solid ${cfg.borderColor}; border-radius: 14px; padding: 16px 20px; margin-bottom: 24px; display: flex; align-items: center; justify-content: space-between;">
                    <div>
                      <span style="font-size: 11px; font-weight: 800; color: ${cfg.color}; text-transform: uppercase; letter-spacing: 0.5px; display: block;">
                        ${isKo ? '권장 재검사 도래일' : 'Recommended Retest Due Date'}
                      </span>
                      <span style="font-size: 20px; font-weight: 900; color: #0f172a;">
                        ${dueDateStr} (${isKo ? `${cfg.days}일 주기` : `${cfg.days}-day cycle`})
                      </span>
                    </div>
                    <span style="font-size: 12px; background: #ffffff; color: ${cfg.color}; padding: 6px 14px; border-radius: 8px; font-weight: 900; border: 1px solid ${cfg.borderColor};">
                      ${isKo ? '검사 예정' : 'Scheduled'}
                    </span>
                  </div>

                  <!-- Patient Baseline Clinical Summary Card -->
                  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 18px; margin-bottom: 24px;">
                    <div style="font-weight: 800; font-size: 12px; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 12px; display: flex; justify-content: space-between;">
                      <span>${isKo ? '이전 검사 임상 요약' : 'Baseline Clinical Assessment'}</span>
                      <span>${participantName} ${birthYear ? `(${birthYear}년생, ${age}세)` : ''}</span>
                    </div>
                    <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">${isKo ? '청각 평가 (WHO 2021 PTA4)' : 'Hearing (WHO 2021 PTA4)'}:</td>
                        <td style="padding: 6px 0; font-weight: 800; color: #0f172a; text-align: right;">
                          ${hearingSummary.betterEarPta || '21.3 dB HL'} (${hearingSummary.whoClassification || (isKo ? '정상 청력 범위' : 'Normal Hearing')})
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">${isKo ? '인지 선별 (Mini-Cog)' : 'Cognitive Screening (Mini-Cog)'}:</td>
                        <td style="padding: 6px 0; font-weight: 800; color: #0f172a; text-align: right;">
                          ${cognitiveSummary.miniCogScore || '5/5'} (${cognitiveSummary.status || (isKo ? '정상 인지' : 'Normal')})
                        </td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b; font-weight: 600;">${isKo ? '복합 위험 계층 (Lancet 2024)' : 'Dual Risk Tier (Lancet 2024)'}:</td>
                        <td style="padding: 6px 0; font-weight: 800; color: #7e22ce; text-align: right;">
                          ${dualRiskSummary.riskTier || (isKo ? 'Tier 1 - 저위험 유지군' : 'Tier 1 - Low Risk')}
                        </td>
                      </tr>
                    </table>
                  </div>

                  <!-- Clinical Directives & Guidance -->
                  <div style="margin-bottom: 26px;">
                    <h3 style="font-size: 14px; font-weight: 900; color: #0f172a; margin-bottom: 8px;">
                      ${isKo ? '주기별 맞춤 임상 지침' : 'Interval-Specific Clinical Guidance'}
                    </h3>
                    <p style="font-size: 13px; color: #475569; line-height: 1.55; margin-bottom: 12px;">
                      ${isKo ? cfg.directiveKo : cfg.directiveEn}
                    </p>
                    <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #334155; line-height: 1.6;">
                      ${(isKo ? cfg.guidanceKo : cfg.guidanceEn)
                        .map((g) => `<li style="margin-bottom: 6px;">${g}</li>`)
                        .join('')}
                    </ul>
                  </div>

                  <!-- CTA Button -->
                  <div style="text-align: center; margin-bottom: 28px;">
                    <a href="${appUrl}" style="display: inline-block; background-color: #7e22ce; color: #ffffff; font-size: 14px; font-weight: 800; text-decoration: none; padding: 14px 32px; border-radius: 12px; box-shadow: 0 4px 12px rgba(126, 34, 206, 0.25);">
                      ${isKo ? '지금 바로 청각·인지 재검사 시작하기 →' : 'Start Your Re-examination Now →'}
                    </a>
                  </div>

                  <!-- Footer Notice -->
                  <hr style="border: 0; border-top: 1px solid #f1f5f9; margin: 20px 0;" />
                  <p style="color: #94a3b8; font-size: 11px; line-height: 1.5; margin: 0 0 8px 0;">
                    ${isKo ? '* 본 알림은 OBLIGE AI 청각-인지 통합 선별 플랫폼에서 사전에 설정하신 정기 재검사 알림입니다. 본 선별 결과는 독립적 참고 지표이며 의학적 확진을 대신하지 않습니다.' : '* This notification was scheduled via the OBLIGE AI integrated hearing and cognitive wellness platform. Screening results are reference metrics and do not substitute for formal medical diagnoses.'}
                  </p>
                  <p style="color: #94a3b8; font-size: 11px; text-align: center; margin: 0;">
                    Copyright © EMBARGO MEDIA Inc. All rights reserved.
                  </p>
                </div>
              `;

              const info = await transporter.sendMail({
                from: `"OBLIGE AI Clinical Care" <${gmailUser}>`,
                to: email,
                subject,
                html,
              });

              sentList.push({
                category,
                messageId: info.messageId,
                sentAt: new Date().toISOString(),
              });
            }

            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                success: true,
                count: sentList.length,
                categories: sentList.map((s) => s.category),
                sentList,
                message: `Successfully sent ${sentList.length} retest notification(s) (${sentList.map((s) => s.category).join(', ')}) to ${email}`,
              })
            );
          } catch (err: unknown) {
            console.error('[Nodemailer] Failed to send retest notification email:', err);
            const message = err instanceof Error ? err.message : 'Failed to send retest notification';
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ success: false, error: message }));
          }
        });
      });
  };

  return {
    name: 'nodemailer-plugin',
    configureServer(server) {
      attachMiddlewares(server);
    },
    configurePreviewServer(server) {
      attachMiddlewares(server);
    },
  };
}

export default defineConfig(() => {
  return {
    define: {
      __GOOGLE_MAPS_API_KEY__: JSON.stringify(
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || ''
      ),
    },
    plugins: [
      react({ exclude: /src\/components\/pdf\// }),
      tailwindcss(),
      autoTranslationApiPlugin(),
      nodemailerPlugin(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      allowedHosts: true as const,
      // HMR can be disabled via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
