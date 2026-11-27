import React, { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { useAccountScreen, type AccountTab, type AccountItem } from '@/features/account/hooks/useAccountScreen';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
import { useAsyncAction } from '@/core/shell/hooks/useAsyncAction';
import { useCommunityShare } from '@/features/community/hooks/useCommunityShare';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { Avatar } from '@/shared/ui/Avatar';
import { Button, Field, IconButton, InfoState, SegmentedTabs } from '@/shared/ui/Controls';
import { PostCard } from '@/features/community/components/PostCard';
import { CommunityArticleCard } from '@/features/community/components/CommunityArticleCard';
import { CommunityShareSheet } from '@/features/community/components/CommunityShareSheet';
import { AccountConsultationCard } from '@/features/account/components/AccountConsultationCard';
import { AccountBillingLinks } from '@/features/account/components/AccountBillingLinks';
import { AccountWellnessCard } from '@/features/account/components/AccountWellnessCard';
import { AccountLibraryCard } from '@/features/account/components/AccountLibraryCard';
import { AccountCareFavoritesCard } from '@/features/account/components/AccountCareFavoritesCard';
import { CommunicationChannelsCard } from '@/features/communication/components/CommunicationChannelsCard';
import { defaultProfileName, defaultProfilePhoto } from '@/features/account/constants/profile';
import { extractProviderProfile } from '@/core/auth/services/providerProfileService';
import { PostDetailModal } from '@/features/community/components/PostDetailModal';
import { formatDate } from '@/features/community/services/communityService';
interface AccountScreenProps { initialTab?: AccountTab; }
export function AccountScreen(_props: AccountScreenProps) {
  const account = useAccountScreen();
  const membership = useMembershipAccess();
  const sharing = useCommunityShare();
  const { busy: likeBusy, run } = useAsyncAction();
  const renderItem = useCallback(({ item }: { item: AccountItem }) => {
    if (item.kind === 'article') return <CommunityArticleCard article={item.article} onPress={() => account.openArticle(item.article.id)} onComments={() => account.openArticle(item.article.id, true)} onShare={() => sharing.open({ id: item.article.id, kind: 'article', slug: item.article.slug, title: item.article.title, text: item.article.summary })}/>;
    if (item.kind === 'post') return <PostCard post={item.post} liked={account.activity.likedIds.includes(item.post.id)} saved={account.activity.bookmarkedIds.includes(item.post.id)} onPress={() => account.setSelectedPost(item.post.id)} onDelete={account.tab === 'posts' ? () => account.confirmDelete('post', item.post.id) : undefined} onLike={() => { void run(() => account.toggleLike(item.post.id, Boolean(item.post.is_sample))); }} onSave={() => { void run(() => account.toggleBookmark(item.post.id, Boolean(item.post.is_sample))); }} disabled={account.busy || likeBusy}/>;
    const isArticle = item.kind === 'articleComment';
    return <View style={styles.comment}><Pressable accessibilityRole="button" accessibilityLabel="댓글 원문 보기" onPress={() => { if (item.kind === 'articleComment') account.openArticle(item.comment.article_id, true); else account.setSelectedPost(item.comment.post_id); }} style={({ pressed }) => [styles.commentBody, pressed ? sharedStyles.pressed : null]}><Text style={styles.commentKind}>{isArticle ? '뉴스 · 라이프 저널' : '라운지 이야기'}</Text><Text style={sharedStyles.subtle} numberOfLines={2}>{item.kind === 'articleComment' ? item.comment.article?.title ?? '기사 보기' : item.comment.post?.title ?? '게시글 보기'}</Text><Text style={sharedStyles.body}>{item.comment.body}</Text><Text style={sharedStyles.subtle}>{formatDate(item.comment.created_at)}</Text></Pressable><IconButton icon="trash-2" label="내 댓글 삭제" color={theme.colors.error} disabled={account.busy || (isArticle && account.articlePendingKeys.includes(`${account.user?.id}:${item.comment.id}:delete`))} onPress={() => { if (item.kind === 'articleComment') account.confirmDeleteArticleComment(item.comment); else account.confirmDelete('comment', item.comment.id, Boolean(item.comment.is_sample)); }}/></View>;
  }, [account, sharing.open, likeBusy, run]);
  return <KeyboardScreen><FlatList<AccountItem> style={sharedStyles.scroll} data={account.items} keyExtractor={item => item.kind === 'article' ? `article:${item.article.id}` : item.kind === 'post' ? `post:${item.post.id}` : `${item.kind}:${item.comment.id}`} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" refreshing={account.refreshing && !account.loading} onRefresh={() => void account.refresh()} renderItem={renderItem}
    ListHeaderComponent={<View style={styles.header}>
      <Text style={sharedStyles.title}>마이</Text>
      {account.error ? <View style={sharedStyles.card}><View style={sharedStyles.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text style={[sharedStyles.error, styles.flex]}>{account.error}</Text></View><Button secondary label="다시 불러오기" onPress={() => { void account.reloadProfile(); void account.refresh(); }}/></View> : null}
      {account.loading && !account.user ? <InfoState loading title="계정을 확인하는 중"/> : !account.user ? <><View style={sharedStyles.card}><View style={sharedStyles.row}><Pressable accessibilityRole="button" accessibilityLabel="제이미 프로필 사진 선택" disabled={account.guestPhoto.busy} onPress={() => void account.guestPhoto.pick()} style={({ pressed }) => [styles.photo, pressed ? sharedStyles.pressed : null]}><Avatar name={defaultProfileName} uri={account.guestPhoto.uri ?? defaultProfilePhoto} size={theme.layout.expertPortraitWidth}/><View style={styles.camera}><Feather name="camera" size={14} color={theme.colors.white}/></View></Pressable><View style={styles.flex}><Text style={styles.name} numberOfLines={2}>{defaultProfileName}</Text><Text style={sharedStyles.subtle}>나의 건강, 나의 이야기</Text><Text style={sharedStyles.subtle}>{account.guestPhoto.busy ? '사진 준비 중…' : account.guestPhoto.uri ? '선택 사진 · 이 기기에 보관' : '기본 프로필 이미지 · 눌러서 변경'}</Text></View></View>{account.guestPhoto.error ? <Text accessibilityRole="alert" style={sharedStyles.error}>{account.guestPhoto.error}</Text> : null}<Text style={sharedStyles.subtle}>현재 모든 UI는 로그인 없이 둘러볼 수 있습니다. 계정 기록 저장·불러오기와 실제 메시지·AI 요청에는 로그인이 필요합니다.</Text><Button label="회원가입 · 로그인" icon="user" disabled={account.guestPhoto.busy} onPress={() => membership.openMembership()}/></View></> : <>
        {(() => {
          const providerInfo = extractProviderProfile(account.user);
          const memberName = (account.profile?.username && account.profile.username !== '오블리주 회원')
            ? account.profile.username
            : (providerInfo.name || account.profile?.username || '오블리주 회원');
          const memberAvatar = account.profile?.avatar_url || providerInfo.avatarUrl || null;
          return (
            <View style={sharedStyles.card}><View style={sharedStyles.row}><Pressable accessibilityRole="button" accessibilityLabel="프로필 사진 변경" disabled={account.busy} onPress={() => void account.changePhoto()} style={({ pressed }) => [styles.photo, pressed ? sharedStyles.pressed : null]}><Avatar uri={memberAvatar} name={memberName} size={theme.layout.expertPortraitWidth}/><View style={styles.camera}><Feather name="camera" size={14} color={theme.colors.white}/></View></Pressable><View style={styles.flex}><Text style={styles.name} numberOfLines={2}>{memberName}</Text><Text style={sharedStyles.subtle}>나의 건강, 나의 이야기</Text><Text style={sharedStyles.subtle}>{account.busy ? '변경 중…' : '사진을 누르면 바로 변경됩니다'}</Text></View><IconButton icon="edit-2" label="이름 수정" disabled={account.busy || account.profileLoading} onPress={() => account.setEditing(!account.editing)}/></View>
              {account.editing ? <><Field label="프로필 이름" value={account.name} onChangeText={account.setName} maxLength={40} editable={!account.busy}/><Button label="이름 저장" busy={account.busy} onPress={() => void account.saveName()}/></> : null}
              <View style={styles.topLogoutWrap}><Button secondary label="로그아웃" icon="log-out" disabled={account.busy} onPress={account.logout}/></View>
            </View>
          );
        })()}
      </>}
      <View style={sharedStyles.card}><View style={sharedStyles.row}><Feather name="shield" size={22} color={theme.colors.scoreAccent}/><Text style={sharedStyles.sectionTitle}>계정 관리</Text></View><Text style={sharedStyles.subtle}>{account.user ? '이메일 인증 상태 · 비밀번호 및 개인정보 관리' : '방문자 이용 상태 · 계정 연결 안내'}</Text><Button secondary label="계정 관리" icon="settings" onPress={account.openAccountManagement}/></View>
      <AccountLibraryCard/>
      <AccountCareFavoritesCard/>
      <AccountWellnessCard/>
      <AccountConsultationCard preferences={account.consultationPreferences} connected={Boolean(account.user)} onPress={account.openConsultationSettings}/>
      <AccountBillingLinks/>
      <CommunicationChannelsCard/>
      <Text style={sharedStyles.sectionTitle}>나의 커뮤니티 활동</Text>
      {account.user || membership.previewMode ? <><SegmentedTabs<AccountTab> value={account.tab} onChange={account.setTab} options={[{ value: 'likes', label: `좋아요 ${account.user ? account.counts.likes : 0}` }, { value: 'saved', label: `저장 ${account.user ? account.counts.saved : 0}` }, { value: 'posts', label: `내 글 ${account.user ? account.counts.posts : 0}` }, { value: 'comments', label: `내 댓글 ${account.user ? account.counts.comments : 0}` }]}/><Text style={sharedStyles.subtle}>{account.tab === 'likes' ? '좋아요한 이야기 · 뉴스 · 블로그' : account.tab === 'saved' ? '나만 볼 수 있는 저장한 이야기 · 뉴스 · 블로그' : account.tab === 'posts' ? '내가 쓴 게시글' : '이야기와 뉴스·블로그에 남긴 내 댓글'}</Text>
      </> : <InfoState title="내 활동은 로그인 후 확인할 수 있습니다" description="좋아요·저장·내 글·댓글은 기존 커뮤니티 활동과 연결됩니다. 건강 활동은 위 카드에서 따로 확인하세요."/>}
    </View>}
    ListEmptyComponent={!account.user ? <InfoState title="방문자 · 연결된 활동 없음" description="좋아요·저장·내 글·댓글 탭은 자유롭게 둘러볼 수 있습니다. 본인의 실제 활동 내역은 로그인 후 표시됩니다."/> : <InfoState loading={account.loading} title={account.loading ? '내 활동을 불러오는 중' : account.tab === 'likes' ? '아직 좋아요한 콘텐츠가 없습니다' : account.tab === 'saved' ? '아직 저장한 콘텐츠가 없습니다' : account.tab === 'posts' ? '아직 작성한 글이 없습니다' : '아직 작성한 댓글이 없습니다'} description={account.tab === 'saved' ? '이야기와 뉴스·블로그의 저장 버튼을 눌러 모아 보세요.' : '라운지에서 이야기를 나누거나 뉴스·블로그에 의견을 남겨 보세요.'}/>}
    ListFooterComponent={account.user ? <View style={styles.bottom}><Button secondary label="로그아웃" icon="log-out" disabled={account.busy} onPress={account.logout}/></View> : null}/>
    {account.selectedPost ? <PostDetailModal key={account.selectedPost} postId={account.selectedPost} onClose={() => account.setSelectedPost(null)}/> : null}
    {sharing.content ? <CommunityShareSheet visible title={sharing.content.title} hasPublicUrl={sharing.hasPublicUrl} busy={sharing.busy} onClose={sharing.close} onShare={platform => void sharing.share(platform)}/> : null}
  </KeyboardScreen>;
}
const styles = StyleSheet.create({ header: { gap: theme.spacing.md, marginBottom: theme.spacing.md }, photo: { width: theme.layout.expertPortraitWidth, height: theme.layout.expertPortraitWidth, flexShrink: 0 }, camera: { position: 'absolute', bottom: 0, right: 0, backgroundColor: theme.colors.primary, borderWidth: 2, borderColor: theme.colors.scoreSurface, width: 28, height: 28, borderRadius: theme.radii.pill, alignItems: 'center', justifyContent: 'center' }, flex: { flex: 1, minWidth: 0 }, name: { color: theme.colors.text, fontSize: theme.type.mediaTitle, fontWeight: '600', lineHeight: 28, includeFontPadding: false }, topLogoutWrap: { marginTop: theme.spacing.sm }, bottom: { marginTop: theme.spacing.lg }, comment: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, backgroundColor: theme.colors.scoreSurface, borderRadius: theme.radii.md, borderWidth: 1, borderColor: theme.colors.scoreBorder, paddingRight: theme.spacing.sm }, commentBody: { flex: 1, minWidth: 0, padding: theme.spacing.md, gap: theme.spacing.sm }, commentKind: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, lineHeight: 22, fontWeight: '600', includeFontPadding: false } });
