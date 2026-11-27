import React, { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
import { Button, InfoState } from '@/shared/ui/Controls';
interface MemberOnlyProps { children: ReactNode; feature: string; next?: 'home' | 'consultation'; }
export function MemberOnly({ children, feature, next = 'home' }: MemberOnlyProps) {
  const access = useMembershipAccess();
  if (access.canAccessUi) return <>{children}</>;
  if (access.loading) return <InfoState loading title="멤버십을 확인하는 중"/>;
  return <View style={styles.screen}><View style={styles.card}><Feather name="lock" size={32} color={theme.colors.scoreAccent}/><Text accessibilityRole="header" style={styles.title}>{feature}</Text><Text style={styles.body}>회원가입 후 이용할 수 있는 멤버 서비스입니다. 공개 콘텐츠는 가입 없이 둘러볼 수 있습니다.</Text><Button label="회원가입 · 로그인" onPress={() => access.openMembership(feature, next)}/></View></View>;
}
const styles = StyleSheet.create({ screen: { flex: 1, justifyContent: 'center', padding: theme.spacing.pageInset }, card: { padding: theme.spacing.lg, borderRadius: theme.radii.lg, borderWidth: 1, borderColor: theme.colors.scoreBorder, backgroundColor: theme.colors.scoreSurface, gap: theme.spacing.md }, title: { color: theme.colors.text, fontSize: theme.type.mediaTitle, fontWeight: '600', lineHeight: 28, includeFontPadding: false }, body: { color: theme.colors.subtle, fontSize: theme.type.body, lineHeight: 26, includeFontPadding: false } });
