import { useCallback, useEffect } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useArticleActivity } from '@/features/community/hooks/useArticleActivity';
import { useAsyncAction } from '@/core/shell/hooks/useAsyncAction';
import { useAlert } from '@/shared/hooks/useAlert';
import type { CommunityArticle } from '@/features/community/services/listeningCommunityService';
export function useArticleActions(source: CommunityArticle | null) {
  const activity = useArticleActivity();
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const { busy, run } = useAsyncAction();
  const { registerArticles } = activity;
  useEffect(() => { if (source) registerArticles([source]); }, [source, registerArticles]);
  const article = source ? activity.articles[source.id] ?? source : null;
  const requireAccount = useCallback(() => {
    if (user) return true;
    showAlert({ title: '계정 연결 필요', message: '뉴스·블로그의 댓글·좋아요·저장은 기존 계정이 연결된 경우 이용할 수 있습니다. 마이에서 연결 상태를 확인해 주세요.' });
    return false;
  }, [user, showAlert]);
  const like = useCallback(() => { if (article && requireAccount()) void run(() => activity.toggleLike(article)); }, [article, requireAccount, run, activity.toggleLike]);
  const save = useCallback(() => { if (article && requireAccount()) void run(() => activity.toggleSave(article)); }, [article, requireAccount, run, activity.toggleSave]);
  const pending = article ? activity.pendingKeys.some(key => key.startsWith(`${user?.id}:${article.id}:`)) : false;
  return { article, liked: source ? activity.activity.likedIds.includes(source.id) : false, saved: source ? activity.activity.savedIds.includes(source.id) : false, busy: busy || pending, checking: Boolean(user && activity.loading), disabled: busy || pending || Boolean(user && activity.loading), like, save, requireAccount };
}
