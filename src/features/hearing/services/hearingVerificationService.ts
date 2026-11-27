import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { OAUTH_REDIRECT_URL } from '@/core/auth/constants/auth';
async function checkAccountEmail(email: string, userId: string) {
  const supabase = getSupabaseClient(); const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  if (!data.user || data.user.id !== userId || data.user.email?.toLowerCase() !== email.trim().toLowerCase()) throw new Error('참여자 이메일에는 현재 로그인 계정의 이메일을 입력해 주세요. 다른 사람의 계정으로 인증할 수 없습니다.');
  return supabase;
}
export async function sendHearingEmailCode(email: string, userId: string): Promise<void> {
  const supabase = await checkAccountEmail(email, userId);
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false, emailRedirectTo: OAUTH_REDIRECT_URL } });
  if (error) throw error;
}
export async function verifyHearingEmailCode(email: string, token: string, userId: string): Promise<void> {
  if (!/^\d{6,10}$/.test(token.trim())) throw new Error('이메일에 표시된 숫자 인증번호를 입력해 주세요.');
  const supabase = await checkAccountEmail(email, userId);
  const { data, error } = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'email' });
  if (error) throw error;
  if (!data.user || data.user.id !== userId) throw new Error('현재 계정의 이메일을 인증하지 못했습니다. 다시 로그인해 주세요.');
}
