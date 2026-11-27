import React, { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getSupabaseClient, getErrorMessage } from '@/core/supabase/supabaseClient';
import { getArticleCounts, getArticlePrivateActivity, emptyArticleActivity, setArticleLiked, setArticleSaved, createArticleComment, deleteArticleComment, type ArticlePrivateActivity, type ArticleComment } from '@/features/community/services/articleActivityService';
import type { CommunityArticle } from '@/features/community/services/listeningCommunityService';

interface ArticleActivityValue {
  activity: ArticlePrivateActivity; articles: Record<string, CommunityArticle>; loading: boolean; refreshing: boolean; error: string;
  pendingKeys: string[]; commentsRevision: number; refresh: () => Promise<void>;
  registerArticles: (articles: CommunityArticle[]) => void;
  toggleLike: (article: CommunityArticle) => Promise<void>; toggleSave: (article: CommunityArticle) => Promise<void>;
  addComment: (article: CommunityArticle, body: string) => Promise<ArticleComment>;
  removeComment: (comment: ArticleComment) => Promise<void>;
}
export const ArticleActivityContext = createContext<ArticleActivityValue | undefined>(undefined);
export function ArticleActivityProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const currentId = useRef(userId); currentId.current = userId;
  const [privateState, setPrivateState] = useState<{ userId?: string; data: ArticlePrivateActivity }>({ data: emptyArticleActivity() });
  const privateRef = useRef(privateState); privateRef.current = privateState;
  const [articles, setArticles] = useState<Record<string, CommunityArticle>>({});
  const cache = useRef(articles); cache.current = articles;
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [pendingKeys, setPendingKeys] = useState<string[]>([]);
  const [commentsRevision, setCommentsRevision] = useState(0);
  const revision = useRef(0);
  const locks = useRef(new Set<string>());
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; ++revision.current; }; }, []);
  const applyPrivate = useCallback((id: string | undefined, data: ArticlePrivateActivity) => {
    const next = { userId: id, data }; privateRef.current = next; setPrivateState(next);
  }, []);
  const registerArticles = useCallback((items: CommunityArticle[]) => {
    if (!items.length) return;
    setArticles(previous => {
      const next = { ...previous };
      for (const article of items) next[article.id] = article;
      cache.current = next;
      return next;
    });
  }, []);
  const refresh = useCallback(async () => {
    if (authLoading || !mounted.current) return;
    const request = ++revision.current;
    setRefreshing(true);
    try {
      const [data, counts] = await Promise.all([
        userId ? getArticlePrivateActivity(userId) : Promise.resolve(emptyArticleActivity()),
        getArticleCounts(Object.keys(cache.current)),
      ]);
      if (!mounted.current || request !== revision.current || currentId.current !== userId) return;
      applyPrivate(userId, data);
      setArticles(previous => {
        const next = { ...previous };
        for (const article of [...data.likedArticles, ...data.savedArticles]) next[article.id] = article;
        for (const id of Object.keys(counts)) if (next[id]) next[id] = { ...next[id], ...counts[id] };
        cache.current = next;
        return next;
      });
      setError('');
    } catch (reason) {
      if (mounted.current && request === revision.current && currentId.current === userId) setError(getErrorMessage(reason));
    } finally {
      if (mounted.current && request === revision.current) { setLoading(false); setRefreshing(false); }
    }
  }, [authLoading, userId, applyPrivate]);
  useEffect(() => {
    if (authLoading) return;
    ++revision.current; cache.current = {}; setArticles({}); applyPrivate(userId, emptyArticleActivity()); setLoading(true); setError(''); setPendingKeys([]);
    setCommentsRevision(value => value + 1);
    void refresh();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = (commentsChanged = false) => {
      if (currentId.current !== userId) return;
      if (commentsChanged) setCommentsRevision(value => value + 1);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; if (currentId.current === userId) void refresh(); }, 200);
    };
    const poll = setInterval(() => schedule(true), 30000);
    const appState = AppState.addEventListener('change', state => { if (state === 'active') schedule(true); });
    let unsubscribe = () => {};
    try {
      const supabase = getSupabaseClient();
      const channel = supabase.channel(`oblige-article-activity-${userId ?? 'public'}`);
      for (const event of ['INSERT', 'DELETE'] as const) {
        channel.on('postgres_changes', { event, schema: 'public', table: 'community_article_comments' }, () => schedule(true));
        if (userId) for (const table of ['community_article_likes', 'community_article_bookmarks']) {
          channel.on('postgres_changes', { event, schema: 'public', table, filter: `user_id=eq.${userId}` }, () => schedule());
        }
      }
      channel.subscribe();
      unsubscribe = () => { void supabase.removeChannel(channel); };
    } catch { /* Foreground refresh and polling remain available if realtime is unavailable. */ }
    return () => { ++revision.current; if (timer) clearTimeout(timer); clearInterval(poll); appState.remove(); unsubscribe(); };
  }, [authLoading, userId, refresh, applyPrivate]);
  const requireUser = useCallback(() => {
    const id = currentId.current;
    if (!id) throw new Error('댓글·좋아요·저장은 기존 계정이 연결된 경우 이용할 수 있습니다. 마이에서 연결 상태를 확인해 주세요.');
    if (privateRef.current.userId !== id || loading) throw new Error('내 활동을 확인하는 중입니다. 잠시 후 다시 시도해 주세요.');
    if (error) throw new Error(`내 활동을 다시 불러온 뒤 이용해 주세요. ${error}`);
    return id;
  }, [loading, error]);
  const finishMutation = useCallback(() => { ++revision.current; setRefreshing(false); setLoading(false); setError(''); }, []);
  const startLock = useCallback((key: string) => {
    if (locks.current.has(key)) throw new Error('처리 중입니다. 잠시 기다려 주세요.');
    locks.current.add(key); setPendingKeys(Array.from(locks.current));
  }, []);
  const endLock = useCallback((key: string) => {
    locks.current.delete(key); if (mounted.current) setPendingKeys(Array.from(locks.current));
  }, []);
  const toggle = useCallback(async (article: CommunityArticle, kind: 'like' | 'save') => {
    const id = requireUser(); const key = `${id}:${article.id}:${kind}`;
    startLock(key);
    try {
      const data = privateRef.current.data;
      const selected = !(kind === 'like' ? data.likedIds : data.savedIds).includes(article.id);
      await (kind === 'like' ? setArticleLiked(id, article.id, selected) : setArticleSaved(id, article.id, selected));
      if (!mounted.current || currentId.current !== id) return;
      finishMutation();
      const latest = cache.current[article.id] ?? article;
      const updated = kind === 'like' ? { ...latest, like_count: Math.max(0, (latest.like_count ?? 0) + (selected ? 1 : -1)) } : latest;
      registerArticles([updated]);
      const previous = privateRef.current.data;
      const updateArticle = (item: CommunityArticle) => item.id === article.id ? updated : item;
      applyPrivate(id, kind === 'like' ? { ...previous,
        likedIds: selected ? [article.id, ...previous.likedIds.filter(value => value !== article.id)] : previous.likedIds.filter(value => value !== article.id),
        likedArticles: selected ? [updated, ...previous.likedArticles.filter(item => item.id !== article.id)] : previous.likedArticles.filter(item => item.id !== article.id),
        savedArticles: previous.savedArticles.map(updateArticle),
      } : { ...previous,
        savedIds: selected ? [article.id, ...previous.savedIds.filter(value => value !== article.id)] : previous.savedIds.filter(value => value !== article.id),
        savedArticles: selected ? [updated, ...previous.savedArticles.filter(item => item.id !== article.id)] : previous.savedArticles.filter(item => item.id !== article.id),
      });
      void refresh();
    } finally { endLock(key); }
  }, [requireUser, startLock, endLock, finishMutation, registerArticles, applyPrivate, refresh]);
  const toggleLike = useCallback((article: CommunityArticle) => toggle(article, 'like'), [toggle]);
  const toggleSave = useCallback((article: CommunityArticle) => toggle(article, 'save'), [toggle]);
  const changeCommentCount = useCallback((articleId: string, delta: number) => {
    const article = cache.current[articleId];
    if (article) registerArticles([{ ...article, comment_count: Math.max(0, (article.comment_count ?? 0) + delta) }]);
  }, [registerArticles]);
  const addComment = useCallback(async (article: CommunityArticle, body: string) => {
    const id = requireUser(); const key = `${id}:${article.id}:comment`;
    startLock(key);
    try {
      const saved = await createArticleComment(id, article.id, body);
      const comment = { ...saved, article: { id: article.id, title: article.title } };
      if (mounted.current && currentId.current === id) {
        finishMutation(); changeCommentCount(article.id, 1);
        const previous = privateRef.current.data;
        applyPrivate(id, { ...previous, ownComments: [comment, ...previous.ownComments.filter(item => item.id !== saved.id)] });
        setCommentsRevision(value => value + 1); void refresh();
      }
      return comment;
    } finally { endLock(key); }
  }, [requireUser, startLock, endLock, finishMutation, changeCommentCount, applyPrivate, refresh]);
  const removeComment = useCallback(async (comment: ArticleComment) => {
    const id = requireUser(); const key = `${id}:${comment.id}:delete`;
    if (comment.user_id !== id) throw new Error('내가 작성한 댓글만 삭제할 수 있습니다.');
    startLock(key);
    try {
      await deleteArticleComment(id, comment.id);
      if (!mounted.current || currentId.current !== id) return;
      finishMutation(); changeCommentCount(comment.article_id, -1);
      const previous = privateRef.current.data;
      applyPrivate(id, { ...previous, ownComments: previous.ownComments.filter(item => item.id !== comment.id) });
      setCommentsRevision(value => value + 1); void refresh();
    } finally { endLock(key); }
  }, [requireUser, startLock, endLock, finishMutation, changeCommentCount, applyPrivate, refresh]);
  const activity = privateState.userId === userId ? privateState.data : emptyArticleActivity();
  return <ArticleActivityContext.Provider value={{ activity, articles, loading: authLoading || loading || privateState.userId !== userId, refreshing, error, pendingKeys, commentsRevision, refresh, registerArticles, toggleLike, toggleSave, addComment, removeComment }}>{children}</ArticleActivityContext.Provider>;
}
