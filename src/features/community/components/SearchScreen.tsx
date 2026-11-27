import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { sharedStyles } from '@/shared/theme/styles';
import { usePostSearch } from '@/features/community/hooks/usePostSearch';
import { Field, InfoState } from '@/shared/ui/Controls';
import { PostCard } from '@/features/community/components/PostCard';
import { PostDetailModal } from '@/features/community/components/PostDetailModal';
interface SearchScreenProps { autoFocus?: boolean; }
export function SearchScreen({ autoFocus = false }: SearchScreenProps) {
  const search = usePostSearch();
  const header = <View style={styles.header}><Text style={sharedStyles.title}>게시글 찾기</Text><View style={sharedStyles.row}><Feather name="search" size={18} color={theme.colors.gold}/><Text style={sharedStyles.subtle}>커뮤니티의 경험과 이야기를 검색해 보세요.</Text></View><Field label="게시글 제목 또는 내용" placeholder="청력, 이명, 나의 관심 이야기" value={search.query} onChangeText={search.setQuery} autoFocus={autoFocus} returnKeyType="search" onSubmitEditing={search.refresh}/><Text accessibilityLiveRegion="polite" style={sharedStyles.subtle}>{search.loading ? '검색 중…' : search.query.trim() ? `“${search.query.trim()}” · ${search.posts.length}개` : '최근 게시글'}</Text></View>;
  return <KeyboardScreen><FlatList style={sharedStyles.scroll} ListHeaderComponent={header} data={search.loading ? [] : search.posts} keyExtractor={item => item.id} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" ListEmptyComponent={<InfoState loading={search.loading} error={Boolean(search.error)} title={search.loading ? '게시글을 찾는 중' : search.error || (search.query.trim() ? '검색 결과가 없습니다' : '아직 게시글이 없습니다')} description={search.error ? undefined : '다른 검색어로 이야기를 찾아보세요.'} onRetry={search.error ? search.refresh : undefined}/>} renderItem={({ item }) => <PostCard post={item} liked={search.likedIds.includes(item.id)} saved={search.savedIds.includes(item.id)} onLike={() => search.likePost(item)} onSave={() => search.savePost(item)} disabled={search.busy} onPress={() => search.setSelectedPost(item.id)}/>}/>{search.selectedPost ? <PostDetailModal key={search.selectedPost} postId={search.selectedPost} onClose={() => { search.setSelectedPost(null); search.refresh(); }}/> : null}</KeyboardScreen>;
}
const styles = StyleSheet.create({ header: { paddingBottom: theme.spacing.md, gap: theme.spacing.cardInset }, list: { paddingHorizontal: theme.spacing.pageInset, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl } });
