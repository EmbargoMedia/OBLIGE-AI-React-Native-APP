import { useContext, useEffect, useRef } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { emptyPrivateActivity } from '@/features/community/services/communityService';
import { CommunityContext } from '@/features/community/contexts/CommunityContext';
export function useCommunity() {
  const value = useContext(CommunityContext);
  const { user } = useAuth();
  const previousId = useRef(user?.id);
  const identityChanged = previousId.current !== user?.id;
  useEffect(() => { previousId.current = user?.id; }, [user?.id]);
  if (!value) throw new Error('useCommunity must be used within CommunityProvider');
  // Hide private activity on the same render as sign-out/account switching,
  // before the provider's effect clears its old state.
  return !user || identityChanged ? { ...value, activity: emptyPrivateActivity(), reportedKeys: [] } : value;
}
