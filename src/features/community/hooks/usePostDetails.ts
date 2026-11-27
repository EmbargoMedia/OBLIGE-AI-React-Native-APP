import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { preReleaseUiAccess } from '@/core/config/config';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { useAlert } from '@/shared/hooks/useAlert';
import { useAsyncAction } from '@/core/shell/hooks/useAsyncAction';
import { getPost, getComments, type Post, type Comment } from '@/features/community/services/communityService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import { useListening } from '@/features/community/hooks/useListening';
import { useCommunityTranslation } from '@/features/community/hooks/useCommunityTranslation';
export function usePostDetails(postId: string, onClose: () => void) {
  const { user } = useAuth();
  const community = useCommunity();
  const listening = useListening();
  const { showAlert } = useAlert();
  const router = useRouter();
  const { busy, run } = useAsyncAction();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const initializedId = useRef('');
  const currentUserId = useRef(user?.id); currentUserId.current = user?.id;
  useEffect(() => { setComment(''); }, [postId, user?.id]);
  useEffect(() => {
    let active = true;
    // Keep the reader and keyboard mounted during engagement/realtime refreshes.
    if (initializedId.current !== postId) { setLoading(true); setPost(null); setComments([]); }
    setError('');
    void getPost(postId).then(async next => {
      const nextComments = next ? await getComments(postId, Boolean(next.is_sample)) : [];
      if (!active) return;
      initializedId.current = postId;
      setPost(next); setComments(nextComments);
      setError(next ? '' : '삭제되었거나 찾을 수 없는 게시글입니다.'); setLoading(false);
    }).catch(reason => { if (active) { setError(getErrorMessage(reason)); setLoading(false); } });
    return () => { active = false; };
  }, [postId, revision, community.posts, community.recentComments]);
  const requireAccount = useCallback(() => {
    if (user) return true;
    showAlert({ title: '계정 연결 필요', message: '사진과 댓글은 누구나 볼 수 있습니다. 좋아요·댓글 작성·저장은 기존 계정이 연결된 경우 이용할 수 있습니다. 마이에서 연결 상태를 확인해 주세요.' });
    return false;
  }, [user, showAlert]);
  const submitComment = useCallback(async () => {
    if (!post || !requireAccount()) return;
    const authorId = user?.id;
    const ok = await run(async () => {
      if (!comment.trim()) throw new Error('댓글을 입력해 주세요.');
      const next = await community.addComment(postId, comment, Boolean(post.is_sample));
      if (currentUserId.current === authorId) setComments(previous => [...previous.filter(item => item.id !== next.id), next]);
    });
    if (ok && currentUserId.current === authorId) setComment('');
  }, [post, user?.id, requireAccount, run, comment, community.addComment, postId]);
  const toggleLike = useCallback(() => {
    if (post && requireAccount()) void run(() => community.toggleLike(postId, Boolean(post.is_sample)));
  }, [post, requireAccount, run, community.toggleLike, postId]);
  const toggleBookmark = useCallback(() => {
    if (post && requireAccount()) void run(() => community.toggleBookmark(postId, Boolean(post.is_sample)));
  }, [post, requireAccount, run, community.toggleBookmark, postId]);
  const remove = useCallback((kind: 'post' | 'comment', id: string) => showAlert({
    title: kind === 'post' ? '게시글 삭제' : '댓글 삭제', message: '삭제하면 되돌릴 수 없습니다. 삭제할까요?',
    confirmLabel: '삭제', cancelLabel: '취소', destructive: true,
    onConfirm: () => { void run(async () => {
      const isSample = kind === 'post' ? Boolean(post?.is_sample) : Boolean(comments.find(item => item.id === id)?.is_sample);
      await community.removeContent(kind, id, isSample);
      if (kind === 'post') onClose(); else setComments(previous => previous.filter(item => item.id !== id));
    }); },
  }), [showAlert, run, community.removeContent, onClose, post?.is_sample, comments]);
  const messageAuthor = useCallback(() => {
    if (post?.user_id && !post.is_sample && (preReleaseUiAccess || requireAccount())) { onClose(); router.navigate({ pathname: '/(tabs)/messages', params: { memberId: post.user_id } }); }
  }, [post, requireAccount, onClose, router]);
  const refs = useMemo(() => post ? [{ id: post.id, kind: 'post' as const, mode: 'full' as const, version: post.updated_at }, ...comments.map(item => ({ id: item.id, kind: 'comment' as const, mode: 'full' as const, version: item.created_at }))] : [], [post, comments]);
  const translation = useCommunityTranslation(refs, listening.language);
  const readPost = useMemo(() => {
    if (!post) return null;
    const shared = community.posts.find(item => item.id === post.id);
    const current = shared ? { ...post, like_count: shared.like_count, comment_count: shared.comment_count } : post;
    const fields = translation.fields[`post:${post.id}:full`];
    return fields ? { ...current, title: fields.title ?? post.title, body: fields.body ?? post.body, author_name: fields.author ?? post.author_name, author: post.author ? { ...post.author, username: fields.author ?? post.author.username } : post.author } : current;
  }, [post, community.posts, translation.fields]);
  const readComments = useMemo(() => comments.map(item => {
    const fields = translation.fields[`comment:${item.id}:full`];
    return fields ? { ...item, body: fields.body ?? item.body, author: item.author ? { ...item.author, username: fields.author ?? item.author.username } : item.author } : item;
  }), [comments, translation.fields]);
  const retry = useCallback(() => setRevision(value => value + 1), []);
  return { user, post: readPost, originalPost: post, comments: readComments, comment, setComment, loading, error, busy, translation, liked: community.activity.likedIds.includes(postId), saved: community.activity.bookmarkedIds.includes(postId), retry, submitComment, toggleLike, toggleBookmark, remove, messageAuthor };
}
