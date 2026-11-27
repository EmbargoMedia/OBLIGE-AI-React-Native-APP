import { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/core/auth/hooks/useAuth';
import { useCommunity } from '@/features/community/hooks/useCommunity';
import { useAsyncAction } from '@/core/shell/hooks/useAsyncAction';
export function useMessagesScreen() {
  const { memberId } = useLocalSearchParams<{ memberId?: string }>();
  const { user } = useAuth();
  const community = useCommunity();
  const { activity, readChat, sendChat } = community;
  const { run, busy } = useAsyncAction();
  const userId = user?.id;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [choosing, setChoosing] = useState(false);
  const [memberQuery, setMemberQuery] = useState('');
  useEffect(() => { setSelectedId(null); setDraft(''); setChoosing(false); setMemberQuery(''); }, [userId]);
  useEffect(() => { if (memberId && memberId !== userId) setSelectedId(memberId); }, [memberId, userId]);
  const unreadInThread = useMemo(() => activity.messages.filter(message => message.sender_id === selectedId && message.recipient_id === userId && !message.is_read).length, [activity.messages, selectedId, userId]);
  // Tabs stay mounted: only the focused, visible conversation may mark incoming messages as read.
  useFocusEffect(useCallback(() => {
    if (selectedId && userId && unreadInThread > 0) void run(() => readChat(selectedId));
  }, [selectedId, userId, unreadInThread, readChat, run]));
  const members = useMemo(() => activity.members.filter(member => member.id !== userId && member.username.toLocaleLowerCase().includes(memberQuery.trim().toLocaleLowerCase())), [activity.members, memberQuery, userId]);
  const selectedMember = activity.members.find(member => member.id === selectedId);
  const conversations = useMemo(() => {
    const ids = Array.from(new Set(activity.messages.map(message => message.sender_id === userId ? message.recipient_id : message.sender_id)));
    const memberById = new Map(activity.members.map(member => [member.id, member]));
    return ids.map(id => ({ id, member: memberById.get(id), latest: activity.messages.find(message => message.sender_id === id || message.recipient_id === id), unread: activity.messages.filter(message => message.sender_id === id && message.recipient_id === userId && !message.is_read).length }));
  }, [activity.messages, activity.members, userId]);
  const thread = useMemo(() => activity.messages.filter(message => (message.sender_id === selectedId && message.recipient_id === userId) || (message.sender_id === userId && message.recipient_id === selectedId)).sort((a, b) => a.created_at.localeCompare(b.created_at)), [activity.messages, selectedId, userId]);
  const selectMember = useCallback((id: string) => { setSelectedId(id); setChoosing(false); setDraft(''); }, []);
  const send = useCallback(async () => {
    if (!selectedId) return;
    const ok = await run(async () => { if (!draft.trim()) throw new Error('메시지를 입력해 주세요.'); await sendChat(selectedId, draft); });
    if (ok) setDraft('');
  }, [selectedId, draft, run, sendChat]);
  return { ...community, user, busy, selectedId, selectedMember, setSelectedId, draft, setDraft, choosing, setChoosing, memberQuery, setMemberQuery, members, conversations, thread, selectMember, send };
}
