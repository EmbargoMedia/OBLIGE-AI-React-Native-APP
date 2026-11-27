import { useOAuthCallback } from '@/core/auth/hooks/useOAuthCallback';
interface OAuthCallbackHandlerProps { }
export function OAuthCallbackHandler(_props: OAuthCallbackHandlerProps) {
  useOAuthCallback();
  return null;
}
