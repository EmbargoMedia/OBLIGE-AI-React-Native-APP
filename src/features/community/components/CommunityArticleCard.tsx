import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { IconButton } from '@/shared/ui/Controls';
import { useArticleActions } from '@/features/community/hooks/useArticleActions';
import { ArticleEngagementBar } from '@/features/community/components/ArticleEngagementBar';
import { topicLabel } from '@/features/community/constants/community';
import type { CommunityArticle } from '@/features/community/services/listeningCommunityService';
import type { TranslatedFields } from '@/features/community/services/communityTranslationService';
interface CommunityArticleCardProps { article: CommunityArticle; translated?: TranslatedFields; onPress: () => void; onComments?: () => void; onShare: () => void; }
export const CommunityArticleCard = memo(function CommunityArticleCard({ article, translated, onPress, onComments, onShare }: CommunityArticleCardProps) {
  const engagement = useArticleActions(article);
  const current = engagement.article ?? article;
  return <View style={styles.card}><Pressable accessibilityRole="button" accessibilityLabel={translated?.title ?? article.title} onPress={onPress} style={({ pressed }) => [styles.main, pressed ? sharedStyles.pressed : null]}>{article.cover_url ? <Image source={{ uri: article.cover_url }} style={styles.image} contentFit="cover" transition={200}/> : null}<View style={styles.copy}><Text style={styles.eyebrow}>{article.article_kind === 'news' ? 'HEARING NEWS' : 'LIFE JOURNAL'} · {topicLabel(article.topic)}{article.is_sample ? ' · 샘플 블로그' : ''}</Text><Text style={styles.title} numberOfLines={3}>{translated?.title ?? article.title}</Text><Text style={sharedStyles.body} numberOfLines={2}>{translated?.summary ?? article.summary}</Text><Text style={sharedStyles.subtle}>{translated?.author ?? article.author_name}</Text></View></Pressable><View style={styles.engagement}><ArticleEngagementBar likeCount={current.like_count} commentCount={current.comment_count} liked={engagement.liked} saved={engagement.saved} busy={engagement.busy} disabled={engagement.disabled} onLike={engagement.like} onSave={engagement.save} onComments={onComments ?? onPress}/></View><View style={styles.footer}><Feather name="book-open" size={16} color={theme.colors.scoreAccent}/><Text style={styles.read}>기사 · 블로그 읽기</Text><IconButton icon="share-2" label="기사 공유" color={theme.colors.scoreAccent} onPress={onShare}/></View></View>;
});
const styles = StyleSheet.create({ engagement: { paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md }, card: { backgroundColor: theme.colors.scoreSurface, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, overflow: 'hidden', marginBottom: theme.spacing.md }, main: { gap: theme.spacing.sm }, image: { width: '100%', aspectRatio: 4 / 3 }, copy: { gap: theme.spacing.cardInset, padding: theme.spacing.md }, eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, fontWeight: '600', includeFontPadding: false, lineHeight: 20 }, title: { color: theme.colors.text, fontSize: theme.type.mediaTitle, lineHeight: 28, fontWeight: '600', includeFontPadding: false }, footer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.md, gap: theme.spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.footerBorder }, read: { flex: 1, color: theme.colors.subtle, fontSize: theme.type.caption, includeFontPadding: false } });
