import React, { memo } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { theme } from '@/shared/theme/theme';
interface CommunityPostAttachmentsProps { imageUrl?: string; hashtags?: string[]; detail?: boolean; illustrative?: boolean; }
export const CommunityPostAttachments = memo(function CommunityPostAttachments({ imageUrl, hashtags = [], detail = false, illustrative = false }: CommunityPostAttachmentsProps) {
  if (!imageUrl && !hashtags.length) return null;
  return <View style={styles.wrap}>
    {imageUrl ? <Image source={{ uri: imageUrl }} style={[styles.image, detail ? styles.detailImage : styles.previewImage]} contentFit={detail ? 'contain' : 'cover'} transition={200} accessibilityLabel={illustrative ? '샘플 이야기를 위한 예시 사진' : '게시글에 첨부된 이미지'}/> : null}
    {imageUrl && illustrative ? <Text style={styles.photoCaption}>이야기의 이해를 돕는 예시 사진</Text> : null}
    {hashtags.length ? <View style={styles.tagRail}><FlatList horizontal data={hashtags} keyExtractor={item => item} showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tags} renderItem={({ item }) => <View style={styles.tag}><Text style={styles.tagText}>#{item}</Text></View>}/></View> : null}
  </View>;
});
const styles = StyleSheet.create({
  wrap: { gap: theme.spacing.sm },
  image: { width: '100%', borderRadius: theme.radii.sm, backgroundColor: theme.colors.input, borderWidth: 1, borderColor: theme.colors.scoreBorder },
  previewImage: { height: theme.layout.postCardImageHeight },
  detailImage: { aspectRatio: theme.layout.postImageAspect },
  photoCaption: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: theme.spacing.lg, includeFontPadding: false },
  tagRail: { minHeight: theme.spacing.xl, justifyContent: 'center' },
  tags: { alignItems: 'center', gap: theme.spacing.sm },
  tag: { borderRadius: theme.radii.pill, backgroundColor: theme.colors.surfaceRaised, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs },
  tagText: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: theme.spacing.lg, includeFontPadding: false },
});
