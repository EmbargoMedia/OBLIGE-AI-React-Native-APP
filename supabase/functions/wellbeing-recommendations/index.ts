import { corsHeaders } from '../_shared/cors.ts';
import { getWellbeingCandidates, wellbeingMoodIds, wellbeingFeelings, wellbeingCollections, type WellbeingMoodId } from '../_shared/wellbeingCatalog.ts';

declare const Deno: {
  env: { get: (key: string) => string | undefined };
  serve: (handler: (request: Request) => Promise<Response>) => void;
};
const moodNames: Record<WellbeingMoodId, string> = { focus: '집중하고 싶어요', relax: '마음을 쉬고 싶어요', sleep: '잠들기 전 음악을 듣고 싶어요', meditate: '명상하고 싶어요' };
const jsonResponse = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'POST 요청만 지원합니다.' }, 405);
  let timeout: ReturnType<typeof setTimeout> | null = null;
  try {
    const raw = await req.text();
    if (raw.length > 2048) return jsonResponse({ error: '요청이 너무 큽니다.' }, 413);
    let payload: { mood?: unknown; feeling?: unknown; collection?: unknown };
    try { payload = JSON.parse(raw); } catch { return jsonResponse({ error: '기분을 선택해 주세요.' }, 400); }
    if (!payload || typeof payload.mood !== 'string' || !wellbeingMoodIds.includes(payload.mood as WellbeingMoodId)) return jsonResponse({ error: '기분을 선택해 주세요.' }, 400);
    const mood = payload.mood as WellbeingMoodId;
    const feeling = wellbeingFeelings.find(item => item.id === payload.feeling);
    const collection = wellbeingCollections.find(item => item.id === payload.collection);
    if (payload.feeling != null && !feeling) return jsonResponse({ error: '올바른 기분을 선택해 주세요.' }, 400);
    if (payload.collection != null && !collection) return jsonResponse({ error: '올바른 컬렉션을 선택해 주세요.' }, 400);
    if (feeling && feeling.mood !== mood) return jsonResponse({ error: '선택한 기분을 다시 확인해 주세요.' }, 400);
    const candidates = getWellbeingCandidates(mood, collection?.id);
    const apiKey = Deno.env.get('ONSPACE_AI_API_KEY');
    const baseUrl = Deno.env.get('ONSPACE_AI_BASE_URL');
    if (!apiKey || !baseUrl) return jsonResponse({ error: 'OnSpace AI 연결 설정을 확인해 주세요.' }, 503);
    const controller = new AbortController();
    timeout = setTimeout(() => controller.abort(), 35000);
    const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST', signal: controller.signal,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-3-flash-preview', temperature: 0.4, max_tokens: 700, stream: false,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: '당신은 오블리주 LUNE의 웰빙 음악 큐레이터입니다. 주어진 실제 음원 목록에서 사용자의 기분에 어울리는 서로 다른 3곡만 순서대로 선택하세요. 가장 어울리는 곡이 첫 번째입니다. 새 곡, URL, 가수, 음악 생성, 치료효과, 뇌파나 주파수 수치를 만들지 마세요. 제공된 설명 이상의 음향 특성을 단정하지 마세요. 인사나 후속 질문은 하지 마세요. 차분하고 세련된 한국어로 짧게 쓰세요. JSON 형식만 출력하세요: {"intro":"기분에 맞춘 60자 이내 한 문장", "recommendations":[{"trackId":"목록의 id", "reason":"선곡 이유 60자 이내"}]}. 수면이나 이명 치료를 보장하지 마세요. 사용자가 선택한 실제 기분과 컬렉션의 이용 맥락을 함께 고려하세요. 컬렉션이 있으면 그 안의 제공된 곡만 고르세요. 요가와 필라테스는 음악 감상 맥락이지 운동 지도 프로그램이 아니며 이명 휴식은 일반 기악곡입니다.' },
          { role: 'user', content: JSON.stringify({ mood: moodNames[mood], feeling: feeling ? { title: feeling.title, intention: feeling.caption } : null, collection: collection ? { title: collection.title, context: collection.description } : null, tracks: candidates.map(({ id, title, description }) => ({ id, title, description })) }) },
        ],
      }),
    });
    if (!response.ok) {
      console.error('Wellbeing recommendations: OnSpace AI upstream', response.status);
      return jsonResponse({ error: `OnSpace AI: 선곡을 받지 못했습니다 (${response.status}). 잠시 후 다시 시도해 주세요.` }, response.status === 429 ? 429 : 502);
    }
    const result = await response.json();
    const text = result.choices?.[0]?.message?.content;
    if (typeof text !== 'string') return jsonResponse({ error: 'OnSpace AI: 추천 응답이 비어 있습니다. 다시 시도해 주세요.' }, 502);
    let parsed: { intro?: unknown; recommendations?: unknown };
    try { parsed = JSON.parse(text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '')); }
    catch { return jsonResponse({ error: 'OnSpace AI: 추천 형식을 읽지 못했습니다. 다시 시도해 주세요.' }, 502); }
    if (!parsed || typeof parsed.intro !== 'string' || !parsed.intro.trim() || !Array.isArray(parsed.recommendations)) return jsonResponse({ error: 'OnSpace AI: 추천 내용을 확인하지 못했습니다. 다시 시도해 주세요.' }, 502);
    const allowedIds = new Set(candidates.map(track => track.id));
    const seen = new Set<string>();
    const recommendations: { trackId: string; reason: string }[] = [];
    for (const entry of parsed.recommendations) {
      if (!entry || typeof entry.trackId !== 'string' || !allowedIds.has(entry.trackId) || seen.has(entry.trackId) || typeof entry.reason !== 'string' || !entry.reason.trim()) continue;
      seen.add(entry.trackId);
      recommendations.push({ trackId: entry.trackId, reason: entry.reason.trim().slice(0, 100) });
      if (recommendations.length === 3) break;
    }
    if (recommendations.length !== 3) return jsonResponse({ error: 'OnSpace AI: 추천 음악을 확인하지 못했습니다. 다시 시도해 주세요.' }, 502);
    return jsonResponse({ mood, feeling: feeling?.id ?? null, collection: collection?.id ?? null, intro: parsed.intro.trim().slice(0, 120), recommendations });
  } catch (reason) {
    const timedOut = reason instanceof Error && reason.name === 'AbortError';
    console.error('Wellbeing recommendations failed', timedOut ? 'timeout' : 'request_error');
    return jsonResponse({ error: timedOut ? 'AI 선곡이 지연되고 있습니다. 다시 시도해 주세요.' : 'AI 음악 추천을 연결하지 못했습니다. 다시 시도해 주세요.' }, timedOut ? 504 : 500);
  } finally { if (timeout) clearTimeout(timeout); }
});
