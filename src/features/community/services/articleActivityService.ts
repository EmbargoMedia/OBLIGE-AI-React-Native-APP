import { getSupabaseClient } from '@/core/supabase/supabaseClient';
import { getMembers, type Member } from '@/features/community/services/communityService';
import type { CommunityArticle } from '@/features/community/services/listeningCommunityService';

export interface ArticleCounts { like_count: number; comment_count: number; }
export interface ArticleComment { id: string; article_id: string; user_id: string; body: string; created_at: string; author?: Member; article?: { id: string; title: string } | null; }
export interface ArticlePrivateActivity { likedIds: string[]; savedIds: string[]; likedArticles: CommunityArticle[]; savedArticles: CommunityArticle[]; ownComments: ArticleComment[]; }
export function emptyArticleActivity(): ArticlePrivateActivity { return { likedIds: [], savedIds: [], likedArticles: [], savedArticles: [], ownComments: [] }; }

export async function getArticleCounts(ids: string[]): Promise<Record<string, ArticleCounts>> {
  const unique = Array.from(new Set(ids));
  const counts: Record<string, ArticleCounts> = {};
  for (let offset = 0; offset < unique.length; offset += 100) {
    const { data, error } = await getSupabaseClient().rpc('get_community_article_counts', { article_ids: unique.slice(offset, offset + 100) });
    if (error) throw error;
    for (const row of (data ?? []) as { article_id: string; like_count: number | string; comment_count: number | string }[]) {
      counts[row.article_id] = { like_count: Number(row.like_count), comment_count: Number(row.comment_count) };
    }
  }
  return counts;
}
export async function withArticleCounts(articles: CommunityArticle[]): Promise<CommunityArticle[]> {
  if (!articles.length) return [];
  const counts = await getArticleCounts(articles.map(article => article.id));
  return articles.map(article => ({ ...article, ...counts[article.id] }));
}
async function getArticlesByIds(ids: string[]): Promise<CommunityArticle[]> {
  const articles: CommunityArticle[] = [];
  const unique = Array.from(new Set(ids));
  for (let offset = 0; offset < unique.length; offset += 100) {
    const { data, error } = await getSupabaseClient().from('community_articles').select('*').eq('is_published', true).in('id', unique.slice(offset, offset + 100));
    if (error) throw error;
    articles.push(...(data ?? []) as CommunityArticle[]);
  }
  return withArticleCounts(articles);
}
export async function getArticlePrivateActivity(userId: string): Promise<ArticlePrivateActivity> {
  const supabase = getSupabaseClient();
  const [likes, saved, comments] = await Promise.all([
    supabase.from('community_article_likes').select('article_id').eq('user_id', userId).order('created_at', { ascending: false }).limit(500),
    supabase.from('community_article_bookmarks').select('article_id').eq('user_id', userId).order('created_at', { ascending: false }).limit(500),
    supabase.from('community_article_comments').select('*,article:community_articles(id,title)').eq('user_id', userId).order('created_at', { ascending: false }).limit(200),
  ]);
  if (likes.error) throw likes.error;
  if (saved.error) throw saved.error;
  if (comments.error) throw comments.error;
  const likedIds = (likes.data ?? []).map(row => row.article_id as string);
  const savedIds = (saved.data ?? []).map(row => row.article_id as string);
  const collection = await getArticlesByIds([...likedIds, ...savedIds]);
  const byId = new Map(collection.map(article => [article.id, article]));
  return {
    likedIds, savedIds,
    likedArticles: likedIds.map(id => byId.get(id)).filter((article): article is CommunityArticle => Boolean(article)),
    savedArticles: savedIds.map(id => byId.get(id)).filter((article): article is CommunityArticle => Boolean(article)),
    ownComments: (comments.data ?? []) as unknown as ArticleComment[],
  };
}
export async function setArticleLiked(userId: string, articleId: string, liked: boolean): Promise<void> {
  const table = getSupabaseClient().from('community_article_likes');
  const { error } = liked
    ? await table.upsert({ user_id: userId, article_id: articleId }, { onConflict: 'user_id,article_id', ignoreDuplicates: true })
    : await table.delete().eq('user_id', userId).eq('article_id', articleId);
  if (error) throw error;
}
export async function setArticleSaved(userId: string, articleId: string, saved: boolean): Promise<void> {
  const table = getSupabaseClient().from('community_article_bookmarks');
  const { error } = saved
    ? await table.upsert({ user_id: userId, article_id: articleId }, { onConflict: 'user_id,article_id', ignoreDuplicates: true })
    : await table.delete().eq('user_id', userId).eq('article_id', articleId);
  if (error) throw error;
}
export interface ArticleCommentCursor { created_at: string; id: string; }
export async function getArticleCommentPage(articleId: string, cursor?: ArticleCommentCursor): Promise<{ comments: ArticleComment[]; hasMore: boolean }> {
  let query = getSupabaseClient().from('community_article_comments').select('*').eq('article_id', articleId);
  if (cursor) query = query.or(`created_at.lt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.lt.${cursor.id})`);
  const { data, error } = await query.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(51);
  if (error) throw error;
  const rows = (data ?? []) as ArticleComment[];
  const page = rows.slice(0, 50);
  const members = await getMembers(page.map(row => row.user_id));
  const authors = new Map(members.map(member => [member.id, member]));
  return { comments: page.map(row => ({ ...row, author: authors.get(row.user_id) })), hasMore: rows.length > 50 };
}
export async function createArticleComment(userId: string, articleId: string, body: string): Promise<ArticleComment> {
  const text = body.trim();
  if (!text || Array.from(text).length > 2000) throw new Error('댓글을 1~2,000자로 입력해 주세요.');
  const { data, error } = await getSupabaseClient().from('community_article_comments').insert({ user_id: userId, article_id: articleId, body: text }).select('*').single();
  if (error) throw error;
  const comment = data as ArticleComment;
  // Insertion succeeded: an author lookup failure must not encourage duplicate submissions.
  try { const members = await getMembers([userId]); return { ...comment, author: members[0] }; } catch { return comment; }
}
export async function deleteArticleComment(userId: string, commentId: string): Promise<void> {
  const { data, error } = await getSupabaseClient().from('community_article_comments').delete().eq('id', commentId).eq('user_id', userId).select('id');
  if (error) throw error;
  if (!data?.length) throw new Error('이미 삭제되었거나 삭제 권한이 없는 댓글입니다.');
}
