import { Platform } from 'react-native';
import { nativeSecureStorage } from '@/core/storage/secureStorage';
import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { consentDocumentVersion, hasRequiredConsents, type ConsentChoices } from '@/core/privacy/constants/consents';
export interface ConsentRecord extends ConsentChoices { user_id: string; document_version: string; accepted_at: string; updated_at: string; }
const localKey = 'oblige.first-access-consent.v1';
export function getConsentPayload(choices: ConsentChoices) {
  if (!hasRequiredConsents(choices)) throw new Error('필수 개인정보 수집·이용 및 제3자 제공 항목에 동의해 주세요.');
  return { document_version: consentDocumentVersion, privacy_collection: choices.privacy_collection === true, third_party_provision: choices.third_party_provision === true, marketing_collection: choices.marketing_collection === true, advertising_email: choices.advertising_email === true };
}
export async function getLocalConsent(): Promise<ConsentChoices | null> {
  const value = Platform.OS === 'web' ? (typeof window !== 'undefined' ? window.localStorage.getItem(localKey) : null) : await nativeSecureStorage.getItem(localKey);
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    if (parsed.document_version !== consentDocumentVersion || !hasRequiredConsents(parsed)) return null;
    return { privacy_collection: true, third_party_provision: true, marketing_collection: parsed.marketing_collection === true, advertising_email: parsed.advertising_email === true };
  } catch { return null; }
}
export async function saveLocalConsent(choices: ConsentChoices): Promise<void> {
  const value = JSON.stringify(getConsentPayload(choices));
  if (Platform.OS !== 'web') return nativeSecureStorage.setItem(localKey, value);
  if (typeof window === 'undefined') throw new Error('동의 기록을 저장할 수 없습니다. 앱을 다시 열어 주세요.');
  window.localStorage.setItem(localKey, value);
}
export async function getMemberConsent(userId: string): Promise<ConsentRecord | null> {
  const { data, error } = await getSupabaseClient().from('user_consents').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data?.document_version === consentDocumentVersion && hasRequiredConsents(data) ? data as ConsentRecord : null;
}
export async function saveMemberConsent(userId: string, choices: ConsentChoices): Promise<ConsentRecord> {
  const { data, error } = await getSupabaseClient().from('user_consents').upsert({ user_id: userId, ...getConsentPayload(choices) }, { onConflict: 'user_id' }).select('*').single();
  if (error) throw error;
  return data;
}
