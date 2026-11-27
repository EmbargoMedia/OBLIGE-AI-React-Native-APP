import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { memberRole, type Post } from '@/features/community/services/communityService';
import { communityRoles, professionalRoles, authorGroupLabel, kindLabel, topicLabel, targetLabel } from '@/features/community/constants/community';
import { useListening } from '@/features/community/hooks/useListening';
interface CommunityPostMetaProps { post: Post; countryName?: string; }
export const CommunityPostMeta = memo(function CommunityPostMeta({ post, countryName }: CommunityPostMetaProps) {
  const listening = useListening();
  const country = countryName ?? listening.countries.find(item => item.code === post.country_code)?.name ?? (post.country_code === 'WORLD' ? '전 세계' : post.country_code ?? 'KR');
  const role = memberRole(post.author, post.author_group);
  const verified = professionalRoles.some(item => item === role);
  const participation = authorGroupLabel(post.author_group);
  const selfDescribedProfessional = professionalRoles.some(item => item === post.author_group);
  return <View style={styles.wrap}>{post.is_sample ? <View style={styles.badge}><Text style={styles.text}>샘플 콘텐츠</Text></View> : null}<View style={styles.badge}><Text style={styles.text}>{kindLabel(post.post_kind)}</Text></View>{!post.is_sample ? <View style={[styles.badge, verified ? styles.verified : null]}>{verified ? <Feather name="check-circle" size={12} color={theme.colors.success}/> : null}<Text style={[styles.text, verified ? styles.verifiedText : null]}>{verified ? `자격 확인 · ${communityRoles.find(item => item.value === role)?.label ?? ''}` : `${participation}${selfDescribedProfessional ? ' · 본인 선택' : ''}`}</Text></View> : null}{!post.is_sample && verified && post.author_group && post.author_group !== role ? <View style={styles.badge}><Text style={styles.text}>참여 · {participation}{selfDescribedProfessional ? ' · 본인 선택' : ''}</Text></View> : null}<Text style={styles.country}>{country}{post.location_name ? ` · ${post.location_name}` : ''} · {topicLabel(post.topic)}</Text>{post.post_kind === 'question' ? <Text style={styles.question}>{targetLabel(post.target_role)} 묻는 질문</Text> : null}</View>;
});
const styles = StyleSheet.create({ wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm }, badge: { minHeight: theme.spacing.lg, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, backgroundColor: theme.colors.surfaceRaised, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.pill }, text: { fontSize: theme.type.small, color: theme.colors.mediaMuted, includeFontPadding: false }, verified: { borderWidth: 1, borderColor: theme.colors.success, backgroundColor: theme.colors.input }, verifiedText: { color: theme.colors.success }, country: { color: theme.colors.scoreAccent, fontSize: theme.type.small, includeFontPadding: false }, question: { color: theme.colors.primaryLight, fontSize: theme.type.caption, includeFontPadding: false } });
