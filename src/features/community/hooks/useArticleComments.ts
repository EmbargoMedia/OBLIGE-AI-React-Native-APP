import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useAlert } from '@/shared/hooks/useAlert';
import { useArticleActivity } from '@/features/community/hooks/useArticleActivity';
import { getArticleCommentPage, type ArticleComment, type ArticleCommentCursor } from '@/features/community/services/articleActivityService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import type { CommunityArticle } from '@/features/community/services/listeningCommunityService';
export function useArticleComments(article: CommunityArticle | null) {
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const { addComment, removeComment, commentsRevision, pendingKeys } = useArticleActivity();
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [pageCount, setPageCount] = useState(1);
  const [revision, setRevision] = useState(0);
  const lock = useRef(false);
  const current = useRef({ articleId: article?.id, userId: user?.id }); current.current = { articleId: article?.id, userId: user?.id };
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => { setComments([]); setDraft(''); setPageCount(1); setHasMore(false); setSubmitError(''); setSuccess(''); }, [article?.id, user?.id]);
  useEffect(() => {
    if (!article?.id) return;
    let active = true; setLoading(true); setError('');
    const load = async () => {
      const loaded: ArticleComment[] = [];
      let cursor: ArticleCommentCursor | undefined;
      let more = false;
      for (let page = 0; page < pageCount; page++) {
        const result = await getArticleCommentPage(article.id, cursor);
        loaded.push(...result.comments); more = result.hasMore;
        const last = result.comments[result.comments.length - 1];
        if (!more || !last) break;
        cursor = { created_at: last.created_at, id: last.id };
      }
      if (active) { setComments(Array.from(new Map(loaded.map(comment => [comment.id, comment])).values())); setHasMore(more); }
    };
    void load().catch(reason => { if (active) setError(getErrorMessage(reason)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [article?.id, user?.id, pageCount, revision, commentsRevision]);
  const submit = useCallback(async () => {
    if (!article || lock.current) return;
    if (!user) { showAlert({ title: '계정 연결 필요', message: '댓글은 기존 계정이 연결된 경우 이용할 수 있습니다. 마이에서 연결 상태를 확인해 주세요.' }); return; }
    if (!draft.trim()) { setSubmitError('댓글을 입력해 주세요.'); return; }
    const id = article.id; const authorId = user.id;
    lock.current = true; setSubmitting(true); setSubmitError(''); setSuccess('');
    try {
      const comment = await addComment(article, draft);
      if (!mounted.current || current.current.articleId !== id || current.current.userId !== authorId) return;
      setComments(previous => [comment, ...previous.filter(item => item.id !== comment.id)]);
      setDraft(''); setSuccess('댓글이 등록되었습니다.');
    } catch (reason) {
      if (mounted.current && current.current.articleId === id && current.current.userId === authorId) setSubmitError(getErrorMessage(reason));
    } finally { lock.current = false; if (mounted.current) setSubmitting(false); }
  }, [article, user, draft, addComment, showAlert]);
  const confirmDelete = useCallback((comment: ArticleComment) => {
    showAlert({ title: '댓글 삭제', message: '내가 작성한 댓글을 삭제할까요? 삭제 후에는 되돌릴 수 없습니다.', confirmLabel: '삭제', cancelLabel: '취소', destructive: true, onConfirm: () => {
      void removeComment(comment).then(() => {
        if (mounted.current && current.current.articleId === comment.article_id && current.current.userId === comment.user_id) setComments(previous => previous.filter(item => item.id !== comment.id));
      }).catch(reason => { if (mounted.current) showAlert({ title: '댓글 삭제 확인', message: getErrorMessage(reason) }); });
    } });
  }, [showAlert, removeComment]);
  const changeDraft = useCallback((value: string) => { setDraft(value); setSubmitError(''); setSuccess(''); }, []);
  const retry = useCallback(() => setRevision(value => value + 1), []);
  const loadMore = useCallback(() => { if (!loading && hasMore) setPageCount(value => value + 1); }, [loading, hasMore]);
  const isDeleting = useCallback((id: string) => pendingKeys.includes(`${user?.id}:${id}:delete`), [pendingKeys, user?.id]);
  return { user, comments, draft, changeDraft, loading, error, submitError, submitting, success, hasMore, retry, loadMore, submit, confirmDelete, isDeleting };
}
