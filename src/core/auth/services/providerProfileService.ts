import type { User } from '@supabase/supabase-js';

export function extractProviderProfile(user: User | null | undefined): {
  avatarUrl: string | null;
  name: string | null;
} {
  if (!user) return { avatarUrl: null, name: null };
  const meta = (user.user_metadata || {}) as Record<string, any>;
  const appMeta = ((user as any).app_metadata || {}) as Record<string, any>;

  let identityData: Record<string, any> = {};
  if (Array.isArray(user.identities)) {
    for (const identity of user.identities) {
      if (identity && identity.identity_data) {
        identityData = { ...identityData, ...identity.identity_data };
      }
    }
  }

  const rawAvatar =
    meta.avatar_url ||
    meta.picture ||
    meta.photoURL ||
    meta.photo_url ||
    meta.image ||
    meta.avatar ||
    meta.custom_claims?.picture ||
    meta.custom_claims?.avatar_url ||
    identityData.avatar_url ||
    identityData.picture ||
    identityData.photoURL ||
    identityData.photo_url ||
    identityData.image ||
    identityData.avatar ||
    appMeta.avatar_url ||
    appMeta.picture ||
    null;

  const rawName =
    meta.full_name ||
    meta.name ||
    meta.username ||
    meta.user_name ||
    meta.displayName ||
    identityData.full_name ||
    identityData.name ||
    identityData.username ||
    identityData.displayName ||
    null;

  const avatarUrl = typeof rawAvatar === 'string' && rawAvatar.trim().length > 0 ? rawAvatar.trim() : null;
  const name = typeof rawName === 'string' && rawName.trim().length > 0 ? rawName.trim() : null;
  return { avatarUrl, name };
}
