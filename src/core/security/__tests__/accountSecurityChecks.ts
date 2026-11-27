import {
  getEmailVerificationState,
  getWithdrawalRevocationWarnings,
  isConfirmedAccountDeletion,
} from '@/core/security/services/accountSecurityPolicyService';
import {
  purgeAllInMemoryAccountCaches,
  registerInMemoryCacheClearer,
} from '@/core/auth/services/sessionCleanupService';
function check(condition: boolean, message: string) { if (!condition) throw new Error(message); }
// Pure checks only. No authentication, deletion, mail or storage requests.
export function runAccountSecurityChecks(): boolean {
  check(getEmailVerificationState(null) === 'none', 'Guests have no server email verification state.');
  check(getEmailVerificationState({ email: null }) === 'none', 'Missing email must not be marked verified.');
  check(getEmailVerificationState({ email: 'member@example.com' }) === 'unverified', 'Email presence alone is not verification.');
  check(getEmailVerificationState({ email: 'member@example.com', email_confirmed_at: null }) === 'unverified', 'Null confirmation remains unverified.');
  check(getEmailVerificationState({ email: 'member@example.com', email_confirmed_at: '2026-11-18T00:00:00Z' }) === 'verified', 'Use the actual Auth confirmation timestamp.');
  const id = 'bd2d4bd7-873a-4fa6-a818-794a60194e2e';
  check(isConfirmedAccountDeletion({ deleted: true, userId: id }, id), 'Only an explicit matching server deletion is success.');
  check(!isConfirmedAccountDeletion({ ok: true, userId: id }, id), 'Ordinary login/logout success is not account deletion.');
  check(!isConfirmedAccountDeletion({ deleted: false, userId: id }, id), 'Incomplete deletion must not show completion.');
  check(!isConfirmedAccountDeletion({ deleted: 'true', userId: id }, id), 'Do not coerce string success flags.');
  check(!isConfirmedAccountDeletion({ deleted: true, userId: 'another-user' }, id), 'Never accept deletion of another account as success.');
  check(!isConfirmedAccountDeletion({ deleted: true }, id), 'A successful flag without user identity is not sufficient.');
  check(!isConfirmedAccountDeletion(null, id) && !isConfirmedAccountDeletion({}, id), 'Missing responses cannot become successful withdrawal.');
  check(!isConfirmedAccountDeletion({ deleted: true, userId: '' }, ''), 'Missing expected identity must be rejected.');

  // Revocation warning checks: honest status reporting without fabrication.
  check(getWithdrawalRevocationWarnings({ apple: 'revoked', google: 'already_revoked' }, { appleLinked: true, googleLinked: true }).length === 0, 'Revoked and already_revoked social tokens must produce no warnings.');
  check(getWithdrawalRevocationWarnings(undefined, {}).length === 0, 'Email-only accounts must produce no social revocation warnings.');
  const appleNotConfigured = getWithdrawalRevocationWarnings({ apple: 'not_configured' }, { appleLinked: true });
  check(appleNotConfigured.length === 1 && appleNotConfigured[0].includes('Apple'), 'Missing Apple revocation secret configuration must be reported honestly.');
  const googleNoToken = getWithdrawalRevocationWarnings({ google: 'no_token' }, { googleLinked: true });
  check(googleNoToken.length === 1 && googleNoToken[0].includes('Google'), 'Missing Google provider token must be reported honestly.');
  const missingLinkedStatus = getWithdrawalRevocationWarnings(undefined, { appleLinked: true });
  check(missingLinkedStatus.length === 1 && missingLinkedStatus[0].includes('Apple'), 'Linked provider without confirmed revocation status must warn honestly.');

  // In-memory cache purge registry checks.
  let clearedCount = 0;
  let unsubscribedCount = 0;
  const offFirst = registerInMemoryCacheClearer(() => { clearedCount += 1; });
  const offThrowing = registerInMemoryCacheClearer(() => { throw new Error('simulated failure'); });
  const offSecond = registerInMemoryCacheClearer(() => { unsubscribedCount += 1; });
  offSecond();
  purgeAllInMemoryAccountCaches();
  offFirst();
  offThrowing();
  check(clearedCount === 1, 'Registered clearer must run when purging in-memory account caches.');
  check(unsubscribedCount === 0, 'Deregistered clearer must not run after cleanup.');

  return true;
}
