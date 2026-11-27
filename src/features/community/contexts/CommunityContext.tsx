import React, { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { getSupabaseClient, getErrorMessage } from '@/core/supabase/supabaseClient';
import { getPosts, getPost, getRecentComments, getPrivateActivity, emptyPrivateActivity, createPost, createComment, deleteContent, setPostLiked, setPostBookmarked, markNotificationsRead, sendMessage, markMessagesRead, type Post, type Comment, type PrivateActivity } from '@/features/community/services/communityService';
import type { PostOptions } from '@/features/community/constants/community';
import { getOwnReportKeys, submitPostReport, reportTargetKey, type ReportTarget, type ReportReason } from '@/features/community/services/communityReportService';
interface CommunityValue { reportedKeys: string[]; reportPost: (target: ReportTarget, reason: ReportReason, details: string) => Promise<{ alreadyReported: boolean }>; posts: Post[]; recentComments: Comment[]; activity: PrivateActivity; loading: boolean; refreshing: boolean; error: string; refresh: () => Promise<void>; addPost: (title: string, body: string, options?: PostOptions) => Promise<Post>; addComment: (postId: string, body: string, isSample?: boolean) => Promise<Comment>; removeContent: (kind: 'post' | 'comment', id: string, isSample?: boolean) => Promise<void>; toggleLike: (postId: string, isSample?: boolean) => Promise<void>; toggleBookmark: (postId: string, isSample?: boolean) => Promise<void>; readNotifications: () => Promise<void>; sendChat: (recipientId: string, body: string) => Promise<void>; readChat: (senderId: string) => Promise<void>; }
export const CommunityContext = createContext<CommunityValue | undefined>(undefined);
export function CommunityProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id;
  const [posts, setPosts] = useState<Post[]>([]);
  const [reportedKeys, setReportedKeys] = useState<string[]>([]);
  const [recentComments, setRecentComments] = useState<Comment[]>([]);
  const [activity, setActivity] = useState<PrivateActivity>(emptyPrivateActivity);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const revision = useRef(0);
  const currentId = useRef(userId); currentId.current = userId;
  const locks = useRef(new Set<string>());
  const refresh = useCallback(async () => {
    const request = ++revision.current;
    setRefreshing(true);
    try {
      const [nextPosts, comments, privateData, reports] = await Promise.all([getPosts(), getRecentComments(), userId ? getPrivateActivity(userId) : Promise.resolve(emptyPrivateActivity()), userId ? getOwnReportKeys(userId) : Promise.resolve([] as string[])]);
      if (request !== revision.current || currentId.current !== userId) return;
      setPosts(nextPosts); setRecentComments(comments); setActivity(privateData); setReportedKeys(reports); setError('');
    } catch (reason) { if (request === revision.current) setError(getErrorMessage(reason)); }
    finally { if (request === revision.current) { setRefreshing(false); setLoading(false); } }
  }, [userId]);
  useEffect(() => {
    if (authLoading) return;
    ++revision.current; setActivity(emptyPrivateActivity()); setPosts([]); setRecentComments([]); setReportedKeys([]); setError(''); setLoading(true); locks.current.clear(); void refresh();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const schedule = () => {
      if (currentId.current !== userId) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; if (currentId.current === userId) void refresh(); }, 180);
    };
    const appState = AppState.addEventListener('change', state => { if (state === 'active') schedule(); });
    // Polling complements realtime for offline recovery and missed delete payloads.
    const poll = setInterval(() => { if (currentId.current === userId) void refresh(); }, 30000);
    try {
      const supabase = getSupabaseClient();
      const channel = supabase.channel(`oblige-activity-${userId ?? 'public'}`);
      for (const table of ['community_posts', 'community_comments', 'community_sample_posts', 'community_sample_comments']) {
        for (const event of ['INSERT', 'UPDATE', 'DELETE'] as const) channel.on('postgres_changes', { event, schema: 'public', table }, schedule);
      }
      if (userId) {
        for (const [table, column] of [['community_likes', 'user_id'], ['community_sample_likes', 'user_id'], ['community_bookmarks', 'user_id'], ['activity_notifications', 'user_id'], ['direct_messages', 'recipient_id']] as const) {
          for (const event of ['INSERT', 'UPDATE', 'DELETE'] as const) channel.on('postgres_changes', { event, schema: 'public', table, filter: `${column}=eq.${userId}` }, schedule);
        }
        channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: `sender_id=eq.${userId}` }, schedule);
      }
      channel.subscribe();
      return () => { ++revision.current; if (timer) clearTimeout(timer); clearInterval(poll); appState.remove(); void supabase.removeChannel(channel); };
    } catch { return () => { ++revision.current; if (timer) clearTimeout(timer); clearInterval(poll); appState.remove(); }; }
  }, [authLoading, userId, refresh]);
  const requireUser = useCallback(() => { if (!userId) throw new Error('마이에서 계정 연결 상태를 확인한 뒤 이용해 주세요.'); return userId; }, [userId]);
  const reportPost = useCallback(async (target: ReportTarget, reason: ReportReason, details: string) => {
    const id = requireUser(); const key = reportTargetKey(target);
    if (reportedKeys.includes(key)) return { alreadyReported: true };
    const lock = `report-${key}`;
    if (locks.current.has(lock)) throw new Error('신고를 접수 중입니다. 잠시 기다려 주세요.');
    locks.current.add(lock);
    try {
      const result = await submitPostReport(id, target, reason, details);
      if (currentId.current === id) {
        // Invalidate an older refresh so it cannot erase the immediate report state.
        ++revision.current; setRefreshing(false); setLoading(false);
        setReportedKeys(previous => Array.from(new Set([...previous, key])));
      }
      return result;
    } finally { locks.current.delete(lock); }
  }, [requireUser, reportedKeys]);
  const addPost = useCallback(async (title: string, body: string, options?: PostOptions) => {
    const id = requireUser(); const post = await createPost(id, title, body, options);
    if (currentId.current === id) {
      // Invalidate a refresh started before insertion so the new post stays visible across pages.
      ++revision.current; setRefreshing(false); setLoading(false);
      setPosts(previous => [post, ...previous.filter(item => item.id !== post.id)]);
      setActivity(previous => ({ ...previous, ownPosts: [post, ...previous.ownPosts.filter(item => item.id !== post.id)] }));
      void refresh();
    }
    return post;
  }, [requireUser, refresh]);
  const addComment = useCallback(async (postId: string, body: string, isSample?: boolean) => {
    const id = requireUser(); const key = `comment-${id}-${postId}`;
    if (locks.current.has(key)) throw new Error('댓글을 등록 중입니다. 잠시 기다려 주세요.');
    locks.current.add(key);
    try {
      const post = posts.find(item => item.id === postId) ?? await getPost(postId);
      if (!post) throw new Error('댓글을 남길 게시글을 찾을 수 없습니다.');
      if (currentId.current !== id) throw new Error('계정 연결 상태가 변경되었습니다. 다시 시도해 주세요.');
      const saved = await createComment(id, postId, body, Boolean(post.is_sample ?? isSample));
      const comment: Comment = { ...saved, post: { id: post.id, title: post.title } };
      if (currentId.current === id) {
        ++revision.current; setRefreshing(false); setLoading(false);
        const increment = (item: Post) => item.id === postId ? { ...item, comment_count: (item.comment_count ?? 0) + 1 } : item;
        setPosts(previous => previous.map(increment));
        setRecentComments(previous => [comment, ...previous.filter(item => item.id !== comment.id)]);
        setActivity(previous => ({ ...previous, ownComments: [comment, ...previous.ownComments.filter(item => item.id !== comment.id)], ownPosts: previous.ownPosts.map(increment), likedPosts: previous.likedPosts.map(increment), bookmarkedPosts: previous.bookmarkedPosts.map(increment) }));
        void refresh();
      }
      return comment;
    } finally { locks.current.delete(key); }
  }, [requireUser, posts, refresh]);
  const removeContent = useCallback(async (kind: 'post' | 'comment', contentId: string, isSample?: boolean) => {
    const id = requireUser();
    const comment = activity.ownComments.find(item => item.id === contentId) ?? recentComments.find(item => item.id === contentId);
    await deleteContent(kind, contentId, id, Boolean(isSample ?? (kind === 'comment' ? comment?.is_sample : posts.find(item => item.id === contentId)?.is_sample)));
    if (currentId.current !== id) return;
    ++revision.current; setRefreshing(false); setLoading(false);
    const update = (item: Post) => kind === 'comment' && item.id === comment?.post_id ? { ...item, comment_count: Math.max(0, (item.comment_count ?? 0) - 1) } : item;
    setPosts(previous => (kind === 'post' ? previous.filter(item => item.id !== contentId) : previous).map(update));
    setRecentComments(previous => previous.filter(item => kind === 'post' ? item.post_id !== contentId : item.id !== contentId));
    setActivity(previous => ({ ...previous,
      ownPosts: (kind === 'post' ? previous.ownPosts.filter(item => item.id !== contentId) : previous.ownPosts).map(update),
      likedPosts: (kind === 'post' ? previous.likedPosts.filter(item => item.id !== contentId) : previous.likedPosts).map(update),
      bookmarkedPosts: (kind === 'post' ? previous.bookmarkedPosts.filter(item => item.id !== contentId) : previous.bookmarkedPosts).map(update),
      bookmarkedIds: kind === 'post' ? previous.bookmarkedIds.filter(item => item !== contentId) : previous.bookmarkedIds,
      likedIds: kind === 'post' ? previous.likedIds.filter(item => item !== contentId) : previous.likedIds,
      ownComments: previous.ownComments.filter(item => kind === 'post' ? item.post_id !== contentId : item.id !== contentId),
      notifications: previous.notifications.filter(item => kind === 'post' ? item.post_id !== contentId : item.comment_id !== contentId),
    })); void refresh();
  }, [requireUser, activity.ownComments, recentComments, posts, refresh]);
  const toggleLike = useCallback(async (postId: string, isSample?: boolean) => {
    const id = requireUser(); const key = `like-${id}-${postId}`;
    if (locks.current.has(key)) return;
    locks.current.add(key);
    try {
      const post = posts.find(item => item.id === postId) ?? activity.likedPosts.find(item => item.id === postId) ?? activity.bookmarkedPosts.find(item => item.id === postId) ?? await getPost(postId);
      if (!post) throw new Error('좋아요할 게시글을 찾을 수 없습니다.');
      if (currentId.current !== id) throw new Error('계정 연결 상태가 변경되었습니다. 다시 시도해 주세요.');
      const liked = !activity.likedIds.includes(postId);
      await setPostLiked(id, postId, liked, Boolean(post.is_sample ?? isSample));
      if (currentId.current !== id) return;
      ++revision.current; setRefreshing(false); setLoading(false);
      const update = (item: Post) => item.id === postId ? { ...item, like_count: Math.max(0, (item.like_count ?? 0) + (liked ? 1 : -1)) } : item;
      setPosts(previous => previous.map(update));
      setActivity(previous => ({ ...previous,
        likedIds: liked ? Array.from(new Set([...previous.likedIds, postId])) : previous.likedIds.filter(item => item !== postId),
        likedPosts: liked ? [update(post), ...previous.likedPosts.filter(item => item.id !== postId)] : previous.likedPosts.filter(item => item.id !== postId),
        ownPosts: previous.ownPosts.map(update), bookmarkedPosts: previous.bookmarkedPosts.map(update),
      }));
      void refresh();
    } finally { locks.current.delete(key); }
  }, [requireUser, activity.likedIds, activity.likedPosts, activity.bookmarkedPosts, posts, refresh]);
  const toggleBookmark = useCallback(async (postId: string, isSample?: boolean) => {
    const id = requireUser(); const key = `bookmark-${id}-${postId}`;
    if (locks.current.has(key)) return;
    locks.current.add(key);
    try {
      const post = posts.find(item => item.id === postId) ?? activity.bookmarkedPosts.find(item => item.id === postId) ?? activity.likedPosts.find(item => item.id === postId) ?? await getPost(postId);
      if (!post) throw new Error('저장할 게시글을 찾을 수 없습니다.');
      if (currentId.current !== id) throw new Error('계정 연결 상태가 변경되었습니다. 다시 시도해 주세요.');
      const saved = !activity.bookmarkedIds.includes(postId);
      await setPostBookmarked(id, postId, saved, Boolean(post.is_sample ?? isSample));
      if (currentId.current !== id) return;
      ++revision.current; setRefreshing(false); setLoading(false);
      setActivity(previous => ({ ...previous,
        bookmarkedIds: saved ? Array.from(new Set([...previous.bookmarkedIds, postId])) : previous.bookmarkedIds.filter(item => item !== postId),
        bookmarkedPosts: saved ? [post, ...previous.bookmarkedPosts.filter(item => item.id !== postId)] : previous.bookmarkedPosts.filter(item => item.id !== postId),
      }));
      void refresh();
    } finally { locks.current.delete(key); }
  }, [requireUser, activity.bookmarkedIds, activity.bookmarkedPosts, activity.likedPosts, posts, refresh]);
  const readNotifications = useCallback(async () => {
    const id = requireUser(); await markNotificationsRead(id);
    if (currentId.current === id) setActivity(previous => ({ ...previous, notifications: previous.notifications.map(item => ({ ...item, is_read: true })) }));
  }, [requireUser]);
  const sendChat = useCallback(async (recipientId: string, body: string) => {
    const id = requireUser(); const message = await sendMessage(id, recipientId, body);
    if (currentId.current === id) { setActivity(previous => ({ ...previous, messages: [message, ...previous.messages.filter(item => item.id !== message.id)] })); void refresh(); }
  }, [requireUser, refresh]);
  const readChat = useCallback(async (senderId: string) => {
    const id = requireUser(); await markMessagesRead(id, senderId);
    if (currentId.current === id) {
      setActivity(previous => { const count = previous.messages.filter(item => item.sender_id === senderId && item.recipient_id === id && !item.is_read).length; return { ...previous, unreadMessages: Math.max(0, previous.unreadMessages - count), messages: previous.messages.map(item => item.sender_id === senderId && item.recipient_id === id ? { ...item, is_read: true } : item) }; });
      void refresh();
    }
  }, [requireUser, refresh]);
  return <CommunityContext.Provider value={{ reportedKeys, reportPost, posts, recentComments, activity, loading, refreshing, error, refresh, addPost, addComment, removeContent, toggleLike, toggleBookmark, readNotifications, sendChat, readChat }}>{children}</CommunityContext.Provider>;
}
