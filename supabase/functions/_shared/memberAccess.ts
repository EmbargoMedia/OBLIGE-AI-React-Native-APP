// @ts-ignore The npm: specifier is resolved by the Supabase Deno runtime.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from './cors.ts';
declare const Deno: { env: { get: (key: string) => string | undefined }; };
const respond = (error: string, status: number) => new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
// Verify the actual user with Supabase Auth, then read only that member's consent
// through RLS. The public anon/project key alone cannot authorize a consultation.
export async function requireConsentedMember(req: Request): Promise<Response | null> {
  const token = req.headers.get('Authorization')?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return respond('회원가입 후 로그인해 주세요.', 401);
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_ANON_KEY');
  if (!url || !key) return respond('멤버십 연결 설정을 확인해 주세요.', 503);
  try {
    const supabase = createClient(url, key, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false, autoRefreshToken: false } });
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) return respond('로그인 세션을 확인할 수 없습니다. 다시 로그인해 주세요.', 401);
    const { data: consent, error: consentError } = await supabase.from('user_consents').select('document_version,privacy_collection,third_party_provision').eq('user_id', user.id).maybeSingle();
    if (consentError) { console.error('Membership consent lookup failed', consentError.code); return respond('동의 기록을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.', 503); }
    if (!consent || consent.document_version !== '2026-11-17-v1' || consent.privacy_collection !== true || consent.third_party_provision !== true) return respond('필수 개인정보 동의를 완료한 뒤 이용해 주세요.', 403);
    return null;
  } catch { console.error('Membership verification unavailable'); return respond('멤버십 확인을 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.', 503); }
}
