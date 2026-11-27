import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
interface ArticleEngagementBarProps {
  likeCount?: number; commentCount?: number; liked: boolean; saved: boolean; busy?: boolean; disabled?: boolean;
  onLike: () => void; onSave: () => void; onComments: () => void;
}
export const ArticleEngagementBar = memo(function ArticleEngagementBar({ likeCount, commentCount, liked, saved, busy = false, disabled = false, onLike, onSave, onComments }: ArticleEngagementBarProps) {
  return <View style={styles.bar}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${liked ? '좋아요 취소' : '좋아요'}${likeCount === undefined ? '' : ` ${likeCount}개`}`} accessibilityState={{ selected: liked, disabled, busy }} disabled={disabled} onPress={onLike} style={({ pressed }) => [styles.action, liked ? styles.selected : null, disabled ? styles.disabled : null, pressed ? sharedStyles.pressed : null]}>{busy ? <ActivityIndicator size="small" color={theme.colors.scoreAccent}/> : <Feather name="heart" size={18} color={liked ? theme.colors.scoreAccent : theme.colors.subtle}/>}<Text style={[styles.label, liked ? styles.selectedText : null]}>{likeCount === undefined ? '좋아요' : likeCount}</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`댓글 보기${commentCount === undefined ? '' : ` ${commentCount}개`}`} onPress={onComments} style={({ pressed }) => [styles.action, pressed ? sharedStyles.pressed : null]}><Feather name="message-circle" size={18} color={theme.colors.subtle}/><Text style={styles.label}>{commentCount === undefined ? '댓글' : commentCount}</Text></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={saved ? '저장 취소' : '기사 저장'} accessibilityState={{ selected: saved, disabled }} disabled={disabled} onPress={onSave} style={({ pressed }) => [styles.action, saved ? styles.selected : null, disabled ? styles.disabled : null, pressed ? sharedStyles.pressed : null]}><Feather name="bookmark" size={18} color={saved ? theme.colors.scoreAccent : theme.colors.subtle}/><Text style={[styles.label, saved ? styles.selectedText : null]}>{saved ? '저장됨' : '저장'}</Text></Pressable>
  </View>;
});
const styles = StyleSheet.create({ bar: { flexDirection: 'row', gap: theme.spacing.sm }, action: { flex: 1, minWidth: 0, minHeight: theme.layout.controlHeight, borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: theme.spacing.sm, gap: theme.spacing.sm, backgroundColor: theme.colors.scoreSurface }, selected: { borderColor: theme.colors.scoreAccent, backgroundColor: theme.colors.expertBadge }, label: { color: theme.colors.subtle, fontSize: theme.type.caption, fontWeight: '600', includeFontPadding: false, flexShrink: 1 }, selectedText: { color: theme.colors.scoreAccent }, disabled: { opacity: 0.5 } });
