import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { useMembershipScreen } from '@/features/account/hooks/useMembershipScreen';
import { BrandMark } from '@/shared/ui/BrandMark';
import { ConsentChecklist } from '@/core/privacy/components/ConsentChecklist';
import { ConsentDetails } from '@/core/privacy/components/ConsentDetails';
import { Button, IconButton, SegmentedTabs } from '@/shared/ui/Controls';
import { AppleLogo, GoogleLogo } from '@/shared/ui/BrandLogos';

interface MembershipScreenProps { }

export function MembershipScreen(_props: MembershipScreenProps) {
  const member = useMembershipScreen();

  return (
    <LinearGradient
      colors={[theme.colors.heroStart, theme.colors.heroMid, theme.colors.heroEnd]}
      locations={[0, 0.72, 1]}
      style={styles.screen}
    >
      <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.safe}>
        <View style={styles.panel}>
          <View style={styles.header}>
            <Text style={styles.headerText}>OBLIGE MEMBERSHIP</Text>
            <IconButton icon="x" label="회원가입 화면 닫기" disabled={member.busy} onPress={member.close} />
          </View>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            enabled={Platform.OS === 'ios'}
            style={styles.screen}
          >
            <ScrollView
              style={styles.screen}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.brand}>
                <BrandMark />
                <Text style={styles.brandCaption}>YOUR WELLNESS, REFINED.</Text>
              </View>

              {/* State A: User is already logged in */}
              {member.user ? (
                <View style={styles.loggedInCard}>
                  <View style={styles.loggedInHeader}>
                    <Feather name="check-circle" size={28} color={theme.colors.success} />
                    <View style={styles.loggedInInfo}>
                      <Text style={styles.loggedInTitle}>현재 로그인 중인 계정</Text>
                      <Text selectable style={styles.loggedInEmail}>
                        {member.userEmail || '소셜 계정 연결됨'}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.description}>
                    오블리주의 멤버십 서비스, 건강 기록 보관 및 LUNE AI를 이용하실 수 있습니다.
                  </Text>
                  <View style={styles.loggedInActions}>
                    <Button
                      label="홈으로 이동"
                      onPress={member.close}
                    />
                    <Button
                      secondary
                      destructive
                      icon="log-out"
                      label="로그아웃"
                      busy={member.busy}
                      disabled={member.busy}
                      onPress={member.logout}
                    />
                  </View>
                </View>
              ) : member.needsConsentConfirmation ? (
                /* State B: User signed in but needs to complete initial consent agreement */
                <>
                  <View style={styles.intro}>
                    <Text accessibilityRole="header" style={styles.title}>
                      서비스 이용 동의
                    </Text>
                    <Text style={styles.description}>
                      오블리주 회원 서비스를 시작하기 위해 필수 약관 동의를 완료해 주세요.
                    </Text>
                  </View>

                  <View style={styles.divider} />
                  <Text accessibilityRole="header" style={styles.sectionTitle}>
                    개인정보 및 이용 동의
                  </Text>
                  <ConsentChecklist
                    choices={member.form.choices}
                    all={member.form.all}
                    disabled={member.busy}
                    onToggle={member.form.toggle}
                    onToggleAll={member.form.toggleAll}
                    onDetail={member.form.openDetail}
                  />
                  <Text style={styles.note}>
                    선택 항목(마케팅·광고)에 동의하지 않아도 모든 핵심 멤버 서비스를 이용할 수 있습니다.
                  </Text>

                  <Button
                    label="동의하고 오블리주 시작하기"
                    busy={member.busy}
                    disabled={member.busy || !member.form.valid}
                    onPress={() => void member.confirmConsentAndContinue()}
                  />
                </>
              ) : (
                /* State C: Normal Sign Up vs Sign In tabs */
                <>
                  <SegmentedTabs<'register' | 'login'>
                    value={member.mode}
                    onChange={member.changeMode}
                    options={[
                      { value: 'register', label: '회원가입' },
                      { value: 'login', label: '로그인' },
                    ]}
                  />

                  <View style={styles.intro}>
                    <Text accessibilityRole="header" style={styles.title}>
                      {member.mode === 'register' ? '나를 위한 멤버십' : '다시 만나는 오블리주'}
                    </Text>
                    <Text style={styles.description}>
                      {member.mode === 'register'
                        ? `${member.feature} 이용을 위해 Apple 또는 Google 계정으로 간편하게 가입해 주세요.`
                        : '기존에 가입하신 Apple 또는 Google 계정으로 로그인해 주세요.'}
                    </Text>
                  </View>

                  <View style={styles.perk}>
                    <Feather name="shield" size={18} color={theme.colors.scoreAccent} />
                    <Text style={styles.perkText}>
                      영상 · 전문 상담 · 맞춤 사운드케어 · 건강 기록 보관
                    </Text>
                  </View>

                  <View style={styles.socialButtonsContainer}>
                    <Button
                      secondary
                      label={member.mode === 'register' ? 'Apple 계정으로 회원가입' : 'Apple 계정으로 로그인'}
                      leftElement={<AppleLogo size={20} color="#FFFFFF" />}
                      busy={member.socialProvider === 'apple'}
                      disabled={member.busy}
                      onPress={member.startApple}
                      style={styles.appleButton}
                    />

                    <Button
                      secondary
                      label={member.mode === 'register' ? 'Google 계정으로 회원가입' : 'Google 계정으로 로그인'}
                      leftElement={<GoogleLogo size={20} />}
                      busy={member.socialProvider === 'google'}
                      disabled={member.busy}
                      onPress={member.startGoogle}
                      style={styles.googleButton}
                    />
                  </View>

                  {member.socialError ? (
                    <Button
                      secondary
                      label="소셜 인증 다시 시도"
                      disabled={member.busy}
                      onPress={member.retrySocial}
                    />
                  ) : null}

                  {member.mode === 'register' ? (
                    <>
                      <View style={styles.divider} />
                      <Text accessibilityRole="header" style={styles.sectionTitle}>
                        개인정보 및 서비스 이용 동의
                      </Text>
                      <ConsentChecklist
                        choices={member.form.choices}
                        all={member.form.all}
                        disabled={member.busy}
                        onToggle={member.form.toggle}
                        onToggleAll={member.form.toggleAll}
                        onDetail={member.form.openDetail}
                      />
                      <Text style={styles.note}>
                        • 필수 항목 동의 후 Apple 또는 Google 계정으로 가입을 진행해 주세요.
                      </Text>
                      <Text style={styles.note}>
                        • 선택 항목(마케팅 활용 및 광고 수신)은 동의하지 않아도 서비스를 정상 이용하실 수 있습니다.
                      </Text>
                    </>
                  ) : (
                    <View style={styles.loginReassurance}>
                      <Text style={styles.note}>
                        • 가입 시 이용하신 소셜 계정으로 로그인하시면 이전 건강 기록과 보관함이 복원됩니다.
                      </Text>
                    </View>
                  )}

                  <Text style={styles.note}>
                    • 방문 중 남긴 서재·책갈피·관심 기관은 기기에 안전하게 보관되며, 자가 검사 데이터는 계정 기록과 분리되어 관리됩니다.
                  </Text>
                </>
              )}

              {member.error ? (
                <View accessibilityRole="alert" style={styles.feedback}>
                  <Feather name="alert-circle" size={20} color={theme.colors.error} />
                  <Text style={styles.error}>{member.error}</Text>
                </View>
              ) : null}

              {member.success ? (
                <View accessibilityLiveRegion="polite" style={styles.feedback}>
                  <Feather name="info" size={20} color={theme.colors.success} />
                  <Text style={styles.success}>{member.success}</Text>
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="공개 콘텐츠 계속 둘러보기"
                disabled={member.busy}
                onPress={member.close}
                style={({ pressed }) => [styles.explore, pressed ? styles.pressed : null]}
              >
                <Text style={styles.exploreText}>공개 콘텐츠 계속 둘러보기</Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
      <ConsentDetails routeScoped detail={member.form.detail} onClose={member.form.closeDetail} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, minHeight: 0 },
  safe: { flex: 1, alignItems: 'center' },
  panel: { flex: 1, minHeight: 0, width: '100%', maxWidth: theme.layout.homeMaxWidth },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.pageInset,
  },
  headerText: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.small,
    letterSpacing: 2,
    includeFontPadding: false,
  },
  content: {
    padding: theme.spacing.pageInset,
    gap: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  brand: {
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  brandCaption: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.small,
    letterSpacing: 2,
    includeFontPadding: false,
  },
  intro: { gap: theme.spacing.sm },
  title: {
    color: theme.colors.text,
    fontSize: theme.type.title,
    fontWeight: '600',
    lineHeight: 34,
    includeFontPadding: false,
  },
  description: {
    color: theme.colors.subtle,
    fontSize: theme.type.body,
    lineHeight: 26,
    includeFontPadding: false,
  },
  perk: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderColor: theme.colors.scoreBorder,
    backgroundColor: theme.colors.scoreSurface,
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
  },
  perkText: {
    flex: 1,
    color: theme.colors.scoreAccent,
    fontSize: theme.type.caption,
    lineHeight: 24,
    includeFontPadding: false,
  },
  socialButtonsContainer: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  appleButton: {
    backgroundColor: '#000000',
    borderColor: '#FFFFFF',
    borderRadius: theme.radii.md,
  },
  googleButton: {
    backgroundColor: theme.colors.expertSurface,
    borderColor: theme.colors.scoreAccent,
    borderRadius: theme.radii.md,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.scoreBorder,
    marginVertical: theme.spacing.sm,
  },
  sectionTitle: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.section,
    fontWeight: '600',
    lineHeight: 28,
    includeFontPadding: false,
  },
  note: {
    color: theme.colors.subtle,
    fontSize: theme.type.caption,
    lineHeight: 24,
    includeFontPadding: false,
  },
  loginReassurance: {
    paddingVertical: theme.spacing.xs,
  },
  loggedInCard: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    backgroundColor: theme.colors.scoreSurface,
    borderWidth: 1,
    borderColor: theme.colors.scoreBorder,
    borderRadius: theme.radii.lg,
  },
  loggedInHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  loggedInInfo: {
    flex: 1,
    minWidth: 0,
    gap: theme.spacing.xs,
  },
  loggedInTitle: {
    color: theme.colors.text,
    fontSize: theme.type.section,
    fontWeight: '600',
    includeFontPadding: false,
  },
  loggedInEmail: {
    color: theme.colors.scoreAccent,
    fontSize: theme.type.body,
    fontWeight: '600',
    includeFontPadding: false,
  },
  loggedInActions: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  feedback: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    backgroundColor: theme.colors.scoreSurface,
    borderRadius: theme.radii.sm,
  },
  error: {
    flex: 1,
    color: theme.colors.error,
    fontSize: theme.type.body,
    lineHeight: 26,
    includeFontPadding: false,
  },
  success: {
    flex: 1,
    color: theme.colors.success,
    fontSize: theme.type.body,
    lineHeight: 26,
    includeFontPadding: false,
  },
  explore: {
    minHeight: theme.layout.controlHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreText: {
    color: theme.colors.subtle,
    fontSize: theme.type.caption,
    textDecorationLine: 'underline',
    includeFontPadding: false,
  },
  pressed: { opacity: 0.65 },
});
