import { preReleaseUiAccess } from '@/core/config/config';

// UI access is separate from the real authenticated identity used by data services.
export function canAccessMemberUi(connected: boolean, loading: boolean, previewEnabled = preReleaseUiAccess): boolean {
  return previewEnabled || (connected && !loading);
}

export function canExportLocalHearingPdf(emailVerified: boolean, previewEnabled = preReleaseUiAccess): boolean {
  return previewEnabled || emailVerified;
}
