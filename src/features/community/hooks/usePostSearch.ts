import { useCallback, useEffect, useMemo, useState } from 'react';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useAlert } from '@/shared/hooks/useAlert';
import { useAsyncAction } from '@/core/shell/hooks/useAsyncAction';
import { getPosts, type Post } from '@/features/community/services/communityService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
export function usePostSearch() {
  const community = useCommunity();
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const { busy, run } = useAsyncAction();
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      void getPosts(query).then(next => { if (active) { setPosts(next); setError(''); } }).catch(reason => { if (active) { setPosts([]); setError(getErrorMessage(reason)); } }).finally(() => { if (active) setLoading(false); });
    }, query.trim() ? 300 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [query, revision]);
  const refresh = useCallback(() => setRevision(previous => previous + 1), []);
  const displayedPosts = useMemo(() => {
    const latest = new Map([...community.activity.bookmarkedPosts, ...community.activity.likedPosts, ...community.posts].map(post => [post.id, post]));
    return posts.map(post => { const shared = latest.get(post.id); return shared ? { ...post, like_count: shared.like_count, comment_count: shared.comment_count, image_url: shared.image_url } : post; });
  }, [posts, community.posts, community.activity.likedPosts, community.activity.bookmarkedPosts]);
  const interact = useCallback((post: Post, action: 'like' | 'save') => {
    if (!user) { showAlert({ title: '계정 연결 필요', message: '좋아요와 저장은 기존 계정이 연결된 경우 이용할 수 있습니다. 마이에서 연결 상태를 확인해 주세요.' }); return; }
    void run(() => action === 'like' ? community.toggleLike(post.id, Boolean(post.is_sample)) : community.toggleBookmark(post.id, Boolean(post.is_sample)));
  }, [user, showAlert, run, community.toggleLike, community.toggleBookmark]);
  const likePost = useCallback((post: Post) => interact(post, 'like'), [interact]);
  const savePost = useCallback((post: Post) => interact(post, 'save'), [interact]);
  return { query, setQuery, posts: displayedPosts, loading, error, selectedPost, setSelectedPost, refresh, busy, likePost, savePost, likedIds: community.activity.likedIds, savedIds: community.activity.bookmarkedIds };
}
