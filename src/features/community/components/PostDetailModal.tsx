import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { usePostDetails } from '@/features/community/hooks/usePostDetails';
import { useCommunityShare } from '@/features/community/hooks/useCommunityShare';
import { useCommunityReport } from '@/features/community/hooks/useCommunityReport';
import { preReleaseUiAccess } from '@/core/config/config';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { ModalScreen } from '@/core/shell/components/ModalScreen';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { Button, Field, IconButton, InfoState } from '@/shared/ui/Controls';
import { Avatar } from '@/shared/ui/Avatar';
import { CommunityPostMeta } from '@/features/community/components/CommunityPostMeta';
import { CommunityPostAttachments } from '@/features/community/components/CommunityPostAttachments';
import { CommunityReadingControls } from '@/features/community/components/CommunityReadingControls';
import { CommunityShareSheet } from '@/features/community/components/CommunityShareSheet';
import { CommunityReportSheet } from '@/features/community/components/CommunityReportSheet';
import { communityRoles, professionalRoles } from '@/features/community/constants/community';
import { formatDate } from '@/features/community/services/communityService';
interface PostDetailModalProps { postId: string; onClose: () => void; }
export function PostDetailModal({ postId, onClose }: PostDetailModalProps) {
  const detail = usePostDetails(postId, onClose);
  const sharing = useCommunityShare();
  const reporting = useCommunityReport();
  const sample = Boolean(detail.post?.is_sample);
  const authorName = detail.post?.author?.username ?? detail.post?.author_name ?? '회원';
  return <ModalScreen onClose={onClose}><KeyboardScreen><FlatList style={sharedStyles.scroll} data={detail.loading || detail.error ? [] : detail.comments} keyExtractor={item => item.id} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={sharedStyles.content}
    ListHeaderComponent={<View style={styles.post}><View style={sharedStyles.between}><Text style={[sharedStyles.subtle, sharedStyles.flexText]}>라운지 이야기</Text><IconButton icon="x" label="게시글 닫기" onPress={onClose}/></View><CommunityReadingControls loading={detail.translation.loading} error={detail.translation.error} onRetry={detail.translation.retry}/>
      {detail.loading || detail.error ? <InfoState loading={detail.loading} error={Boolean(detail.error)} title={detail.loading ? '게시글을 불러오는 중' : detail.error} onRetry={detail.error ? detail.retry : undefined}/> : <>
        {detail.post ? <CommunityPostMeta post={detail.post}/> : null}<View style={sharedStyles.row}><Avatar uri={detail.post?.author?.avatar_url} name={authorName}/><View style={sharedStyles.flexText}><Text style={sharedStyles.body} numberOfLines={2}>{authorName}</Text><Text style={sharedStyles.subtle}>{formatDate(detail.post?.created_at ?? '')}</Text></View>{!sample && detail.post?.user_id ? detail.post.user_id === detail.user?.id ? <IconButton icon="trash-2" label="내 게시글 삭제" color={theme.colors.error} disabled={detail.busy} onPress={() => detail.remove('post', postId)}/> : <IconButton icon="message-circle" label="작성자에게 메시지" onPress={detail.messageAuthor}/> : null}</View><Text style={sharedStyles.title}>{detail.post?.title}</Text><Text style={sharedStyles.body}>{detail.post?.body}</Text><CommunityPostAttachments detail imageUrl={detail.post?.image_url} hashtags={detail.post?.hashtags} illustrative={sample}/>
        <Button secondary icon="heart" label={`${detail.liked ? '좋아요 취소' : '좋아요'} · ${detail.post?.like_count ?? 0}`} disabled={detail.busy} onPress={detail.toggleLike}/><View style={sharedStyles.row}><Button secondary icon="bookmark" label={detail.saved ? '저장됨 · 취소' : '저장하기'} disabled={detail.busy} onPress={detail.toggleBookmark} style={sharedStyles.flexText}/><IconButton icon="share-2" label="게시글 공유" color={theme.colors.scoreAccent} onPress={() => { const post = detail.originalPost; if (post) sharing.open({ id: post.id, kind: 'post', title: post.title, text: post.body.slice(0, 1200) }); }}/>{detail.originalPost ? <IconButton icon={reporting.isReported(detail.originalPost) ? 'check-circle' : 'flag'} label={reporting.isReported(detail.originalPost) ? '이미 신고한 게시물 확인' : '게시물 신고'} color={reporting.isReported(detail.originalPost) ? theme.colors.success : theme.colors.scoreAccent} onPress={() => { if (detail.originalPost) reporting.open(detail.originalPost); }}/> : null}</View>
        {sample ? <Text style={sharedStyles.subtle}>이 글은 샘플 이야기이며, 댓글과 좋아요는 회원의 실제 활동입니다.</Text> : null}<View style={sharedStyles.divider}/><Text style={sharedStyles.sectionTitle}>댓글 · {detail.post?.comment_count ?? detail.comments.length}</Text>
      </>}
    </View>}
    ListEmptyComponent={!detail.loading && !detail.error ? <Text style={sharedStyles.subtle}>첫 댓글로 따뜻한 이야기를 나눠 주세요.</Text> : null}
    ListFooterComponent={detail.post && !detail.loading && !detail.error ? detail.user || preReleaseUiAccess ? <View style={styles.composer}><Field label="댓글" placeholder="댓글이나 답변을 남겨 주세요" value={detail.comment} onChangeText={detail.setComment} maxLength={2000} editable={!detail.busy} multiline scrollEnabled style={styles.commentInput}/>{!detail.user ? <Text style={sharedStyles.subtle}>댓글 작성 UI는 로그인 없이 이용할 수 있습니다. 실제 등록은 로그인 후 가능하며 입력 내용은 아직 제출되지 않았습니다.</Text> : null}<Button label={detail.user ? '댓글 · 답변 등록' : '댓글 등록 · 로그인 필요'} busy={detail.busy} disabled={!detail.comment.trim()} onPress={() => void detail.submitComment()}/></View> : <View style={styles.composer}><Text style={sharedStyles.subtle}>계정 연결 후 댓글을 남길 수 있습니다. 마이에서 계정 연결 상태를 확인해 주세요.</Text></View> : null}
    renderItem={({ item }) => <View style={styles.comment}><View style={sharedStyles.between}><View style={sharedStyles.flexText}><Text style={sharedStyles.subtle}>{item.author?.username ?? '회원'} · {formatDate(item.created_at)}</Text>{item.author?.professional_verified_at && professionalRoles.some(role => role === item.author?.professional_role) ? <Text style={styles.verified}>자격 확인된 {communityRoles.find(role => role.value === item.author?.professional_role)?.label}</Text> : null}</View>{item.user_id === detail.user?.id ? <IconButton icon="trash-2" label="내 댓글 삭제" color={theme.colors.error} disabled={detail.busy} onPress={() => detail.remove('comment', item.id)}/> : null}</View><Text style={sharedStyles.body}>{item.body}</Text></View>}/>
    {reporting.target ? <CommunityReportSheet title={reporting.target.title} reason={reporting.reason} details={reporting.details} busy={reporting.busy} error={reporting.error} success={reporting.success} alreadyReported={reporting.alreadyReported} onReason={reporting.changeReason} onDetails={reporting.changeDetails} onClose={reporting.close} onSubmit={() => void reporting.submit()}/> : null}
    {sharing.content ? <CommunityShareSheet visible title={sharing.content.title} hasPublicUrl={sharing.hasPublicUrl} busy={sharing.busy} onClose={sharing.close} onShare={platform => void sharing.share(platform)}/> : null}
  </KeyboardScreen></ModalScreen>;
}
const styles = StyleSheet.create({ post: { gap: theme.spacing.md, marginBottom: theme.spacing.md }, comment: { borderBottomWidth: 1, borderBottomColor: theme.colors.footerBorder, paddingVertical: theme.spacing.md, gap: theme.spacing.sm }, verified: { color: theme.colors.success, fontSize: theme.type.caption, includeFontPadding: false }, composer: { marginTop: theme.spacing.md, padding: theme.spacing.md, gap: theme.spacing.sm, borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.radii.md, backgroundColor: theme.colors.scoreSurface }, commentInput: { height: theme.layout.composerInputHeight, minHeight: theme.layout.controlHeight, maxHeight: theme.layout.composerInputHeight } });
