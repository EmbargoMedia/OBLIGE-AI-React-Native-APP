import React, { useCallback, useRef } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { topicLabel } from '@/features/community/constants/community';
import { useArticleScreen, type ArticleReaderItem } from '@/features/community/hooks/useArticleScreen';
import { IconButton, InfoState, Button, Field } from '@/shared/ui/Controls';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { ArticleEngagementBar } from '@/features/community/components/ArticleEngagementBar';
import { ArticleCommentCard } from '@/features/community/components/ArticleCommentCard';
import { CommunityReadingControls } from '@/features/community/components/CommunityReadingControls';
import { CommunityShareSheet } from '@/features/community/components/CommunityShareSheet';
interface ArticleScreenProps { }
export function ArticleScreen(_props: ArticleScreenProps) {
  const detail = useArticleScreen();
  const list = useRef<FlatList<ArticleReaderItem>>(null);
  const showComments = useCallback(() => { detail.showComments(); list.current?.scrollToOffset({ offset: 0, animated: false }); }, [detail.showComments]);
  const showBody = useCallback(() => { detail.showBody(); list.current?.scrollToOffset({ offset: 0, animated: false }); }, [detail.showBody]);
  const renderItem = useCallback(({ item }: { item: ArticleReaderItem }) => {
    if (item.kind === 'paragraph') return <Text style={styles.paragraph}>{item.text}</Text>;
    if (item.kind === 'comments-heading') return <View style={styles.commentsHeading}><View style={sharedStyles.between}><Text accessibilityRole="header" style={sharedStyles.sectionTitle}>마음을 나누는 댓글</Text><Text style={styles.commentCount}>{detail.article?.comment_count ?? detail.comments.comments.length}개</Text></View><Text style={sharedStyles.subtle}>서로의 경험과 의견을 존중해 주세요. 댓글은 작성된 원문으로 표시됩니다.</Text></View>;
    return <ArticleCommentCard comment={item.comment} own={item.comment.user_id === detail.comments.user?.id} deleting={detail.comments.isDeleting(item.comment.id)} onDelete={() => detail.comments.confirmDelete(item.comment)}/>;
  }, [detail.article?.comment_count, detail.comments.comments.length, detail.comments.user?.id, detail.comments.isDeleting, detail.comments.confirmDelete]);
  return <KeyboardScreen><FlatList<ArticleReaderItem> ref={list} data={detail.items} style={sharedStyles.scroll} keyExtractor={item => item.id} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" renderItem={renderItem}
    ListHeaderComponent={<View style={styles.header}>
      <View style={sharedStyles.between}><IconButton icon="arrow-left" label="이전 화면" onPress={detail.back}/><Text style={styles.eyebrow}>OBLIGE · LIFE JOURNAL</Text><IconButton icon="share-2" label="콘텐츠 공유" onPress={detail.share} disabled={!detail.article || detail.loading}/></View>
      <CommunityReadingControls loading={detail.translation.loading} error={detail.translation.error} onRetry={detail.translation.retry}/>
      {detail.loading || detail.error ? <InfoState loading={detail.loading} error={Boolean(detail.error)} title={detail.loading ? '콘텐츠를 불러오는 중' : detail.error} onRetry={detail.error ? detail.retry : undefined}/> : detail.article ? <>
        {!detail.commentsOnly ? <View style={styles.cover}>{detail.article.cover_url ? <Image source={{ uri: detail.article.cover_url }} style={StyleSheet.absoluteFillObject} contentFit="cover" transition={200}/> : null}{/* require('@/assets/resort-spa.webp') */}<LinearGradient colors={[theme.colors.transparent, theme.colors.photoOverlayEnd]} style={StyleSheet.absoluteFillObject}/><Text style={styles.coverLabel}>{detail.article.article_kind === 'news' ? 'HEARING NEWS' : 'MINDFUL LIVING'}</Text></View> : null}
        <Text style={styles.eyebrow}>{topicLabel(detail.article.topic)} · {detail.article.is_sample ? '샘플 블로그' : detail.article.article_kind === 'news' ? '뉴스 기사' : '블로그'}</Text>
        <Text accessibilityRole="header" style={styles.title}>{detail.fields?.title ?? detail.article.title}</Text>
        {!detail.commentsOnly ? <Text style={styles.summary}>{detail.fields?.summary ?? detail.article.summary}</Text> : null}
        <Text style={sharedStyles.subtle}>{detail.fields?.author ?? detail.article.author_name} · {new Date(detail.article.created_at).toLocaleDateString('ko-KR')}</Text>
        <ArticleEngagementBar likeCount={detail.article.like_count} commentCount={detail.article.comment_count} liked={detail.engagement.liked} saved={detail.engagement.saved} busy={detail.engagement.busy} disabled={detail.engagement.disabled} onLike={detail.engagement.like} onSave={detail.engagement.save} onComments={showComments}/>
        {detail.engagement.checking ? <View style={sharedStyles.row}><ActivityIndicator size="small" color={theme.colors.scoreAccent}/><Text style={sharedStyles.subtle}>내 활동을 확인하는 중입니다.</Text></View> : null}
        {detail.activityError ? <View style={sharedStyles.card}><View style={sharedStyles.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={[sharedStyles.error, sharedStyles.flexText]}>{detail.activityError}</Text></View><Button secondary label="내 활동 다시 불러오기" onPress={() => void detail.retryActivity()}/></View> : null}
        {detail.commentsOnly ? <Button secondary icon="book-open" label="기사 · 블로그 본문 읽기" onPress={showBody}/> : <View style={styles.rule}/>}
      </> : null}
    </View>}
    ListFooterComponent={detail.article && !detail.loading && !detail.error ? <View style={styles.footer}>
      {detail.comments.loading ? <View style={styles.loadingRow}><ActivityIndicator color={theme.colors.scoreAccent}/><Text style={sharedStyles.subtle}>댓글을 불러오는 중입니다.</Text></View> : null}
      {detail.comments.error ? <InfoState error title={detail.comments.error} onRetry={detail.comments.retry}/> : !detail.comments.loading && !detail.comments.comments.length ? <View style={sharedStyles.card}><Text style={sharedStyles.sectionTitle}>첫 의견을 남겨 주세요</Text><Text style={sharedStyles.subtle}>이 콘텐츠를 읽고 떠오른 생각을 나눠 보세요.</Text></View> : null}
      {detail.comments.hasMore ? <Button secondary label="이전 댓글 더 보기" busy={detail.comments.loading} onPress={detail.comments.loadMore}/> : null}
      <View style={styles.composer}><Text style={styles.eyebrow}>YOUR VOICE · 나의 이야기</Text><Field label="댓글 작성" placeholder="서로에게 도움이 되는 의견을 남겨 주세요" value={detail.comments.draft} onChangeText={detail.comments.changeDraft} maxLength={2000} multiline editable={!detail.comments.submitting}/><View style={sharedStyles.between}><Text style={sharedStyles.subtle}>개인정보 · 진료기록은 남기지 마세요</Text><Text style={sharedStyles.subtle}>{detail.comments.draft.length}/2,000</Text></View>
        {detail.comments.submitError ? <View accessibilityLiveRegion="polite" style={sharedStyles.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={[sharedStyles.error, sharedStyles.flexText]}>{detail.comments.submitError}</Text></View> : null}
        {detail.comments.success ? <View accessibilityLiveRegion="polite" style={sharedStyles.row}><Feather name="check-circle" size={18} color={theme.colors.success}/><Text style={styles.success}>{detail.comments.success}</Text></View> : null}
        <Button icon="send" label={detail.comments.user ? '댓글 등록' : '댓글 등록 · 계정 연결 필요'} busy={detail.comments.submitting} disabled={Boolean(detail.comments.user) && (!detail.comments.draft.trim() || detail.engagement.disabled)} onPress={() => void detail.comments.submit()}/>
        {!detail.comments.user ? <Text style={sharedStyles.subtle}>방문자는 댓글을 읽을 수 있습니다. 댓글·좋아요·저장은 기존 계정이 연결된 경우 이용할 수 있습니다.</Text> : null}
      </View>
      <View style={styles.sourceSection}>{detail.article.source_url ? <Button secondary icon="external-link" label="원문 · 출처 확인하기" onPress={detail.openSource}/> : null}<Button secondary icon="share-2" label="콘텐츠 공유하기" onPress={detail.share}/>{detail.article.is_sample ? <Text style={sharedStyles.subtle}>오블리주 미리보기용 샘플 블로그입니다. 실제 뉴스 기사나 유료 광고가 아닙니다.</Text> : null}</View>
    </View> : null}/>
    {detail.sharing.content ? <CommunityShareSheet visible title={detail.sharing.content.title} hasPublicUrl={detail.sharing.hasPublicUrl} busy={detail.sharing.busy} onClose={detail.sharing.close} onShare={platform => void detail.sharing.share(platform)}/> : null}
  </KeyboardScreen>;
}
const styles = StyleSheet.create({ header: { gap: theme.spacing.md, marginBottom: theme.spacing.sm }, eyebrow: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, fontWeight: '600', letterSpacing: 0.6, includeFontPadding: false }, cover: { width: '100%', aspectRatio: 1, borderRadius: theme.radii.lg, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.scoreBorder, justifyContent: 'flex-end', padding: theme.spacing.lg }, coverLabel: { color: theme.colors.white, fontSize: theme.type.section, fontWeight: '600', letterSpacing: 2, includeFontPadding: false }, title: { color: theme.colors.white, fontSize: theme.type.title, lineHeight: 34, fontWeight: '600', includeFontPadding: false }, summary: { color: theme.colors.mediaMuted, fontSize: theme.type.body, lineHeight: 27, includeFontPadding: false }, rule: { height: 1, backgroundColor: theme.colors.scoreAccent, width: theme.spacing.heroInset }, paragraph: { color: theme.colors.text, fontSize: theme.type.body, lineHeight: 28, includeFontPadding: false }, commentsHeading: { gap: theme.spacing.sm, paddingTop: theme.spacing.lg, borderTopWidth: 1, borderTopColor: theme.colors.scoreBorder }, commentCount: { color: theme.colors.scoreAccent, fontSize: theme.type.body, fontWeight: '600', includeFontPadding: false }, footer: { gap: theme.spacing.md }, loadingRow: { flexDirection: 'row', gap: theme.spacing.md, alignItems: 'center', justifyContent: 'center', paddingVertical: theme.spacing.md }, composer: { backgroundColor: theme.colors.scoreSurface, padding: theme.spacing.md, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, gap: theme.spacing.md }, success: { color: theme.colors.success, fontSize: theme.type.body, lineHeight: 26, flexShrink: 1, includeFontPadding: false }, sourceSection: { gap: theme.spacing.md, paddingTop: theme.spacing.lg, borderTopWidth: 1, borderTopColor: theme.colors.scoreBorder } });
