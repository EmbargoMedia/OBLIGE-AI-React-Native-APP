import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles as s } from '@/shared/theme/styles';
import { usePasswordReset } from '@/core/auth/hooks/usePasswordReset';
import { AccountSecurityPage } from '@/shared/layout/AccountSecurityPage';
import { Button, Field } from '@/shared/ui/Controls';
interface PasswordResetScreenProps { fullScreen?: boolean; }
export function PasswordResetScreen({ fullScreen = false }: PasswordResetScreenProps) {
  const reset = usePasswordReset(fullScreen);
  return <AccountSecurityPage fullScreen={fullScreen}><View style={styles.hero}><Feather name="key" size={32} color={theme.colors.scoreAccent}/><Text style={styles.kicker}>ACCOUNT RECOVERY</Text><Text style={s.title}>{reset.completed ? '비밀번호 변경 완료' : reset.recovery ? '새 비밀번호를 설정하세요' : '비밀번호 재설정'}</Text><Text style={s.body}>{reset.recovery ? '인증 링크로 확인된 계정의 비밀번호를 변경합니다.' : '본인 이메일 확인을 거쳐 계정을 안전하게 복구합니다.'}</Text></View>
    {reset.completed ? <View style={s.card}><Feather name="check-circle" size={28} color={theme.colors.success}/><Text style={s.body}>{reset.notice}</Text><Button label="확인 · 앱으로 돌아가기" onPress={reset.close}/></View> : reset.recovery ? <>
      <Field label="새 비밀번호" value={reset.password} onChangeText={reset.setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" editable={!reset.busy}/>
      <Field label="새 비밀번호 확인" value={reset.confirmation} onChangeText={reset.setConfirmation} secureTextEntry autoCapitalize="none" autoCorrect={false} editable={!reset.busy}/>
      <Text style={s.subtle}>비밀번호 길이·강도는 서버의 인증 설정을 따릅니다. 조건을 충족하지 못하면 서버 안내가 표시됩니다.</Text>
      <Button label="새 비밀번호 저장" busy={reset.busy} onPress={() => void reset.save()}/>
    </> : <>
      <View style={s.card}><Text style={s.sectionTitle}>이메일로 인증 링크 받기</Text><Text style={s.body}>메일을 요청한 기기에서 새 링크를 열어 주세요. 만료되었거나 이미 사용한 링크는 다시 요청해야 합니다.</Text></View>
      <Field label="계정 이메일" value={reset.email} onChangeText={reset.setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" editable={!reset.busy}/>
      <Button label={reset.cooldown > 0 ? `메일 다시 요청 · ${reset.cooldown}초` : '비밀번호 재설정 메일 보내기'} busy={reset.busy} disabled={reset.cooldown > 0} onPress={() => void reset.requestLink()}/>
    </>}
    {reset.error ? <View style={s.row}><Feather name="alert-circle" size={20} color={theme.colors.error}/><Text accessibilityRole="alert" style={[s.error, styles.flex]}>{reset.error}</Text></View> : null}
    {!reset.completed && reset.notice ? <Text accessibilityLiveRegion="polite" style={s.body}>{reset.notice}</Text> : null}
    {!reset.completed ? <Button secondary label={reset.recovery ? '취소 · 나중에 변경' : '돌아가기'} disabled={reset.busy} onPress={reset.close}/> : null}
  </AccountSecurityPage>;
}
const styles = StyleSheet.create({ hero: { gap: theme.spacing.sm, paddingVertical: theme.spacing.md }, kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, letterSpacing: 1, includeFontPadding: false }, flex: { flex: 1, minWidth: 0 } });
