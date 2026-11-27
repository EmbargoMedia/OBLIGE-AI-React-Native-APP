import { canAccessMemberUi, canExportLocalHearingPdf } from '@/core/privacy/services/uiAccessService';

// Explicitly callable pure checks; these do not authenticate or issue backend requests.
function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
export function runUiAccessChecks(): boolean {
  check(canAccessMemberUi(false, false, true), 'Guests must be able to open pre-release member screens.');
  check(canAccessMemberUi(false, true, true), 'Session loading must not block pre-release UI access.');
  check(canAccessMemberUi(true, true, true), 'Pre-release access must not depend on consent/session loading.');
  check(!canAccessMemberUi(false, false, false), 'Disabling preview must restore member screen protection.');
  check(!canAccessMemberUi(true, true, false), 'Protected access must wait for membership loading.');
  check(canAccessMemberUi(true, false, false), 'Confirmed members retain access outside preview.');
  check(canExportLocalHearingPdf(false, true), 'Pre-release local PDF export must not require account email verification.');
  check(!canExportLocalHearingPdf(false, false), 'Non-preview PDF export must retain the existing verification requirement.');
  check(canExportLocalHearingPdf(true, false), 'Verified PDF export must remain available outside preview.');
  return true;
}
