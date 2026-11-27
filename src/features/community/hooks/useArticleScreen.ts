import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useListening } from '@/features/community/hooks/useListening';
import { useArticleActions } from '@/features/community/hooks/useArticleActions';
import { useArticleActivity } from '@/features/community/hooks/useArticleActivity';
import { useArticleComments } from '@/features/community/hooks/useArticleComments';
import { useCommunityTranslation } from '@/features/community/hooks/useCommunityTranslation';
import { useCommunityShare } from '@/features/community/hooks/useCommunityShare';
import { useAlert } from '@/shared/hooks/useAlert';
import { getCommunityArticle, type CommunityArticle } from '@/features/community/services/listeningCommunityService';
import type { ArticleComment } from '@/features/community/services/articleActivityService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { openCommunitySource } from '@/features/community/services/communityShareService';

export type ArticleReaderItem = { kind: 'paragraph'; id: string; text: string } | { kind: 'comments-heading'; id: string } | { kind: 'comment'; id: string; comment: ArticleComment };
export function useArticleScreen() {
  const params = useLocalSearchParams<{ id?: string; slug?: string; banner?: string; comments?: string }>();
  const router = useRouter();
  const listening = useListening();
  const sharing = useCommunityShare();
  const { showAlert } = useAlert();
  const [article, setArticle] = useState<CommunityArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [commentsOnly, setCommentsOnly] = useState(params.comments === '1');
  const engagement = useArticleActions(article);
  const comments = useArticleComments(article);
  const activity = useArticleActivity();
  useEffect(() => { setCommentsOnly(params.comments === '1'); }, [params.id, params.slug, params.banner, params.comments]);
  useEffect(() => {
    let active = true; setLoading(true); setError(''); setArticle(null);
    void getCommunityArticle({ id: params.id, slug: params.slug, banner: params.banner }).then(data => {
      if (active) { setArticle(data); if (!data) setError('삭제되었거나 아직 공개되지 않은 콘텐츠입니다.'); }
    }).catch(reason => { if (active) setError(getErrorMessage(reason)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [params.id, params.slug, params.banner, revision]);
  const refs = useMemo(() => article ? [{ id: article.id, kind: 'article' as const, mode: 'full' as const, version: article.updated_at }] : [], [article]);
  const translation = useCommunityTranslation(refs, listening.language);
  const fields = article ? translation.fields[`article:${article.id}:full`] : undefined;
  const paragraphs = useMemo(() => (fields?.body ?? article?.body ?? '').split(/\n\s*\n/).filter(Boolean), [fields?.body, article?.body]);
  const back = useCallback(() => { if (router.canGoBack()) router.back(); else router.replace('/(tabs)/community'); }, [router]);
  const retry = useCallback(() => setRevision(value => value + 1), []);
  const share = useCallback(() => { if (article) sharing.open({ id: article.id, kind: 'article', slug: article.slug, title: article.title, text: article.summary }); }, [article, sharing.open]);
  const openSource = useCallback(() => {
    if (article?.source_url) void openCommunitySource(article.source_url).catch(reason => showAlert({ title: '출처 링크 확인', message: getErrorMessage(reason) }));
  }, [article?.source_url, showAlert]);
  const items = useMemo<ArticleReaderItem[]>(() => {
    if (!article || loading || error) return [];
    const body: ArticleReaderItem[] = commentsOnly ? [] : paragraphs.map((text, index) => ({ kind: 'paragraph', id: `paragraph-${index}`, text }));
    return [...body, { kind: 'comments-heading', id: 'comments-heading' }, ...comments.comments.map(comment => ({ kind: 'comment' as const, id: `comment-${comment.id}`, comment }))];
  }, [article, loading, error, commentsOnly, paragraphs, comments.comments]);
  const showComments = useCallback(() => setCommentsOnly(true), []);
  const showBody = useCallback(() => setCommentsOnly(false), []);
  return { article: engagement.article, fields, paragraphs, items, loading, error, translation, sharing, back, retry, share, openSource, engagement, comments, commentsOnly, showComments, showBody, activityError: activity.error, retryActivity: activity.refresh };
}
