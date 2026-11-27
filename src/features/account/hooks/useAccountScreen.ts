import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useExpertConsultation } from '@/features/consultation/hooks/useExpertConsultation';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { useArticleActivity } from '@/features/community/hooks/useArticleActivity';
import { useAlert } from '@/shared/hooks/useAlert';
import { useAsyncAction } from '@/core/shell/hooks/useAsyncAction';
import { useProfilePhotoDraft } from '@/core/storage/useProfilePhotoDraft';
import { updateProfile } from '@/core/auth/services/authService';
import { extractProviderProfile } from '@/core/auth/services/providerProfileService';
import { uploadAvatar, removeAvatar } from '@/core/storage/avatarService';
import type { ArticleComment } from '@/features/community/services/articleActivityService';
import type { CommunityArticle } from '@/features/community/services/listeningCommunityService';
import type { Post, Comment } from '@/features/community/services/communityService';
export type AccountTab = 'likes' | 'saved' | 'posts' | 'comments';
export type AccountItem = { kind: 'post'; post: Post } | { kind: 'comment'; comment: Comment } | { kind: 'article'; article: CommunityArticle } | { kind: 'articleComment'; comment: ArticleComment };
export function useAccountScreen() {
  const auth = useAuth();
  const community = useCommunity();
  const articles = useArticleActivity();
  const consultations = useExpertConsultation();
  const guestPhoto = useProfilePhotoDraft();
  const router = useRouter();
  const { showAlert } = useAlert();
  const { busy, run } = useAsyncAction();
  const [tab, setTab] = useState<AccountTab>('likes');
  const [name, setName] = useState('');
  const [editing, setEditing] = useState(false);
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  const providerName = auth.user ? extractProviderProfile(auth.user).name : null;
  const resolvedName = (auth.profile?.username && auth.profile.username !== '오블리주 회원')
    ? auth.profile.username
    : (providerName || auth.profile?.username || '');
  useEffect(() => {
    setEditing(false);
    setSelectedPost(null);
  }, [auth.user?.id]);
  useEffect(() => {
    if (!editing) setName(resolvedName);
  }, [resolvedName, editing]);
  const refresh = useCallback(async () => { await Promise.all([community.refresh(), articles.refresh()]); }, [community.refresh, articles.refresh]);
  const openAccountManagement = useCallback(() => router.push('/account-management'), [router]);
  const openConsultationSettings = useCallback(() => router.push('/(tabs)/consultation-settings'), [router]);
  const openArticle = useCallback((id: string, comments = false) => router.push({ pathname: '/(tabs)/article', params: { id, comments: comments ? '1' : undefined } }), [router]);
  const saveName = useCallback(async () => {
    if (!auth.user) return;
    if (!name.trim() || name.trim().length > 40) { showAlert({ title: '이름 확인', message: '이름을 1~40자로 입력해 주세요.' }); return; }
    const ok = await run(async () => { const profile = await updateProfile(auth.user!.id, { username: name.trim() }); auth.applyProfile(profile); await refresh(); }, '이름이 변경되었습니다.');
    if (ok) setEditing(false);
  }, [auth, name, run, showAlert, refresh]);
  const changePhoto = useCallback(() => run(async () => {
    if (!auth.user) return;
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new Error('프로필 사진을 선택하려면 사진 접근 권한을 허용해 주세요.');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
    if (result.canceled || !result.assets[0]) return;
    const oldUrl = auth.profile?.avatar_url ?? null;
    const url = await uploadAvatar(auth.user.id, result.assets[0].uri);
    let saved = false;
    try { const profile = await updateProfile(auth.user.id, { avatar_url: url }); saved = true; auth.applyProfile(profile); }
    finally { if (!saved) { try { await removeAvatar(url, auth.user.id); } catch { /* Preserve the original save error. */ } } }
    try { await removeAvatar(oldUrl, auth.user.id); } catch { /* New photo is saved; cleanup is separate. */ }
    await refresh();
  }), [auth, run, refresh]);
  const confirmDelete = useCallback((kind: 'post' | 'comment', id: string, isSample = false) => {
    showAlert({ title: kind === 'post' ? '게시글 삭제' : '댓글 삭제', message: kind === 'post' ? '이 글과 연결된 댓글이 함께 삭제됩니다. 삭제 후에는 되돌릴 수 없습니다.' : '이 댓글을 삭제할까요? 삭제 후에는 되돌릴 수 없습니다.', confirmLabel: '삭제', cancelLabel: '취소', destructive: true, onConfirm: () => { void run(() => community.removeContent(kind, id, isSample)); } });
  }, [showAlert, run, community.removeContent]);
  const confirmDeleteArticleComment = useCallback((comment: ArticleComment) => {
    showAlert({ title: '댓글 삭제', message: '뉴스·블로그에 작성한 이 댓글을 삭제할까요?', confirmLabel: '삭제', cancelLabel: '취소', destructive: true, onConfirm: () => { void run(() => articles.removeComment(comment)); } });
  }, [showAlert, run, articles.removeComment]);
  const logout = useCallback(() => showAlert({ title: '로그아웃', message: '현재 계정에서 로그아웃할까요? 계정 프로필·메시지·건강 기록 표시는 초기화되며, 기존 방문자 기록과 기기 내 서재·책갈피·즐겨찾기는 유지됩니다.', confirmLabel: '로그아웃', cancelLabel: '취소', onConfirm: () => { void run(auth.logout); } }), [auth.logout, run, showAlert]);
  const items = useMemo<AccountItem[]>(() => {
    if (!auth.user) return [];
    if (tab === 'comments') {
      const all: AccountItem[] = [...community.activity.ownComments.map(comment => ({ kind: 'comment' as const, comment })), ...articles.activity.ownComments.map(comment => ({ kind: 'articleComment' as const, comment }))];
      return all.sort((a, b) => ('comment' in b ? b.comment.created_at : '').localeCompare('comment' in a ? a.comment.created_at : ''));
    }
    if (tab === 'posts') return community.activity.ownPosts.map(post => ({ kind: 'post', post: { ...post, author: auth.profile ? { id: auth.profile.id, username: auth.profile.username, avatar_url: auth.profile.avatar_url } : post.author } }));
    const posts = tab === 'saved' ? community.activity.bookmarkedPosts : community.activity.likedPosts;
    const collection = tab === 'saved' ? articles.activity.savedArticles : articles.activity.likedArticles;
    const all: AccountItem[] = [...posts.map(post => ({ kind: 'post' as const, post })), ...collection.map(article => ({ kind: 'article' as const, article: articles.articles[article.id] ?? article }))];
    return all.sort((a, b) => ('article' in b ? b.article.created_at : 'post' in b ? b.post.created_at : '').localeCompare('article' in a ? a.article.created_at : 'post' in a ? a.post.created_at : ''));
  }, [auth.user, auth.profile, tab, community.activity, articles.activity, articles.articles]);
  const counts = { likes: community.activity.likedPosts.length + articles.activity.likedArticles.length, saved: community.activity.bookmarkedPosts.length + articles.activity.savedArticles.length, posts: community.activity.ownPosts.length, comments: community.activity.ownComments.length + articles.activity.ownComments.length };
  return { ...auth, ...community, guestPhoto, items, counts, loading: auth.loading || community.loading || Boolean(auth.user && articles.loading), refreshing: community.refreshing || articles.refreshing, error: [auth.error, community.error, articles.error].filter(Boolean).join('\n'), refresh, articleActivity: articles.activity, articlePendingKeys: articles.pendingKeys, openArticle, confirmDeleteArticleComment, consultationPreferences: consultations.preferences, openConsultationSettings, openAccountManagement, tab, setTab, name, setName, editing, setEditing, busy, saveName, changePhoto, confirmDelete, logout, selectedPost, setSelectedPost };
}
