import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { Avatar } from '@/shared/ui/Avatar';
import { IconButton } from '@/shared/ui/Controls';
import { formatDate } from '@/features/community/services/communityService';
import type { ArticleComment } from '@/features/community/services/articleActivityService';
interface ArticleCommentCardProps { comment: ArticleComment; own: boolean; deleting: boolean; onDelete: () => void; }
export const ArticleCommentCard = memo(function ArticleCommentCard({ comment, own, deleting, onDelete }: ArticleCommentCardProps) {
  return <View style={styles.card}><View style={sharedStyles.row}><Avatar size={theme.layout.chatAvatarSize} name={comment.author?.username} uri={comment.author?.avatar_url}/><View style={sharedStyles.flexText}><Text style={styles.author}>{comment.author?.username ?? '오블리주 회원'}{own ? ' · 나' : ''}</Text><Text style={sharedStyles.subtle}>{formatDate(comment.created_at)}</Text></View>{own ? <IconButton icon="trash-2" label={deleting ? '댓글 삭제 중' : '내 댓글 삭제'} color={theme.colors.error} disabled={deleting} onPress={onDelete}/> : null}</View><Text style={sharedStyles.body}>{comment.body}</Text></View>;
});
const styles = StyleSheet.create({ card: { padding: theme.spacing.md, gap: theme.spacing.md, borderRadius: theme.radii.md, backgroundColor: theme.colors.scoreSurface, borderWidth: 1, borderColor: theme.colors.scoreBorder }, author: { color: theme.colors.text, fontSize: theme.type.body, fontWeight: '600', lineHeight: 26, includeFontPadding: false } });
