import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { theme } from '@/shared/theme/theme';
import type { HealthChatMessage } from '@/features/consultation/services/healthConsultationService';
import { HealthChatMediaCard } from '@/features/consultation/components/HealthChatMediaCard';

interface HealthChatBubbleProps { message: HealthChatMessage; allowPlayback?: boolean; autoplayAllowed?: boolean; }
export const HealthChatBubble = memo(function HealthChatBubble({ message, allowPlayback = false, autoplayAllowed = false }: HealthChatBubbleProps) {
  if (message.media) return <View style={styles.row}>
    <View accessible={false} style={styles.avatar}><Feather name="target" size={26} color={theme.colors.white}/></View>
    <View style={styles.media}><HealthChatMediaCard content={message.media} allowPlayback={allowPlayback} autoplayAllowed={autoplayAllowed}/></View>
  </View>;
  if (message.role === 'user') return <LinearGradient colors={[theme.colors.chatUserStart, theme.colors.chatUserEnd]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={styles.user}>
    {message.image ? <Image source={{ uri: message.image.uri }} contentFit="contain" transition={200} style={styles.photo} accessibilityLabel="상담에 첨부한 사진"/> : null}
    <Text selectable accessibilityLabel={`내 질문: ${message.content}`} style={styles.text}>{message.content}</Text>
  </LinearGradient>;
  return <View style={styles.row}>
    <View accessible={false} style={styles.avatar}><Feather name="target" size={26} color={theme.colors.white}/></View>
    <View style={styles.assistant}><Text selectable accessibilityLabel={`AI 답변: ${message.content}`} style={styles.text}>{message.content}</Text></View>
  </View>;
});
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.cardInset, minWidth: 0 },
  avatar: { width: theme.layout.chatAvatarSize, height: theme.layout.chatAvatarSize, borderRadius: theme.radii.pill, backgroundColor: theme.colors.chatAssistant, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  media: { flex: 1, minWidth: 0 },
  assistant: { flex: 1, minWidth: 0, minHeight: theme.layout.chatAvatarSize, borderRadius: theme.radii.lg, backgroundColor: theme.colors.chatAssistant, padding: theme.spacing.md, justifyContent: 'center' },
  user: { width: '100%', minHeight: 60, borderRadius: theme.radii.md, paddingHorizontal: theme.spacing.pageInset, paddingVertical: theme.spacing.md, justifyContent: 'center' },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: theme.radii.sm, backgroundColor: theme.colors.chatAssistant, marginBottom: theme.spacing.sm },
  text: { color: theme.colors.white, fontSize: theme.type.body, fontWeight: '400', lineHeight: 27, includeFontPadding: false, flexShrink: 1 },
});
