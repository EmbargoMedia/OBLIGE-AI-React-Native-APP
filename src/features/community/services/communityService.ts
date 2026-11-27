import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { professionalRoles, type CommunityFilters, type PostOptions, type ProfessionalRole } from '@/features/community/constants/community';
import { communityPostImageUrl, removeCommunityPostImage } from '@/features/community/services/communityPostMediaService';
import { normalizeCommunityHashtags, validateCommunityPost } from '@/features/community/services/communityComposeService';
export interface Member { id: string; username: string; avatar_url: string | null; professional_role?: 'none' | ProfessionalRole; professional_verified_at?: string | null; }
export interface Post { image_path?: string | null; image_url?: string; hashtags?: string[]; location_name?: string; id: string; user_id: string | null; is_sample?: boolean; author_name?: string; title: string; body: string; created_at: string; updated_at: string; author?: Member; country_code?: string; language_code?: string; topic?: string; post_kind?: string; target_role?: string; author_group?: string; like_count?: number; comment_count?: number; }
export function memberRole(member?: Member, group?: string): string { return member?.professional_verified_at && member.professional_role && member.professional_role !== 'none' ? member.professional_role : group === 'patient' ? 'patient' : 'general'; }
export interface Comment { id: string; user_id: string; post_id: string; sample_post_id?: string; is_sample?: boolean; body: string; created_at: string; author?: Member; post?: { id: string; title: string } | null; }
interface SampleCommentRow { id: string; user_id: string; sample_post_id: string; body: string; created_at: string; post?: { id: string; title: string } | null; }
function sampleToComment(row: SampleCommentRow): Comment { return { ...row, post_id: row.sample_post_id, is_sample: true }; }
export interface ActivityNotification { id: string; actor_id: string; post_id: string; comment_id: string | null; kind: 'comment' | 'like'; is_read: boolean; created_at: string; actor?: Member; post?: { id: string; title: string }; }
export interface DirectMessage { id: string; sender_id: string; recipient_id: string; body: string; is_read: boolean; created_at: string; }
export interface PrivateActivity { ownPosts: Post[]; ownComments: Comment[]; likedPosts: Post[]; likedIds: string[]; bookmarkedPosts: Post[]; bookmarkedIds: string[]; notifications: ActivityNotification[]; messages: DirectMessage[]; unreadMessages: number; members: Member[]; }
export function emptyPrivateActivity(): PrivateActivity { return { ownPosts: [], ownComments: [], likedPosts: [], likedIds: [], bookmarkedPosts: [], bookmarkedIds: [], notifications: [], messages: [], unreadMessages: 0, members: [] }; }
export async function getMembers(ids?: string[]): Promise<Member[]> {
  if (ids && !ids.length) return [];
  let query = getSupabaseClient().from('community_members').select('id,username,avatar_url,professional_role,professional_verified_at');
  query = ids ? query.in('id', Array.from(new Set(ids))) : query.order('username').limit(100);
  const { data, error } = await query;
  if (error) throw error;
  return data ?? [];
}
async function withAuthors<T extends { user_id: string | null }>(items: T[]): Promise<(T & { author?: Member })[]> {
  const members = await getMembers(items.map(item => item.user_id).filter((id): id is string => Boolean(id)));
  const byId = new Map(members.map(member => [member.id, member]));
  return items.map(item => ({ ...item, author: item.user_id ? byId.get(item.user_id) : undefined }));
}
interface SamplePostRow { id: string; title: string; body: string; author_name: string; cover_url?: string | null; created_at: string; updated_at: string; country_code: string; language_code: string; topic: string; post_kind: string; target_role: string; author_group: string; }
function sampleToPost(row: SamplePostRow): Post { return { ...row, user_id: null, is_sample: true, image_url: row.cover_url?.trim() || undefined }; }
async function getSamplePosts(search: string, filters: CommunityFilters): Promise<Post[]> {
  if ((filters.kind && !['all', 'discussion'].includes(filters.kind)) || (filters.role && !['all', 'general'].includes(filters.role))) return [];
  let query = getSupabaseClient().from('community_sample_posts').select('*').eq('is_published', true);
  if (filters.country && filters.country !== 'all') query = query.eq('country_code', filters.country);
  if (filters.topic && filters.topic !== 'all') query = query.eq('topic', filters.topic);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  const term = search.trim().toLocaleLowerCase();
  return withCounts(((data ?? []) as SamplePostRow[]).filter(row => !term || row.title.toLocaleLowerCase().includes(term) || row.body.toLocaleLowerCase().includes(term)).map(sampleToPost));
}
async function withCounts(items: Post[]): Promise<Post[]> {
  if (!items.length) return [];
  const counts = new Map<string, { like_count: number; comment_count: number }>();
  await Promise.all([false, true].map(async isSample => {
    const ids = items.filter(item => Boolean(item.is_sample) === isSample).map(item => item.id);
    for (let offset = 0; offset < ids.length; offset += 100) {
      const { data, error } = await getSupabaseClient().rpc(isSample ? 'get_community_sample_post_counts' : 'get_community_post_counts', { post_ids: ids.slice(offset, offset + 100) });
      if (error) throw error;
      for (const row of (data ?? []) as { post_id: string; like_count: number; comment_count: number }[]) counts.set(row.post_id, row);
    }
  }));
  return items.map(item => { const count = counts.get(item.id); return { ...item, image_url: item.is_sample ? item.image_url : communityPostImageUrl(item.image_path), like_count: Number(count?.like_count ?? 0), comment_count: Number(count?.comment_count ?? 0) }; });
}
async function getPostsByIds(ids: string[]): Promise<Post[]> {
  if (!ids.length) return [];
  const supabase = getSupabaseClient();
  const uniqueIds = Array.from(new Set(ids));
  const [members, samples] = await Promise.all([
    supabase.from('community_posts').select('*').in('id', uniqueIds).limit(500),
    supabase.from('community_sample_posts').select('*').in('id', uniqueIds).eq('is_published', true).limit(500),
  ]);
  if (members.error) throw members.error;
  if (samples.error) throw samples.error;
  const hydrated = await withCounts(await withAuthors([...(members.data ?? []) as Post[], ...((samples.data ?? []) as SamplePostRow[]).map(sampleToPost)]));
  const byId = new Map(hydrated.map(post => [post.id, post]));
  return ids.map(id => byId.get(id)).filter((post): post is Post => Boolean(post));
}
export async function getPosts(search = '', filters: CommunityFilters = {}): Promise<Post[]> {
  const [posts, samples] = await Promise.all([getMemberPosts(search, filters), getSamplePosts(search, filters)]);
  return [...posts, ...samples].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 100);
}
async function getMemberPosts(search = '', filters: CommunityFilters = {}): Promise<Post[]> {
  const supabase = getSupabaseClient();
  let professionalIds: string[] = [];
  if (filters.role && filters.role !== 'all') {
    const { data, error } = await supabase.from('community_members').select('id,professional_role').not('professional_verified_at', 'is', null).neq('professional_role', 'none');
    if (error) throw error;
    professionalIds = (data ?? []).filter(item => professionalRoles.some(role => role === filters.role) ? item.professional_role === filters.role : true).map(item => item.id);
    if (professionalRoles.some(role => role === filters.role) && !professionalIds.length) return [];
  }
  const makeQuery = () => {
    let query = supabase.from('community_posts').select('*');
    if (filters.country && filters.country !== 'all') query = query.eq('country_code', filters.country);
    if (filters.topic && filters.topic !== 'all') query = query.eq('topic', filters.topic);
    if (filters.kind && filters.kind !== 'all') query = query.eq('post_kind', filters.kind);
    if (professionalRoles.some(role => role === filters.role)) query = query.in('user_id', professionalIds);
    if (filters.role === 'patient' || filters.role === 'general') {
      query = query.eq('author_group', filters.role);
      if (professionalIds.length) query = query.not('user_id', 'in', `(${professionalIds.join(',')})`);
    }
    return query;
  };
  if (search.trim()) {
    const pattern = `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`;
    const [titles, bodies] = await Promise.all([
      makeQuery().ilike('title', pattern).order('created_at', { ascending: false }).limit(50),
      makeQuery().ilike('body', pattern).order('created_at', { ascending: false }).limit(50),
    ]);
    if (titles.error) throw titles.error;
    if (bodies.error) throw bodies.error;
    const result = Array.from(new Map([...(titles.data ?? []), ...(bodies.data ?? [])].map(item => [item.id, item as Post])).values()).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return withCounts(await withAuthors(result.slice(0, 100)));
  }
  const { data, error } = await makeQuery().order('created_at', { ascending: false }).limit(100);
  if (error) throw error;
  return withCounts(await withAuthors((data ?? []) as Post[]));
}
export async function getRecentComments(): Promise<Comment[]> {
  const supabase = getSupabaseClient();
  const [members, samples] = await Promise.all([
    supabase.from('community_comments').select('*,post:community_posts(id,title)').order('created_at', { ascending: false }).limit(30),
    supabase.from('community_sample_comments').select('*,post:community_sample_posts(id,title)').order('created_at', { ascending: false }).limit(30),
  ]);
  if (members.error) throw members.error;
  if (samples.error) throw samples.error;
  const combined = [...(members.data ?? []) as unknown as Comment[], ...((samples.data ?? []) as unknown as SampleCommentRow[]).map(sampleToComment)];
  return withAuthors(combined.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 30));
}
export async function getPost(id: string): Promise<Post | null> {
  const { data, error } = await getSupabaseClient().from('community_posts').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  if (data) return (await withCounts(await withAuthors([data as Post])))[0];
  const sample = await getSupabaseClient().from('community_sample_posts').select('*').eq('id', id).eq('is_published', true).maybeSingle();
  if (sample.error) throw sample.error;
  return sample.data ? (await withCounts([sampleToPost(sample.data as SamplePostRow)]))[0] : null;
}
export async function getComments(postId: string, isSample = false): Promise<Comment[]> {
  const { data, error } = await getSupabaseClient().from(isSample ? 'community_sample_comments' : 'community_comments').select('*').eq(isSample ? 'sample_post_id' : 'post_id', postId).order('created_at').limit(200);
  if (error) throw error;
  const comments = isSample ? ((data ?? []) as SampleCommentRow[]).map(sampleToComment) : (data ?? []) as Comment[];
  return withAuthors(comments);
}
export async function getPrivateActivity(userId: string): Promise<PrivateActivity> {
  const supabase = getSupabaseClient();
  const responses = await Promise.all([
    supabase.from('community_posts').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
    supabase.from('community_comments').select('*,post:community_posts(id,title)').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
    supabase.from('community_likes').select('post_id').eq('user_id', userId).order('created_at', { ascending: false }).limit(200),
    supabase.from('activity_notifications').select('*,post:community_posts(id,title)').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
    supabase.from('direct_messages').select('*').or(`sender_id.eq.${userId},recipient_id.eq.${userId}`).order('created_at', { ascending: false }).limit(200),
    supabase.from('direct_messages').select('id', { count: 'exact', head: true }).eq('recipient_id', userId).eq('is_read', false),
    supabase.from('community_sample_comments').select('*,post:community_sample_posts(id,title)').eq('user_id', userId).order('created_at', { ascending: false }).limit(100),
    supabase.from('community_sample_likes').select('sample_post_id').eq('user_id', userId).order('created_at', { ascending: false }).limit(200),
    supabase.from('community_bookmarks').select('post_id,sample_post_id').eq('user_id', userId).order('created_at', { ascending: false }).limit(200),
  ]);
  for (const response of responses) if (response.error) throw response.error;
  const likedIds = Array.from(new Set([
    ...((responses[2].data ?? []) as unknown as { post_id: string }[]).map(item => item.post_id),
    ...((responses[7].data ?? []) as unknown as { sample_post_id: string }[]).map(item => item.sample_post_id),
  ]));
  const bookmarkedIds = ((responses[8].data ?? []) as unknown as { post_id: string | null; sample_post_id: string | null }[]).map(item => item.post_id ?? item.sample_post_id).filter((id): id is string => Boolean(id));
  const collection = await getPostsByIds(Array.from(new Set([...likedIds, ...bookmarkedIds])));
  const byPostId = new Map(collection.map(post => [post.id, post]));
  const likedPosts = likedIds.map(id => byPostId.get(id)).filter((post): post is Post => Boolean(post));
  const bookmarkedPosts = bookmarkedIds.map(id => byPostId.get(id)).filter((post): post is Post => Boolean(post));
  const messages = (responses[4].data ?? []) as unknown as DirectMessage[];
  const notices = (responses[3].data ?? []) as unknown as ActivityNotification[];
  const ownComments = [...(responses[1].data ?? []) as unknown as Comment[], ...((responses[6].data ?? []) as unknown as SampleCommentRow[]).map(sampleToComment)].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const allMembers = await getMembers();
  const required = [...likedPosts.map(item => item.user_id), ...messages.flatMap(item => [item.sender_id, item.recipient_id]), ...notices.map(item => item.actor_id)].filter((id): id is string => Boolean(id));
  const additionalMembers = await getMembers(required);
  const members = Array.from(new Map([...allMembers, ...additionalMembers].map(member => [member.id, member])).values());
  const byId = new Map(members.map(member => [member.id, member]));
  return {
    ownPosts: await withCounts(((responses[0].data ?? []) as unknown as Post[]).map(post => ({ ...post, image_url: communityPostImageUrl(post.image_path), author: byId.get(userId) }))), ownComments,
    likedPosts, likedIds, bookmarkedPosts, bookmarkedIds,
    notifications: notices.map(item => ({ ...item, actor: byId.get(item.actor_id) })), messages,
    unreadMessages: responses[5].count ?? 0, members,
  };
}
export async function createPost(userId: string, title: string, body: string, options?: PostOptions): Promise<Post> {
  const source: PostOptions = options ?? { country_code: 'WORLD', language_code: 'ko', topic: 'other', post_kind: 'discussion', target_role: 'everyone', author_group: 'general' };
  const fields: PostOptions = {
    country_code: source.country_code, language_code: source.language_code,
    topic: source.topic, post_kind: source.post_kind,
    target_role: source.post_kind === 'question' ? source.target_role : 'everyone',
    author_group: source.author_group, image_path: source.image_path ?? null,
    hashtags: normalizeCommunityHashtags((source.hashtags ?? []).join(' ')),
    location_name: (source.location_name ?? '').trim(),
  };
  validateCommunityPost(title, body, fields);
  const { data, error } = await getSupabaseClient().from('community_posts').insert({ ...fields, user_id: userId, title: title.trim(), body: body.trim() }).select('*').single();
  if (error) throw error;
  return { ...data, image_url: communityPostImageUrl(data.image_path), like_count: 0, comment_count: 0 };
}
export async function createComment(userId: string, postId: string, body: string, isSample = false): Promise<Comment> {
  const text = body.trim();
  if (!text || text.length > 2000) throw new Error('댓글을 1~2,000자로 입력해 주세요.');
  const target = isSample ? { sample_post_id: postId } : { post_id: postId };
  const { data, error } = await getSupabaseClient().from(isSample ? 'community_sample_comments' : 'community_comments').insert({ user_id: userId, ...target, body: text }).select('*').single();
  if (error) throw error;
  const comment = isSample ? sampleToComment(data as SampleCommentRow) : data as Comment;
  // The comment is already saved; public author hydration must not misreport a save failure.
  try { return (await withAuthors([comment]))[0]; } catch { return comment; }
}
export async function deleteContent(kind: 'post' | 'comment', id: string, userId: string, isSample = false): Promise<void> {
  if (kind === 'post' && isSample) throw new Error('샘플 이야기는 운영자만 관리할 수 있습니다.');
  const table = kind === 'post' ? 'community_posts' : isSample ? 'community_sample_comments' : 'community_comments';
  const { data, error } = await getSupabaseClient().from(table).delete().eq('id', id).eq('user_id', userId).select(kind === 'post' ? 'id,image_path' : 'id');
  if (error) throw error;
  if (!data?.length) throw new Error('이미 삭제되었거나 삭제 권한이 없는 콘텐츠입니다.');
  const row = data[0] as unknown as { image_path?: string | null };
  if (kind === 'post' && row.image_path) {
    try { await removeCommunityPostImage(row.image_path, userId); }
    catch { console.warn('게시글은 삭제되었으나 첨부 이미지 정리를 완료하지 못했습니다.'); }
  }
}
export async function setPostLiked(userId: string, postId: string, liked: boolean, isSample = false): Promise<void> {
  const column = isSample ? 'sample_post_id' : 'post_id';
  const query = getSupabaseClient().from(isSample ? 'community_sample_likes' : 'community_likes');
  const { error } = liked ? await query.upsert({ user_id: userId, [column]: postId }, { onConflict: `user_id,${column}`, ignoreDuplicates: true }) : await query.delete().eq('user_id', userId).eq(column, postId);
  if (error) throw error;
}
export async function setPostBookmarked(userId: string, postId: string, saved: boolean, isSample = false): Promise<void> {
  const column = isSample ? 'sample_post_id' : 'post_id';
  const query = getSupabaseClient().from('community_bookmarks');
  const { error } = saved ? await query.upsert({ user_id: userId, post_id: isSample ? null : postId, sample_post_id: isSample ? postId : null }, { onConflict: `user_id,${column}`, ignoreDuplicates: true }) : await query.delete().eq('user_id', userId).eq(column, postId);
  if (error) throw error;
}
export async function markNotificationsRead(userId: string): Promise<void> {
  const { error } = await getSupabaseClient().from('activity_notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
  if (error) throw error;
}
export async function sendMessage(senderId: string, recipientId: string, body: string): Promise<DirectMessage> {
  if (senderId === recipientId) throw new Error('다른 회원을 선택해 주세요.');
  const { data, error } = await getSupabaseClient().from('direct_messages').insert({ sender_id: senderId, recipient_id: recipientId, body: body.trim() }).select('*').single();
  if (error) throw error;
  return data;
}
export async function markMessagesRead(userId: string, senderId: string): Promise<void> {
  const { error } = await getSupabaseClient().from('direct_messages').update({ is_read: true }).eq('recipient_id', userId).eq('sender_id', senderId).eq('is_read', false);
  if (error) throw error;
}
export function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}
