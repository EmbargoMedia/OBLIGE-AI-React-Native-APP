import React from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { useMessagesScreen } from '@/features/community/hooks/useMessagesScreen';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
import { KeyboardScreen } from '@/shared/layout/KeyboardScreen';
import { Avatar } from '@/shared/ui/Avatar';
import { Button, Field, IconButton, InfoState } from '@/shared/ui/Controls';
import { formatDate } from '@/features/community/services/communityService';

interface MessagesScreenProps { title?: string; }
export function MessagesScreen({ title = '채팅' }: MessagesScreenProps) {
  const chat = useMessagesScreen();
  const access = useMembershipAccess();
  if (!chat.user && !access.previewMode) return <View style={sharedStyles.screen}><ScrollView style={sharedStyles.scroll} contentContainerStyle={sharedStyles.content} showsVerticalScrollIndicator={false}>
    <Text style={sharedStyles.title}>{title}</Text><View style={sharedStyles.card}><Feather name="message-square" size={28} color={theme.colors.gold}/><Text style={sharedStyles.body}>연결된 계정이 없습니다.</Text><Text style={sharedStyles.subtle}>개인 채팅과 메시지 알림은 기존 계정이 연결된 경우에만 사용할 수 있습니다.</Text></View>
  </ScrollView></View>;
  const header = <View style={styles.header}>
    <View style={sharedStyles.between}>
      <View style={[sharedStyles.row, sharedStyles.flexText]}>
        {chat.selectedId || chat.choosing ? <IconButton icon="arrow-left" label="채팅 목록" onPress={() => { chat.setSelectedId(null); chat.setChoosing(false); }}/> : null}
        <Text style={[sharedStyles.title, sharedStyles.flexText]} numberOfLines={2}>{chat.selectedId ? chat.selectedMember?.username ?? '회원과의 대화' : chat.choosing ? '대화할 회원 찾기' : title}</Text>
      </View>
      {!chat.selectedId && !chat.choosing ? <IconButton icon="edit-2" label="새 채팅" onPress={() => chat.setChoosing(true)}/> : null}
    </View>
    {!chat.user ? <View style={sharedStyles.card}><Text style={sharedStyles.sectionTitle}>방문자 · 채팅 둘러보기</Text><Text style={sharedStyles.subtle}>채팅 목록과 회원 검색 화면은 로그인 없이 확인할 수 있습니다. 실제 메시지 조회·전송에는 계정 연결이 필요합니다.</Text></View> : null}
    {chat.error ? <Text style={sharedStyles.error}>{chat.error}</Text> : null}
    {chat.choosing ? <Field label="회원 이름" placeholder="이름으로 찾기" value={chat.memberQuery} onChangeText={chat.setMemberQuery}/> : !chat.selectedId ? <Text style={sharedStyles.subtle}>새 메시지가 오면 상단 채팅에 보라색 불이 켜집니다.</Text> : null}
  </View>;
  return <KeyboardScreen>
    {chat.choosing ? <FlatList style={sharedStyles.scroll} data={chat.members} ListHeaderComponent={header} keyExtractor={item => item.id} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      ListEmptyComponent={<InfoState title={chat.user ? '찾을 수 있는 회원이 없습니다' : '연결된 회원 목록 없음'} description={chat.user ? '다른 이름으로 검색해 주세요.' : '검색 UI는 둘러볼 수 있으며, 대화 상대 목록은 로그인 후 불러옵니다.'}/>}
      renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.username}님과 대화하기`} onPress={() => chat.selectMember(item.id)} style={({ pressed }) => [styles.row, pressed ? sharedStyles.pressed : null]}><Avatar name={item.username} uri={item.avatar_url}/><Text style={[sharedStyles.body, styles.flex]} numberOfLines={2}>{item.username}</Text><Feather name="chevron-right" size={18} color={theme.colors.gold}/></Pressable>}/>
    : chat.selectedId ? <FlatList style={sharedStyles.scroll} data={chat.thread} keyExtractor={item => item.id} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.thread}
      ListHeaderComponent={header}
      ListEmptyComponent={<InfoState title="첫 인사를 건네 보세요" description="개인 건강정보는 신중하게 공유해 주세요."/>}
      ListFooterComponent={<View style={styles.composer}>
        <Field label="메시지" placeholder="메시지를 입력하세요" value={chat.draft} onChangeText={chat.setDraft} multiline scrollEnabled maxLength={2000} editable={!chat.busy} containerStyle={styles.flex} style={styles.input}/>
        <Button label="보내기" onPress={() => void chat.send()} busy={chat.busy} style={styles.send}/>
      </View>}
      renderItem={({ item }) => <View style={[styles.bubble, item.sender_id === chat.user?.id ? styles.sent : styles.received]}><Text style={sharedStyles.body}>{item.body}</Text><Text style={sharedStyles.subtle}>{formatDate(item.created_at)}{item.sender_id === chat.user?.id ? item.is_read ? ' · 읽음' : ' · 전송됨' : ''}</Text></View>}/>  : <FlatList style={sharedStyles.scroll} data={chat.conversations} ListHeaderComponent={header} keyExtractor={item => item.id} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false} refreshing={chat.refreshing && !chat.loading} onRefresh={() => void chat.refresh()}
      ListEmptyComponent={<InfoState loading={chat.loading} title={chat.loading ? '채팅을 불러오는 중' : '아직 대화가 없습니다'} description={chat.user ? '오른쪽 위 작성 버튼으로 대화를 시작해 보세요.' : '작성 버튼으로 회원 검색 UI를 볼 수 있습니다. 방문자에게 개인 대화는 표시되지 않습니다.'}/>}
      renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityLabel={`${item.member?.username ?? '회원'}님과의 대화`} onPress={() => chat.selectMember(item.id)} style={({ pressed }) => [styles.row, pressed ? sharedStyles.pressed : null]}><Avatar uri={item.member?.avatar_url} name={item.member?.username}/><View style={styles.flex}><Text style={sharedStyles.sectionTitle} numberOfLines={2}>{item.member?.username ?? '회원'}</Text><Text style={sharedStyles.subtle} numberOfLines={1}>{item.latest?.body}</Text></View>{item.unread ? <View style={styles.badge}><Text style={styles.badgeText}>{item.unread > 99 ? '99+' : item.unread}</Text></View> : <Text style={[sharedStyles.subtle, styles.date]} numberOfLines={2}>{formatDate(item.latest?.created_at ?? '')}</Text>}</Pressable>}/>
    }
  </KeyboardScreen>;
}
const styles = StyleSheet.create({
  header: { paddingBottom: theme.spacing.md, gap: theme.spacing.sm },
  list: { paddingHorizontal: theme.spacing.pageInset, paddingTop: theme.spacing.sm, paddingBottom: theme.spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, padding: theme.spacing.md, backgroundColor: theme.colors.scoreSurface, borderWidth: 1, borderColor: theme.colors.scoreBorder, borderRadius: theme.radii.md, marginBottom: theme.spacing.cardInset, minHeight: 80 },
  flex: { flex: 1, minWidth: 0 }, date: { maxWidth: '30%', textAlign: 'right', flexShrink: 1 },
  badge: { flexShrink: 0, backgroundColor: theme.colors.unreadGlow, minWidth: 28, minHeight: 28, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.pill, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: theme.colors.unread, fontSize: theme.type.caption, fontWeight: '600' },
  thread: { padding: theme.spacing.pageInset, gap: theme.spacing.cardInset, flexGrow: 1 },
  bubble: { maxWidth: '88%', minWidth: 0, padding: theme.spacing.cardInset, gap: theme.spacing.xs, borderWidth: 1, borderRadius: theme.radii.md },
  sent: { alignSelf: 'flex-end', backgroundColor: theme.colors.panelEnd, borderColor: theme.colors.primaryLight },
  received: { alignSelf: 'flex-start', backgroundColor: theme.colors.scoreSurface, borderColor: theme.colors.scoreBorder },
  composer: { flexShrink: 0, flexDirection: 'row', alignItems: 'flex-end', padding: theme.spacing.cardInset, gap: theme.spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.border, backgroundColor: theme.colors.scoreSurface },
  input: { height: theme.layout.composerInputHeight, minHeight: theme.layout.controlHeight, maxHeight: theme.layout.composerInputHeight },
  send: { flexShrink: 0, paddingHorizontal: theme.spacing.md },
});
