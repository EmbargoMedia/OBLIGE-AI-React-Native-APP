import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { Avatar } from '@/shared/ui/Avatar';
import { IconButton } from '@/shared/ui/Controls';
import { CommunityPostMeta } from '@/features/community/components/CommunityPostMeta';
import { CommunityPostAttachments } from '@/features/community/components/CommunityPostAttachments';
import { formatDate, type Post } from '@/features/community/services/communityService';
import type { TranslatedFields } from '@/features/community/services/communityTranslationService';
interface PostCardProps {
  post: Post; onPress: () => void; liked?: boolean; saved?: boolean;
  onDelete?: () => void; onUnlike?: () => void; onLike?: () => void; onSave?: () => void;
  onShare?: () => void; onReport?: () => void; reported?: boolean; disabled?: boolean;
  countryName?: string; translated?: TranslatedFields;
}
export const PostCard = memo(function PostCard({ post, onPress, liked = false, saved = false, onDelete, onUnlike, onLike, onSave, onShare, onReport, reported = false, disabled = false, countryName, translated }: PostCardProps) {
  return <View style={styles.wrap}>
    <Pressable accessibilityRole="button" accessibilityLabel={`게시글 ${translated?.title ?? post.title}`} onPress={onPress} style={({ pressed }) => [styles.card, pressed ? styles.pressed : null]}>
      <CommunityPostMeta post={post} countryName={countryName}/>
      <Text style={styles.title} numberOfLines={3}>{translated?.title ?? post.title}</Text>
      <Text style={sharedStyles.body} numberOfLines={2}>{translated?.body ?? post.body}</Text>
      <CommunityPostAttachments imageUrl={post.image_url} hashtags={post.hashtags} illustrative={Boolean(post.is_sample)}/>
      <View style={sharedStyles.row}><Avatar uri={post.author?.avatar_url} name={post.author?.username ?? post.author_name} size={32}/><Text style={[sharedStyles.subtle, styles.author]} numberOfLines={1}>{translated?.author ?? post.author?.username ?? post.author_name ?? '오블리주 회원'}</Text><Text style={styles.date}>{formatDate(post.created_at)}</Text></View>
    </Pressable>
    <View style={styles.actions}>
      <View style={styles.engagement}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${liked ? '좋아요 취소' : '좋아요'} · ${post.like_count ?? 0}개`} accessibilityState={{ selected: liked, disabled }} disabled={disabled} onPress={onLike ?? onUnlike ?? onPress} style={({ pressed }) => [styles.count, liked ? styles.selected : null, pressed ? sharedStyles.pressed : null, disabled ? styles.disabled : null]}><Feather name="heart" size={18} color={liked ? theme.colors.primaryLight : theme.colors.scoreAccent}/><Text style={[styles.countText, liked ? styles.likedText : null]}>{post.like_count ?? 0}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`댓글 ${post.comment_count ?? 0}개 보기`} onPress={onPress} style={({ pressed }) => [styles.count, pressed ? sharedStyles.pressed : null]}><Feather name="message-circle" size={18} color={theme.colors.scoreAccent}/><Text style={styles.countText}>{post.comment_count ?? 0}</Text></Pressable>
      </View>
      <View style={styles.spacer}/>
      <View style={styles.tools}>
        {onSave ? <Pressable accessibilityRole="button" accessibilityLabel={saved ? '저장 취소' : '이야기 저장하기'} accessibilityState={{ selected: saved, disabled }} disabled={disabled} onPress={onSave} style={({ pressed }) => [styles.save, saved ? styles.selected : null, pressed ? sharedStyles.pressed : null, disabled ? styles.disabled : null]}><Feather name="bookmark" size={20} color={saved ? theme.colors.success : theme.colors.scoreAccent}/></Pressable> : null}
        {onDelete ? <IconButton icon="trash-2" label="게시글 삭제" color={theme.colors.error} onPress={onDelete} disabled={disabled}/> : null}
        {onReport ? <IconButton icon={reported ? 'check-circle' : 'flag'} label={reported ? '이미 신고한 게시물 확인' : '게시물 신고'} color={reported ? theme.colors.success : theme.colors.scoreAccent} onPress={onReport} disabled={disabled}/> : null}
        {onShare ? <IconButton icon="share-2" label="게시글 공유" color={theme.colors.scoreAccent} onPress={onShare}/> : null}
      </View>
    </View>
  </View>;
});
const styles = StyleSheet.create({
  wrap: { borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.scoreSurface, overflow: 'hidden', marginBottom: theme.spacing.md },
  card: { padding: theme.spacing.md, gap: theme.spacing.cardInset },
  title: { color: theme.colors.text, fontWeight: '600', fontSize: theme.type.mediaTitle, lineHeight: theme.type.mediaTitle * 1.4, includeFontPadding: false },
  author: { flex: 1, minWidth: 0 }, date: { color: theme.colors.subtle, fontSize: theme.type.small, includeFontPadding: false },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderTopWidth: 1, borderTopColor: theme.colors.footerBorder, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs },
  engagement: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  count: { minHeight: theme.layout.controlHeight, minWidth: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs, paddingHorizontal: theme.spacing.xs, borderRadius: theme.radii.sm },
  countText: { color: theme.colors.subtle, fontSize: theme.type.caption, includeFontPadding: false }, likedText: { color: theme.colors.primaryLight },
  spacer: { flex: 1 }, tools: { flexDirection: 'row', alignItems: 'center' },
  save: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, alignItems: 'center', justifyContent: 'center', borderRadius: theme.radii.sm },
  selected: { backgroundColor: theme.colors.surfaceRaised }, disabled: { opacity: 0.5 }, pressed: { opacity: 0.75, transform: [{ scale: 0.99 }] },
});
