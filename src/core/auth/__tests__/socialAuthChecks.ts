import { isAuthCallback, getQueryParam, handleOAuthCallback, isOAuthExchangeActive } from '@/core/auth/services/socialOAuthService';
import { extractProviderProfile } from '@/core/auth/services/providerProfileService';

function check(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

export async function runSocialAuthChecks(): Promise<{ passed: boolean; tests: number }> {
  let count = 0;

  // 1. Valid deep-link and web auth callback schemes
  check(isAuthCallback('onspaceapp://auth'), 'onspaceapp://auth base scheme must be accepted');
  count++;
  check(isAuthCallback('onspaceapp://auth?code=test-auth-code-123'), 'onspaceapp://auth with code param must be accepted');
  count++;
  check(isAuthCallback('onspaceapp://auth#token=xyz'), 'onspaceapp://auth with hash fragments must be accepted');
  count++;
  check(isAuthCallback('onspaceapp://auth/?code=abc'), 'onspaceapp://auth trailing slash must be accepted');
  count++;
  check(isAuthCallback('http://localhost:8081/auth?code=web-code'), 'Web /auth path must be accepted');
  count++;
  check(!isAuthCallback('onspaceapp://other-route'), 'Non-auth routes must be rejected');
  count++;
  check(!isAuthCallback('https://malicious-phishing.com/callback'), 'External untrusted URLs must be rejected');
  count++;

  // 2. Query parameter extraction and URL decoding
  check(getQueryParam('onspaceapp://auth?code=abc-123', 'code') === 'abc-123', 'Extract query code accurately');
  count++;
  check(getQueryParam('onspaceapp://auth?state=xyz&code=abc', 'state') === 'xyz', 'Extract multi-param correctly');
  count++;
  check(getQueryParam('onspaceapp://auth?error_description=Session+Expired', 'error_description') === 'Session Expired', 'Decode plus and percent encoding');
  count++;
  check(getQueryParam('onspaceapp://auth', 'code') === null, 'Missing parameter returns null');
  count++;

  // 3. Callback error states handling (expired states, user cancellation, invalid callback)
  const invalidResult = await handleOAuthCallback('https://phishing.com/login');
  check(!invalidResult.ok && invalidResult.code === 'invalid_callback', 'Reject invalid callback origin');
  count++;

  const cancelResult = await handleOAuthCallback('onspaceapp://auth?error=access_denied&error_description=User+cancelled');
  check(!cancelResult.ok && cancelResult.code === 'cancelled', 'Gracefully handle access_denied / cancellation');
  count++;

  const expiredResult = await handleOAuthCallback('onspaceapp://auth?error=expired_token&error_description=Token+has+expired');
  check(!expiredResult.ok && expiredResult.code === 'expired_state', 'Safely handle expired OAuth state with user-actionable message');
  count++;

  const missingCodeResult = await handleOAuthCallback('onspaceapp://auth');
  check(!missingCodeResult.ok && missingCodeResult.code === 'missing_code', 'Detect missing OAuth authorization code');
  count++;

  // 4. Social Provider Profile Extraction (Google / Apple avatar and name import)
  const mockGoogleUser = {
    id: 'user-google-1',
    user_metadata: {
      avatar_url: 'https://lh3.googleusercontent.com/a/google-user-photo.jpg',
      full_name: 'John Doe',
      email: 'john@gmail.com',
    },
    identities: [
      {
        id: 'ident-1',
        user_id: 'user-google-1',
        provider: 'google',
        identity_data: {
          picture: 'https://lh3.googleusercontent.com/a/google-user-photo.jpg',
          name: 'John Doe',
        },
      },
    ],
  };
  const googleProfile = extractProviderProfile(mockGoogleUser as any);
  check(googleProfile.avatarUrl === 'https://lh3.googleusercontent.com/a/google-user-photo.jpg', 'Google photo must be imported from avatar_url');
  count++;
  check(googleProfile.name === 'John Doe', 'Google name must be imported from full_name');
  count++;

  const mockAppleUser = {
    id: 'user-apple-1',
    user_metadata: {
      full_name: 'Apple User',
      email: 'apple@privaterelay.appleid.com',
    },
  };
  const appleProfile = extractProviderProfile(mockAppleUser as any);
  check(appleProfile.avatarUrl === null, 'Apple without photo must return null avatarUrl');
  count++;
  check(appleProfile.name === 'Apple User', 'Apple name must be imported from full_name');
  count++;

  const nullProfile = extractProviderProfile(null);
  check(nullProfile.avatarUrl === null && nullProfile.name === null, 'Null user must return nulls');
  count++;

  const mockIdentityOnlyUser = {
    id: 'user-google-2',
    user_metadata: {},
    identities: [
      {
        id: 'ident-2',
        user_id: 'user-google-2',
        provider: 'google',
        identity_data: {
          picture: 'https://lh3.googleusercontent.com/a/identity-photo.jpg',
          name: 'Jane Doe',
        },
      },
    ],
  };
  const identityProfile = extractProviderProfile(mockIdentityOnlyUser as any);
  check(identityProfile.avatarUrl === 'https://lh3.googleusercontent.com/a/identity-photo.jpg', 'Identity picture must be extracted when user_metadata is empty');
  count++;
  check(identityProfile.name === 'Jane Doe', 'Identity name must be extracted when user_metadata is empty');
  count++;

  // 5. Cross-platform fragment error & active exchange state checks
  check(getQueryParam('onspaceapp://auth#error=access_denied', 'error') === 'access_denied', 'Extract error parameter from hash fragment');
  count++;
  const hashCancelResult = await handleOAuthCallback('onspaceapp://auth#error=access_denied&error_description=Cancelled');
  check(!hashCancelResult.ok && hashCancelResult.code === 'cancelled', 'Gracefully handle cancellation inside URL hash fragment');
  count++;
  check(isOAuthExchangeActive() === false, 'OAuth exchange active state resets cleanly');
  count++;

  return { passed: true, tests: count };
}
