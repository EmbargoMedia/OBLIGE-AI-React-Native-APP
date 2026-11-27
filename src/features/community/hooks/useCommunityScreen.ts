import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { useListening } from '@/features/community/hooks/useListening';
import { useAlert } from '@/shared/hooks/useAlert';
import { useAsyncAction } from '@/core/shell/hooks/useAsyncAction';
import { useCommunityTranslation } from '@/features/community/hooks/useCommunityTranslation';
import { getPosts, type Post } from '@/features/community/services/communityService';
import { getCommunityArticles, type CommunityArticle } from '@/features/community/services/listeningCommunityService';
import { getErrorMessage } from '@/core/supabase/supabaseClient';
import type { TargetRole, ProfessionalRole } from '@/features/community/constants/community';
export function useCommunityScreen() {
  const community = useCommunity();
  const listening = useListening();
  const { user } = useAuth();
  const { showAlert } = useAlert();
  const router = useRouter();
  const params = useLocalSearchParams<{ postId?: string }>();
  const { busy, run } = useAsyncAction();
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const [view, setView] = useState<'posts' | 'articles'>('posts');
  const [search, setSearch] = useState('');
  const [topic, setTopic] = useState('all');
  const [kind, setKind] = useState('all');
  const [role, setRole] = useState('all');
  const [posts, setPosts] = useState<Post[]>([]);
  const [articles, setArticles] = useState<CommunityArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (typeof params.postId !== 'string') return;
    setTopic('all'); setKind('all'); setRole('all'); setSearch(''); setView('posts');
    setSelectedPost(params.postId);
    router.setParams({ postId: undefined });
  }, [params.postId, router]);
  useEffect(() => {
    let active = true; setLoading(true); setError('');
    const timer = setTimeout(() => {
      // Country selectors are hidden on the main feed; do not leave an invisible country filter.
      const filters = { country: 'all', topic, kind, role };
      const request = view === 'posts' ? getPosts(search, filters).then(items => { if (active) setPosts(items); }) : getCommunityArticles(search, filters).then(items => { if (active) setArticles(items); });
      void request.catch(reason => { if (active) setError(getErrorMessage(reason)); }).finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [view, search, topic, kind, role, revision, community.posts]);
  const refresh = useCallback(() => { setRevision(value => value + 1); void community.refresh(); }, [community.refresh]);
  const beginCompose = useCallback((target: TargetRole = 'everyone') => {
    router.push({ pathname: '/post-compose', params: { topic: topic === 'all' ? 'other' : topic, kind: target !== 'everyone' ? 'question' : kind === 'all' ? 'discussion' : kind, target } });
  }, [router, topic, kind]);
  const refs = useMemo(() => view === 'posts' ? posts.map(item => ({ id: item.id, kind: 'post' as const, mode: 'preview' as const, version: item.updated_at })) : articles.map(item => ({ id: item.id, kind: 'article' as const, mode: 'preview' as const, version: item.updated_at })), [posts, articles, view]);
  const translation = useCommunityTranslation(refs, listening.language);
  const likePost = useCallback((id: string, isSample = false) => {
    if (!user) { showAlert({ title: '둘러보기 모드', message: '좋아요는 기존 계정이 연결된 경우 사용할 수 있습니다.' }); return; }
    void run(() => community.toggleLike(id, isSample));
  }, [user, showAlert, run, community.toggleLike]);
  const savePost = useCallback((id: string, isSample = false) => {
    if (!user) { showAlert({ title: '계정 연결 필요', message: '이야기 저장은 기존 계정이 연결된 경우 이용할 수 있습니다. 마이에서 연결 상태를 확인해 주세요.' }); return; }
    void run(() => community.toggleBookmark(id, isSample));
  }, [user, showAlert, run, community.toggleBookmark]);
  const displayedPosts = useMemo(() => {
    const latest = new Map(community.posts.map(post => [post.id, post]));
    return posts.map(post => { const shared = latest.get(post.id); return shared ? { ...post, like_count: shared.like_count, comment_count: shared.comment_count, image_url: shared.image_url } : post; });
  }, [posts, community.posts]);
  const openArticle = useCallback((id: string, comments = false) => router.push({ pathname: '/(tabs)/article', params: { id, comments: comments ? '1' : undefined } }), [router]);
  const openExperts = useCallback((category: ProfessionalRole) => router.push({ pathname: '/(tabs)/experts', params: { category } }), [router]);
  return { ...community, listening, posts: displayedPosts, articles, loading, error, refresh, view, setView, search, setSearch, topic, setTopic, kind, setKind, role, setRole, translation, selectedPost, setSelectedPost, busy, beginCompose, likePost, savePost, openArticle, openExperts };
}
