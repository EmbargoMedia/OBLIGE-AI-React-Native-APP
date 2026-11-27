import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles as s } from '@/shared/theme/styles';
import { useAccountWithdrawal } from '@/features/account/hooks/useAccountWithdrawal';
import { AccountSecurityPage } from '@/shared/layout/AccountSecurityPage';
import { AccountWithdrawalGuide } from '@/features/account/components/AccountWithdrawalGuide';
import { AppModal } from '@/core/shell/components/AppModal';
import { Button, Field, InfoState } from '@/shared/ui/Controls';
interface CheckChoiceProps { checked: boolean; label: string; disabled?: boolean; onPress: () => void; }
const CheckChoice = memo(function CheckChoice({ checked, label, disabled = false, onPress }: CheckChoiceProps) {
  return <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked, disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.choice, pressed ? s.pressed : null]}><Feather name={checked ? 'check-square' : 'square'} size={24} color={checked ? theme.colors.scoreAccent : theme.colors.subtle}/><Text style={[s.body, styles.flex]}>{label}</Text></Pressable>;
});
interface AccountWithdrawalScreenProps {}
export function AccountWithdrawalScreen(_props: AccountWithdrawalScreenProps) {
  const account = useAccountWithdrawal();
  const done = account.stage === 'done';
  return <AccountSecurityPage><View style={styles.hero}><Feather name={done ? 'check-circle' : 'shield'} size={32} color={theme.colors.scoreAccent}/><Text style={styles.kicker}>{done ? 'ACCOUNT CLOSED' : 'ACCOUNT WITHDRAWAL'}</Text><Text style={s.title}>{done ? '회원 탈퇴가 완료되었습니다' : '탈퇴 전, 확인해 주세요'}</Text><Text style={s.body}>{done ? '서버의 인증 계정과 연결된 개인정보가 삭제되었습니다. 이제 방문자로 이용할 수 있습니다.' : '안내 확인 → 본인 재인증 → 최종 확인 → 서버 삭제'}</Text></View>
    {done ? <>
      <View style={s.card}><Text style={s.sectionTitle}>처리된 데이터</Text><Text style={s.body}>프로필·게시물·댓글·좋아요·저장·쪽지·알림·건강 기록과 서버에 올린 사진을 삭제했습니다. 계정의 인증 세션도 종료되었습니다.</Text><Text style={s.body}>기존 보유 정책에 따라 탈퇴 관리용 이메일만 1년 보관한 후 자동 삭제합니다.</Text>{(account.eligibility?.appleLinked || account.eligibility?.googleLinked) ? (account.revocationNotices.length ? <Text style={s.subtle}>{account.revocationNotices.join('\n')}</Text> : <Text style={s.subtle}>연결된 소셜 로그인(Apple/Google) 인증 토큰도 함께 해제했습니다.</Text>) : null}<Text style={s.subtle}>{account.deleteLocal ? account.warnings.length ? '기기 기록 삭제를 요청했습니다. 아래 정리 안내를 확인해 주세요.' : '선택한 기기 내 서재·책갈피·즐겨찾기·임시 검사 입력도 삭제했습니다.' : '선택에 따라 기기 내 서재·책갈피·즐겨찾기와 기존 방문자 검사 입력은 유지됩니다.'} 공개 성경 본문 다운로드와 최초 이용 동의 선택은 유지됩니다.</Text><Text style={s.subtle}>앱 밖으로 내보낸 PDF·공유 사본과 기기 건강 앱의 원본은 삭제 대상이 아닙니다.</Text></View>
      {account.warnings.length ? <View style={s.card}><Text style={s.error}>{account.warnings.join('\n')}</Text><Button secondary label="기기 정리 다시 시도" busy={account.busy} onPress={() => void account.retryCleanup()}/></View> : null}
      <Button label="방문자로 계속 이용하기" onPress={account.continueAsGuest}/>
    </> : account.stage === 'notice' ? <>
      <AccountWithdrawalGuide/>
      <View style={s.card}><Text accessibilityRole="header" style={s.sectionTitle}>기기 내 기록 삭제 · 선택 사항</Text><CheckChoice checked={account.deleteLocal} label="이 기기의 서재·책갈피·즐겨찾기·프로필 초안·임시 검사 입력도 삭제" onPress={() => account.setDeleteLocal(!account.deleteLocal)} disabled={account.busy}/><Text style={s.subtle}>선택하지 않으면 기존 방문자 기록을 보존합니다. 서버의 회원 데이터는 선택과 관계없이 삭제합니다. 이 선택만으로 기록이 삭제되지는 않습니다.</Text></View>
      {account.loading ? <InfoState loading title="계정을 확인하는 중" description="삭제 안내는 위에서 확인할 수 있습니다. 실제 탈퇴는 계정 확인 후 진행할 수 있습니다."/> : account.connected ? <Button label="안내 확인 · 본인 인증" busy={account.busy} onPress={() => void account.begin()}/> : <View style={s.card}><Text style={s.sectionTitle}>안내를 확인한 뒤 로그인해 주세요</Text><Text style={s.body}>현재 방문자로 이용 중이므로 삭제할 서버 계정이 없습니다. 실제 탈퇴를 진행하려면 탈퇴할 기존 계정에 로그인해야 합니다.</Text><Text style={s.subtle}>로그인만으로 기존 방문자 기록이 서버에 저장되거나 삭제되지 않습니다.</Text><Button label="로그인 후 탈퇴 진행" icon="log-in" onPress={account.openLogin}/></View>}
    </> : account.loading ? <InfoState loading title="계정을 확인하는 중"/> : !account.connected ? <View style={s.card}><Text style={s.body}>탈퇴할 계정에 먼저 로그인해 주세요. 방문자 기록은 로그인만으로 서버에 저장되거나 삭제되지 않습니다.</Text><Button label="기존 계정 로그인" onPress={account.openLogin}/></View> : account.stage === 'reauth' ? <>
      <View style={s.card}><Text style={s.sectionTitle}>현재 계정 본인 확인</Text><Text selectable style={s.body}>{account.eligibility?.email}</Text><Text style={s.subtle}>현재 계정에 연결된 Google · Apple 계정으로 안전하게 본인 확인을 진행합니다. 이메일 인증 링크가 필요하지 않습니다.</Text></View>
      {(() => {
        const hasGoogle = Boolean(account.eligibility?.googleLinked);
        const hasApple = Boolean(account.eligibility?.appleLinked);
        const hasPassword = Boolean(account.eligibility?.passwordAvailable);
        const methodCount = Number(hasGoogle) + Number(hasApple) + Number(hasPassword);
        return methodCount > 1 ? <View style={styles.methods}>
          {hasGoogle ? <Button secondary label="Google 본인 확인" disabled={account.busy || account.method === 'google'} onPress={() => account.changeMethod('google')}/> : null}
          {hasApple ? <Button secondary label="Apple 본인 확인" disabled={account.busy || account.method === 'apple'} onPress={() => account.changeMethod('apple')}/> : null}
          {hasPassword ? <Button secondary label="비밀번호 확인" disabled={account.busy || account.method === 'password'} onPress={() => account.changeMethod('password')}/> : null}
        </View> : null;
      })()}
      {account.method === 'google' ? <>
        <Text style={s.subtle}>현재 계정에 연결된 Google 계정으로 본인 확인을 완료합니다. 탈퇴 시 Google 연결 토큰 해제도 함께 처리합니다.</Text>
        <Button label="Google로 재인증하고 최종 확인" busy={account.busy} onPress={() => void account.verify()}/>
      </> : account.method === 'apple' ? <>
        <Text style={s.subtle}>{account.appleNativeAvailable ? '기기의 Apple 계정 인증(Face ID / Touch ID / 암호)으로 본인 확인을 진행하며, 탈퇴 시 Apple 연결도 함께 해제합니다.' : '현재 계정에 연결된 Apple 계정으로 본인 확인을 진행하며, 탈퇴 시 Apple 연결도 함께 해제합니다.'}</Text>
        <Button label="Apple로 재인증하고 최종 확인" busy={account.busy} onPress={() => void account.verify()}/>
      </> : account.method === 'password' ? <>
        <Field label="현재 비밀번호" value={account.password} onChangeText={account.setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} textContentType="password" editable={!account.busy}/>
        <Button label="재인증하고 최종 확인" busy={account.busy} disabled={!account.password} onPress={() => void account.verify()}/>
      </> : <>
        <Button secondary label={account.cooldown > 0 ? `인증 메일 다시 요청 · ${account.cooldown}초` : '이메일 인증코드 받기'} disabled={account.busy || account.cooldown > 0} onPress={() => void account.sendCode()}/>
        <Field label="이메일 숫자 인증코드" value={account.code} onChangeText={account.setCode} keyboardType="number-pad" autoComplete="one-time-code" maxLength={10} editable={!account.busy}/>
        <Text style={s.subtle}>인증 메일에 숫자 코드가 없으면 서비스 운영자가 Supabase 이메일 템플릿에 코드 표시를 설정해야 합니다.</Text>
        <Button label="재인증하고 최종 확인" busy={account.busy} disabled={!account.challenge || !account.code} onPress={() => void account.verify()}/>
      </>}
    </> : <>
      <View style={[s.card, styles.danger]}><Text style={s.sectionTitle}>계정과 데이터를 영구 삭제합니다</Text><Text style={s.body}>로그아웃만 하는 것이 아닙니다. 서버 계정 삭제 이후에는 되돌릴 수 없습니다.</Text><Text style={s.subtle}>{account.deleteLocal ? '기기 내 개인 기록도 삭제하도록 선택했습니다.' : '기존 방문자·기기 내 기록은 보존하도록 선택했습니다.'}</Text><Text style={s.body}>재인증 유효 시간 · {account.expiresIn}초</Text></View>
      <CheckChoice checked={account.understood} label="삭제 범위와 이메일 1년 보유 정책을 확인했습니다" disabled={account.busy} onPress={() => account.setUnderstood(!account.understood)}/>
      <Field label="최종 확인 · ‘회원 탈퇴’를 그대로 입력" value={account.confirmation} onChangeText={account.setConfirmation} autoCorrect={false} maxLength={20} editable={!account.busy}/>
      <Button destructive label="계정 영구 삭제 요청" busy={account.busy} disabled={!account.understood || account.confirmation !== '회원 탈퇴' || account.expiresIn === 0} onPress={() => void account.submit()}/>
      <Button secondary label="다시 본인 인증" disabled={account.busy} onPress={account.restart}/>
    </>}
    {account.error ? <View style={s.row}><Feather name="alert-circle" size={20} color={theme.colors.error}/><Text accessibilityRole="alert" style={[s.error, styles.flex]}>{account.error}</Text></View> : null}
    {account.notice ? <Text accessibilityLiveRegion="polite" style={s.body}>{account.notice}</Text> : null}
    <AppModal visible={account.stage === 'deleting'} animationType="fade" onRequestClose={() => undefined}><AccountSecurityPage fullScreen><InfoState loading title="서버 계정을 삭제하는 중" description="사진 정리와 계정 데이터 삭제 완료를 확인하고 있습니다. 완료될 때까지 앱을 닫지 마세요."/></AccountSecurityPage></AppModal>
  </AccountSecurityPage>;
}
const styles = StyleSheet.create({ methods: { gap: theme.spacing.sm }, hero: { paddingVertical: theme.spacing.md, gap: theme.spacing.sm }, kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.caption, letterSpacing: 1, includeFontPadding: false }, danger: { backgroundColor: theme.colors.dangerSurface, borderColor: theme.colors.error }, choice: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset, paddingVertical: theme.spacing.sm }, flex: { flex: 1, minWidth: 0 } });
