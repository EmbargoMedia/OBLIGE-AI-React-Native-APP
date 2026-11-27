import { FunctionsHttpError } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { isConfirmedAccountDeletion, type RevocationSummary } from '@/core/security/services/accountSecurityPolicyService';
export { getEmailVerificationState, getWithdrawalRevocationWarnings, type ProviderRevocationStatus, type RevocationSummary } from '@/core/security/services/accountSecurityPolicyService';
export interface WithdrawalEligibility {
  allowed: true;
  passwordAvailable: boolean;
  appleLinked?: boolean;
  googleLinked?: boolean;
  providers?: string[];
  email: string;
}
export interface WithdrawalProof { proof: string; expiresAt: number; }
export interface WithdrawalChallenge { challenge: string; expiresAt: number; }
export interface DeleteAccountRevocationPayload {
  appleAuthorizationCode?: string;
  appleToken?: string;
  appleFlow?: 'oauth_web' | 'ios_native';
  googleToken?: string;
}
export interface DeleteAccountResult {
  revocation?: RevocationSummary;
}
export class AccountSecurityError extends Error {
  constructor(message: string, public code = 'request_failed') { super(message); this.name = 'AccountSecurityError'; }
}
async function invokeWithdrawal<T>(body: Record<string, unknown>): Promise<T> {
  const client = getSupabaseClient();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) throw new AccountSecurityError('로그인 후 이용해 주세요.', 'session_invalid');
  const { data, error } = await client.functions.invoke('account-withdrawal', { body, headers: { Authorization: `Bearer ${sessionData.session.access_token}` } });
  if (error) {
    if (error instanceof FunctionsHttpError) {
      let message = error.message; let code = 'request_failed';
      try { const raw = await error.context.text(); try { const parsed = JSON.parse(raw); message = parsed.error || raw; code = parsed.code || code; } catch { message = raw || message; } } catch { /* Preserve original failure. */ }
      throw new AccountSecurityError(message, code);
    }
    throw error;
  }
  if (!data || data.error) throw new AccountSecurityError(data?.error || '서버 응답을 확인하지 못했습니다.', data?.code);
  return data as T;
}
export function prepareWithdrawal(): Promise<WithdrawalEligibility> { return invokeWithdrawal({ action: 'prepare' }); }
export function sendWithdrawalCode(emailRedirectTo?: string): Promise<WithdrawalChallenge> {
  return invokeWithdrawal({ action: 'send_code', ...(emailRedirectTo ? { emailRedirectTo } : {}) });
}
export function reauthenticateWithdrawal(input: {
  method: 'password' | 'email_code' | 'apple' | 'oauth_pkce';
  password?: string;
  code?: string;
  challenge?: string;
  identityToken?: string;
  nonce?: string;
  provider?: 'google' | 'apple';
  authCode?: string;
  codeVerifier?: string;
}): Promise<WithdrawalProof> {
  return invokeWithdrawal({ action: 'reauthenticate', ...input });
}
export async function deleteAccountOnServer(
  proof: string,
  confirmation: string,
  expectedUserId: string,
  revocation?: DeleteAccountRevocationPayload,
): Promise<DeleteAccountResult> {
  if (confirmation !== '회원 탈퇴') throw new AccountSecurityError('최종 확인 문구를 정확히 입력해 주세요.');
  const result = await invokeWithdrawal<{ deleted: boolean; userId: string; revocation?: RevocationSummary }>({
    action: 'delete',
    proof,
    confirmation,
    ...(revocation ? { revocation } : {}),
  });
  if (!isConfirmedAccountDeletion(result, expectedUserId)) throw new AccountSecurityError('서버 계정 삭제 완료를 확인하지 못했습니다. 서비스 운영자에게 문의해 주세요.');
  return { revocation: result.revocation };
}
