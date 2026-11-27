import { useCallback, useEffect, useState } from 'react';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useAsyncAction } from '@/core/shell/hooks/useAsyncAction';
export function useNotificationsScreen() {
  const community = useCommunity();
  const { user } = useAuth();
  const { busy, run } = useAsyncAction();
  const [tab, setTab] = useState<'recent' | 'mine'>('recent');
  const [selectedPost, setSelectedPost] = useState<string | null>(null);
  useEffect(() => { setSelectedPost(null); setTab('recent'); }, [user?.id]);
  const readAll = useCallback(() => run(community.readNotifications), [run, community.readNotifications]);
  const items = tab === 'recent'
    ? [...community.posts.slice(0, 30).map(post => ({ id: `post-${post.id}`, postId: post.id, title: post.title, subtitle: `${post.author?.username ?? '회원'}님의 새 게시글`, date: post.created_at, icon: 'file-text' as const, unread: false })), ...community.recentComments.map(comment => ({ id: `comment-${comment.id}`, postId: comment.post_id, title: comment.body, subtitle: `${comment.author?.username ?? '회원'}님의 댓글 · ${comment.post?.title ?? '게시글'}`, date: comment.created_at, icon: 'message-circle' as const, unread: false }))].sort((a, b) => b.date.localeCompare(a.date))
    : community.activity.notifications.map(item => ({ id: item.id, postId: item.post_id, title: `${item.actor?.username ?? '회원'}님이 ${item.kind === 'comment' ? '댓글을 남겼습니다' : '좋아요를 눌렀습니다'}`, subtitle: item.post?.title ?? '내 게시글', date: item.created_at, icon: item.kind === 'comment' ? 'message-circle' as const : 'heart' as const, unread: !item.is_read }));
  return { ...community, user, tab, setTab, selectedPost, setSelectedPost, items, busy, readAll };
}
