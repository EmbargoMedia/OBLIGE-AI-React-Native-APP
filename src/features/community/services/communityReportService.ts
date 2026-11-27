import { getSupabaseClient } from '@/core/supabase/supabaseClient';
export type ReportReason = 'spam' | 'harassment' | 'misinformation' | 'privacy' | 'other';
export interface ReportTarget { id: string; isSample: boolean; title: string; }
export const reportReasons: { value: ReportReason; label: string; description: string }[] = [
  { value: 'spam', label: '광고 · 스팸', description: '반복 홍보, 무관한 광고나 도배' },
  { value: 'harassment', label: '욕설 · 괴롭힘', description: '모욕, 혐오 표현이나 위협' },
  { value: 'misinformation', label: '잘못된 건강 정보', description: '근거 없는 치료 주장이나 오해를 유발하는 정보' },
  { value: 'privacy', label: '개인정보 침해', description: '동의 없는 연락처, 사진이나 진료정보 공개' },
  { value: 'other', label: '기타', description: '그 밖에 운영자 검토가 필요한 내용' },
];
export function reportTargetKey(target: Pick<ReportTarget, 'id' | 'isSample'>): string { return `${target.isSample ? 'sample' : 'post'}:${target.id}`; }
export async function getOwnReportKeys(userId: string): Promise<string[]> {
  const { data, error } = await getSupabaseClient().from('community_post_reports').select('post_id,sample_post_id').eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).flatMap(item => item.sample_post_id ? [`sample:${item.sample_post_id}`] : item.post_id ? [`post:${item.post_id}`] : []);
}
export async function submitPostReport(userId: string, target: ReportTarget, reason: ReportReason, details: string): Promise<{ alreadyReported: boolean }> {
  if (!reportReasons.some(item => item.value === reason)) throw new Error('신고 사유를 선택해 주세요.');
  if (details.trim().length > 2000) throw new Error('상세 내용은 2,000자 이내로 입력해 주세요.');
  const { error } = await getSupabaseClient().from('community_post_reports').insert({ user_id: userId, post_id: target.isSample ? null : target.id, sample_post_id: target.isSample ? target.id : null, reason, details: details.trim(), status: 'pending' });
  if (error?.code === '23505') return { alreadyReported: true };
  if (error) throw error;
  return { alreadyReported: false };
}
