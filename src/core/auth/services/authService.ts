import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { getConsentPayload } from '@/core/privacy/services/consentService';
import type { ConsentChoices } from '@/core/privacy/constants/consents';
import { OAUTH_REDIRECT_URL } from '@/core/auth/constants/auth';
import { queueSignupPhoto, completeSignupPhoto } from '@/core/storage/profilePhotoService';
import { extractProviderProfile } from '@/core/auth/services/providerProfileService';
import { purgeAllInMemoryAccountCaches } from '@/core/auth/services/sessionCleanupService';
import { clearProviderTokens } from '@/core/auth/services/oauthTokenStorage';
export { extractProviderProfile } from '@/core/auth/services/providerProfileService';
export class SignupPhotoError extends Error {
  constructor(public session: Session | null) { super('회원가입은 완료되었지만 사진 저장을 완료하지 못했습니다. 이메일 인증 후 마이에서 사진을 다시 설정해 주세요.'); this.name = 'SignupPhotoError'; }
}
export interface UserProfile { id: string; username: string; email: string; avatar_url: string | null; }

export async function getProfile(id: string, user?: User | null): Promise<UserProfile> {
  await completeSignupPhoto(id);
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('user_profiles')
    .select('id,username,email,avatar_url')
    .eq('id', id)
    .maybeSingle();

  let currentUser = user;
  if (!currentUser) {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session?.user && sessionData.session.user.id === id) {
        currentUser = sessionData.session.user;
      }
    } catch {
      // Non-fatal
    }
  }

  const provider = extractProviderProfile(currentUser);

  if (!data) {
    const defaultName = provider.name || '오블리주 회원';
    const initialEmail = currentUser?.email || '';
    const initialAvatar = provider.avatarUrl || null;

    try {
      const { data: created, error: insertError } = await supabase
        .from('user_profiles')
        .upsert(
          {
            id,
            username: defaultName,
            email: initialEmail,
            avatar_url: initialAvatar,
          },
          { onConflict: 'id' }
        )
        .select('id,username,email,avatar_url')
        .single();

      if (!insertError && created) {
        return created;
      }
    } catch {
      // Fallback below
    }

    if (error) throw error;
    return {
      id,
      username: defaultName,
      email: initialEmail,
      avatar_url: initialAvatar,
    };
  }

  const updates: { avatar_url?: string; username?: string } = {};

  const currentAvatar = (data.avatar_url || '').trim();
  const isCustomUploaded = currentAvatar.includes('profile-avatars');

  // If user has not uploaded a custom photo to profile-avatars, always sync provider avatar!
  if (!isCustomUploaded && provider.avatarUrl && currentAvatar !== provider.avatarUrl) {
    updates.avatar_url = provider.avatarUrl;
  }

  // Import provider name if current username is default ("오블리주 회원") or empty
  if ((!data.username || data.username === '오블리주 회원' || data.username.trim() === '') && provider.name) {
    updates.username = provider.name;
  }

  if (Object.keys(updates).length > 0) {
    try {
      const { data: updated, error: updateError } = await supabase
        .from('user_profiles')
        .update(updates)
        .eq('id', id)
        .select('id,username,email,avatar_url')
        .single();

      if (!updateError && updated) {
        return updated;
      }
    } catch {
      // Non-fatal
    }
    return { ...data, ...updates };
  }

  return data;
}
export async function signIn(email: string, password: string): Promise<Session | null> {
  const { data, error } = await getSupabaseClient().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  return data.session;
}
export async function signUp(email: string, password: string, username: string, choices?: ConsentChoices, photoUri?: string | null): Promise<Session | null> {
  const consents = choices ? getConsentPayload(choices) : undefined;
  const { data, error } = await getSupabaseClient().auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: OAUTH_REDIRECT_URL, data: { username: username.trim() || '오블리주 회원', ...(consents ? { oblige_consents: consents } : {}) } } });
  if (error) throw error;
  // Never attach a selected image to an obfuscated response for an existing email.
  if (photoUri && data.user && (data.user.identities?.length ?? 0) > 0) {
    try { await queueSignupPhoto(data.user.id, photoUri); if (data.session) await completeSignupPhoto(data.user.id); }
    catch { throw new SignupPhotoError(data.session); }
  }
  return data.session;
}
export async function resendSignupVerification(email: string): Promise<void> {
  const { error } = await getSupabaseClient().auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: OAUTH_REDIRECT_URL } });
  if (error) throw error;
}
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: OAUTH_REDIRECT_URL });
  if (error) throw error;
}
export async function updateRecoveredPassword(password: string): Promise<void> {
  const { error } = await getSupabaseClient().auth.updateUser({ password });
  if (error) throw error;
}
export async function signOut(): Promise<void> {
  const supabase = getSupabaseClient();
  purgeAllInMemoryAccountCaches();
  await clearProviderTokens();
  void supabase.removeAllChannels().catch(() => {});
  try {
    const { error } = await supabase.auth.signOut();
    if (!error) return;
  } catch {
    // Fall back to local sign-out so device storage isolation always completes.
  }
  const { error: localError } = await supabase.auth.signOut({ scope: 'local' });
  if (localError) throw localError;
}
export async function updateProfile(id: string, changes: { username?: string; avatar_url?: string }): Promise<UserProfile> {
  const { data, error } = await getSupabaseClient().from('user_profiles').update(changes).eq('id', id).select('id,username,email,avatar_url').single();
  if (error) throw error;
  return data;
}
