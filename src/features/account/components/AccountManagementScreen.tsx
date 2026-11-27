import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles as s } from '@/shared/theme/styles';
import { useAccountManagement } from '@/features/account/hooks/useAccountManagement';
import { AccountSecurityPage } from '@/shared/layout/AccountSecurityPage';
import { Button, InfoState } from '@/shared/ui/Controls';
interface AccountManagementScreenProps {}
export function AccountManagementScreen(_props: AccountManagementScreenProps) {
  const account = useAccountManagement();
  return <AccountSecurityPage><View style={styles.heading}><Text style={styles.kicker}>MY ACCOUNT · SECURITY</Text><Text style={s.title}>내 계정, 안전하게.</Text><Text style={s.body}>인증 상태를 확인하고 개인정보를 관리합니다.</Text></View>
    {account.loading ? <InfoState loading title="계정을 확인하는 중"/> : !account.user ? <View style={s.card}><Text style={s.sectionTitle}>방문자로 이용 중입니다</Text><Text style={s.body}>연결된 서버 계정이 없습니다. 공개 콘텐츠와 기기 내 서재는 로그인 없이 이용할 수 있습니다.</Text><Button secondary label="기존 계정 로그인" onPress={account.openLogin}/></View> : <>
      <View style={s.card}><View style={s.row}><Feather name={account.verification === 'verified' ? 'check-circle' : 'alert-circle'} size={24} color={account.verification === 'verified' ? theme.colors.success : theme.colors.error}/><Text style={s.sectionTitle}>{account.verification === 'verified' ? '이메일 인증 완료' : '이메일 인증 미완료'}</Text></View><Text selectable style={s.body}>{account.user.email || '연결된 이메일 없음'}</Text><Text style={s.subtle}>로그인 방법 · {account.providers}</Text>{account.verification === 'unverified' ? <Button secondary label={account.cooldown > 0 ? `인증 메일 재전송 · ${account.cooldown}초` : '인증 메일 다시 보내기'} disabled={account.busy || account.cooldown > 0} onPress={() => void account.resend()}/> : null}</View>
      <View style={s.card}><Text style={s.sectionTitle}>비밀번호 재설정</Text><Text style={s.body}>이메일 인증 후 새 비밀번호를 설정합니다. 소셜 로그인은 기존 Google·Apple 계정으로 계속 이용할 수 있습니다.</Text><Button secondary label="비밀번호 재설정" icon="key" onPress={account.openPasswordReset}/></View>
      <View style={s.card}><View style={s.row}><Feather name="log-out" size={24} color={theme.colors.scoreAccent}/><Text style={s.sectionTitle}>로그아웃</Text></View><Text style={s.body}>현재 기기에서 안전하게 로그아웃합니다. 언제든 다시 소셜 계정으로 로그인할 수 있습니다.</Text><Button secondary label="로그아웃" icon="log-out" disabled={account.busy} onPress={account.logout}/></View>
    </>}
    <View style={[s.card, styles.danger]}><View style={s.row}><Feather name="user-x" size={24} color={theme.colors.error}/><Text accessibilityRole="header" style={s.sectionTitle}>회원 탈퇴</Text></View><Text style={s.body}>프로필·게시물·댓글·사진 등 서버 데이터의 삭제 안내와 8단계 탈퇴 절차를 확인하세요.</Text><Text style={s.subtle}>안내는 로그인 없이 열 수 있습니다. 실제 계정 삭제는 로그인·본인 재인증·최종 확인 후에만 진행됩니다.</Text><Button destructive label="회원 탈퇴 · 삭제 안내 보기" icon="arrow-right" onPress={account.openWithdrawal}/></View>
    {account.error ? <View style={s.row}><Feather name="alert-circle" size={20} color={theme.colors.error}/><Text accessibilityRole="alert" style={s.error}>{account.error}</Text></View> : null}
    {account.notice ? <Text accessibilityLiveRegion="polite" style={s.body}>{account.notice}</Text> : null}
  </AccountSecurityPage>;
}
const styles = StyleSheet.create({ heading: { gap: theme.spacing.sm }, kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, letterSpacing: 1, includeFontPadding: false }, danger: { borderColor: theme.colors.error, backgroundColor: theme.colors.dangerSurface } });
