import type { IncomingMessage, ServerResponse } from 'http';

async function parseBody(req: IncomingMessage & { body?: any }): Promise<any> {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let body = '';
    req.on('data', (chunk: any) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        resolve({});
      }
    });
  });
}

function sendJson(res: ServerResponse & { status?: (code: number) => any; json?: (data: any) => any }, status: number, data: any) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(status).json(data);
  }
  res.statusCode = status;
  res.end(JSON.stringify(data));
}

const MEMORY_CACHE = new Map<string, string>();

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

async function translateBatch(texts: string[], targetLang: string): Promise<string[]> {
  const tl = targetLang.toLowerCase();
  if (tl === 'en') return texts;

  const results: string[] = new Array(texts.length);
  const missingIndices: number[] = [];

  texts.forEach((text, i) => {
    const key = `${tl}::${text}`;
    if (MEMORY_CACHE.has(key)) {
      results[i] = MEMORY_CACHE.get(key)!;
    } else {
      missingIndices.push(i);
    }
  });

  if (missingIndices.length === 0) return results;

  const missingTexts = missingIndices.map((i) => texts[i]);
  const translated = await Promise.all(
    missingTexts.map(async (item) => {
      try {
        const trans = await translateSingleGtx(item, tl);
        return trans || item;
      } catch {
        return item;
      }
    })
  );

  missingIndices.forEach((origIdx, mIdx) => {
    const orig = texts[origIdx];
    const trans = translated[mIdx];
    MEMORY_CACHE.set(`${tl}::${orig}`, trans);
    results[origIdx] = trans;
  });

  return results;
}

export default async function handler(
  req: IncomingMessage & { body?: any },
  res: ServerResponse & { status?: (code: number) => any; json?: (data: any) => any }
) {
  // Handle CORS preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  try {
    const parsed = await parseBody(req);
    const texts = Array.isArray(parsed.texts)
      ? parsed.texts.map((t: unknown) => (typeof t === 'string' ? t : String(t ?? '')))
      : [];
    const targetLang = typeof parsed.targetLang === 'string' ? parsed.targetLang : 'en';

    if (texts.length === 0) {
      return sendJson(res, 200, { translations: [] });
    }

    const translations = await translateBatch(texts, targetLang);
    return sendJson(res, 200, { translations });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Translation failed';
    return sendJson(res, 502, { error: msg });
  }
}

