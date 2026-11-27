import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { consultationDefaults, type ConsultationMinutes, type ConsultationPaymentMethod, type ConsultationMode } from '@/features/consultation/constants/consultation';
import { expertDirectoryFields } from '@/features/consultation/constants/expertDirectory';
import type { ProfessionalRole } from '@/features/community/constants/community';
export interface ConsultationCategory {
  code: ProfessionalRole; name: string; chat_rate_krw: number; video_rate_krw: number; sort_order: number; is_active: boolean;
}
export interface ConsultationExpert {
  id: string; slug: string; category_code: ProfessionalRole; member_id: string | null;
  display_name: string; avatar_url: string | null; specialty: string; experience_years: number;
  career_details: string; qualifications: string; introduction: string; rating: number | null; rating_count: number;
  chat_rate_override_krw: number | null; video_rate_override_krw: number | null;
  availability: 'test_available' | 'available' | 'busy' | 'offline'; is_test: boolean; verified_at: string | null;
}
export interface ConsultationPreferences {
  user_id: string; payment_method: ConsultationPaymentMethod; preferred_minutes: ConsultationMinutes;
  confirm_extension: true; updated_at?: string;
}
export type ConsultationPreferencesInput = Pick<ConsultationPreferences, 'payment_method' | 'preferred_minutes' | 'confirm_extension'>;
function normalizeCategory(category: ConsultationCategory): ConsultationCategory {
  return { ...category, name: expertDirectoryFields[category.code]?.label ?? category.name };
}
function normalizeExpert(expert: ConsultationExpert): ConsultationExpert {
  // Presentation terminology only; stored identity and verification remain unchanged.
  const displayText = (text: string) => (text ?? '').replace(/심리학자/g, '상담심리사');
  const displayName = displayText(expert.display_name);
  return {
    ...expert,
    display_name: expert.category_code === 'doctor' && expert.is_test ? displayName.replace(/^의사(?=\s|테스트)/, '이비인후과의사') : displayName,
    specialty: displayText(expert.specialty),
    qualifications: displayText(expert.qualifications),
    career_details: displayText(expert.career_details),
    introduction: displayText(expert.introduction),
  };
}
export function getExpertPhotoUrl(expert: ConsultationExpert): string | null {
  // Real practitioners retain their own uploaded photos; stock images are test-only.
  if (!expert.is_test) return expert.avatar_url;
  const photos = expertDirectoryFields[expert.category_code]?.samplePhotos;
  return photos?.[expert.slug.endsWith('-2') ? 1 : 0] ?? photos?.[0] ?? null;
}
const expertFields = 'id,slug,category_code,member_id,display_name,avatar_url,specialty,experience_years,career_details,qualifications,introduction,rating,rating_count,chat_rate_override_krw,video_rate_override_krw,availability,is_test,verified_at';
export async function getConsultationCatalog(): Promise<{ categories: ConsultationCategory[]; experts: ConsultationExpert[] }> {
  const supabase = getSupabaseClient();
  const [categories, experts] = await Promise.all([
    supabase.from('consultation_categories').select('code,name,chat_rate_krw,video_rate_krw,sort_order,is_active').eq('is_active', true).order('sort_order'),
    supabase.from('consultation_experts').select(expertFields).eq('is_published', true).order('category_code').order('slug').limit(300),
  ]);
  if (categories.error) throw categories.error;
  if (experts.error) throw experts.error;
  return { categories: ((categories.data ?? []) as ConsultationCategory[]).map(normalizeCategory), experts: ((experts.data ?? []) as ConsultationExpert[]).map(normalizeExpert) };
}
export async function getConsultationExpert(id: string): Promise<ConsultationExpert | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) throw new Error('전문가 주소를 확인해 주세요.');
  const { data, error } = await getSupabaseClient().from('consultation_experts').select(expertFields).eq('id', id).eq('is_published', true).maybeSingle();
  if (error) throw error;
  return data ? normalizeExpert(data as ConsultationExpert) : null;
}
export async function getConsultationPreferences(userId: string): Promise<ConsultationPreferences> {
  const { data, error } = await getSupabaseClient().from('consultation_preferences').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return (data as ConsultationPreferences | null) ?? { user_id: userId, ...consultationDefaults };
}
export async function saveConsultationPreferences(userId: string, input: ConsultationPreferencesInput): Promise<ConsultationPreferences> {
  if (!['prepaid', 'pass', 'metered'].includes(input.payment_method) || ![10, 20, 30, 50].includes(input.preferred_minutes) || input.confirm_extension !== true) {
    throw new Error('결제 방식과 상담 시간을 확인해 주세요. 연장은 항상 추가 결제 확인이 필요합니다.');
  }
  const { data, error } = await getSupabaseClient().from('consultation_preferences').upsert({ ...input, user_id: userId, confirm_extension: true, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).select().single();
  if (error) throw error;
  return data as ConsultationPreferences;
}
export function getConsultationRate(expert: ConsultationExpert, category: ConsultationCategory | undefined, mode: ConsultationMode): number | null {
  return mode === 'chat' ? expert.chat_rate_override_krw ?? category?.chat_rate_krw ?? null : expert.video_rate_override_krw ?? category?.video_rate_krw ?? null;
}
export function getExpertAvailability(expert: ConsultationExpert): string {
  if (expert.is_test) return '테스트 표시 · 실제 상담 불가';
  return expert.availability === 'available' ? '상담 가능으로 등록됨' : expert.availability === 'busy' ? '상담 중' : '현재 상담 불가';
}
