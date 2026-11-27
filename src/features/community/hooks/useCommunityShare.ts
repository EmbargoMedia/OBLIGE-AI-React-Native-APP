import { useCallback, useState } from 'react';
import { useAlert } from '@/shared/hooks/useAlert';
import { getCommunityShareUrl, shareCommunityContent, type ShareContent, type SharePlatform } from '@/features/community/services/communityShareService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function useCommunityShare() {
  const [content, setContent] = useState<ShareContent | null>(null);
  const [busy, setBusy] = useState(false);
  const { showAlert } = useAlert();
  const share = useCallback(async (platform: SharePlatform) => {
    if (!content || busy) return;
    setBusy(true);
    try { const message = await shareCommunityContent(content, platform); setContent(null); if (message) showAlert({ title: '콘텐츠 공유', message }); }
    catch (reason) { showAlert({ title: '공유를 확인해 주세요', message: getErrorMessage(reason) }); }
    finally { setBusy(false); }
  }, [content, busy, showAlert]);
  const close = useCallback(() => { if (!busy) setContent(null); }, [busy]);
  return { content, open: setContent, close, share, busy, hasPublicUrl: content ? Boolean(getCommunityShareUrl(content)) : false };
}
