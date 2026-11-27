import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { hearingStyles as s } from '@/features/hearing/constants/hearingStyles';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
import type { HearingResult } from '@/features/hearing/constants/hearingTest';
import type { useHearingEmailVerification } from '@/features/hearing/hooks/useHearingEmailVerification';
import { useHearingReportEmail } from '@/features/hearing/hooks/useHearingReportEmail';
import { HearingButton, HearingCheck } from '@/features/hearing/components/HearingTestUI';

interface HearingEmailDeliveryCardProps {
  result: HearingResult;
  verification: ReturnType<typeof useHearingEmailVerification>;
  parentBusy?: boolean;
}

export const HearingEmailDeliveryCard = memo(function HearingEmailDeliveryCard({
  result,
  verification,
  parentBusy = false,
}: HearingEmailDeliveryCardProps) {
  const membership = useMembershipAccess();
  const mail = useHearingReportEmail(result, verification);
  const busy = parentBusy || mail.busy;
  const recipientDisplay = verification.accountEmail || result.profile.email;

  const buttonLabel = mail.alreadySent
    ? `${mail.variant === 'summary' ? '요약 리포트' : '상세 기록'} 발송 완료`
    : mail.cooldown > 0
      ? `${mail.cooldown}초 후 발송 가능`
      : mail.variant === 'summary'
        ? '한 페이지 요약 이메일로 받기'
        : '상세 기록 이메일로 받기';

  return (
    <View style={s.card}>
      <View style={s.row}>
        <Feather name="mail" size={20} color={theme.colors.hearingAccent} />
        <Text style={s.kicker}>EMAIL DELIVERY · VERIFIED OWN ACCOUNT</Text>
      </View>
      <Text style={s.section}>이메일로 결과 받기</Text>
      <Text style={s.body}>
        별도 동의 후 Supabase 인증 세션을 확인하여 인증된 본인 계정 이메일로만 결과를 발송합니다. 제3자 주소로는 발송되지 않습니다.
      </Text>
      <Text style={s.caption}>수신 대상: {recipientDisplay || '로그인 계정 이메일 필요'}</Text>

      {!verification.signedIn ? (
        <>
          <Text style={s.caption}>
            비회원 상태에서는 이메일로 발송할 수 없습니다. 회원가입·로그인 및 계정 이메일 인증 후 이용해 주세요. (로그인 시 현재 임시 응답은 초기화되므로 먼저 공유·PDF로 보관하세요.)
          </Text>
          <HearingButton
            secondary
            label="회원가입 · 로그인"
            icon="log-in"
            disabled={busy}
            onPress={() => membership.openMembership('청력 결과 이메일 발송')}
          />
        </>
      ) : !verification.matchesAccount ? (
        <Text style={s.caption}>
          기본정보의 이메일({result.profile.email})이 현재 로그인 계정({verification.accountEmail})과 다릅니다. 개인정보 보호를 위해 본인 계정 이메일로 작성한 기록만 발송할 수 있습니다.
        </Text>
      ) : !verification.verified ? (
        <Text style={s.caption}>
          위의 ‘이메일 인증’ 카드에서 계정 이메일 인증을 완료하면 결과 이메일을 발송할 수 있습니다.
        </Text>
      ) : (
        <>
          <View style={styles.segments}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: mail.variant === 'summary' }}
              disabled={busy}
              onPress={() => mail.selectVariant('summary')}
              style={[styles.segment, mail.variant === 'summary' ? styles.segmentActive : null]}
            >
              <Text style={[styles.segmentTitle, mail.variant === 'summary' ? styles.segmentTitleActive : null]}>
                요약 리포트
              </Text>
              <Text style={s.caption}>식별정보 제외 · 핵심 지표 3종</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: mail.variant === 'detailed' }}
              disabled={busy}
              onPress={() => mail.selectVariant('detailed')}
              style={[styles.segment, mail.variant === 'detailed' ? styles.segmentActive : null]}
            >
              <Text style={[styles.segmentTitle, mail.variant === 'detailed' ? styles.segmentTitleActive : null]}>
                상세 기록
              </Text>
              <Text style={s.caption}>주파수별 귀 응답 포함</Text>
            </Pressable>
          </View>

          <Text style={s.caption}>
            개인정보 처리 고지: 동의 시 선택한 리포트 내용이 Supabase Edge Function과 설정된 공식 메일 서버를 거쳐 {verification.accountEmail} 주소로만 전송되며, 발송 서버는 건강 기록을 별도 보관하지 않습니다.
          </Text>

          <HearingCheck
            label={`${mail.variant === 'summary' ? '한 페이지 요약' : '상세 기록'} 결과를 ${verification.accountEmail}로 전송하는 데 동의합니다.`}
            value={mail.emailConsent}
            onChange={mail.toggleConsent}
          />

          <HearingButton
            label={buttonLabel}
            icon={mail.alreadySent ? 'check-circle' : 'send'}
            busy={mail.busy}
            disabled={!mail.canSend || parentBusy}
            onPress={() => void mail.send()}
          />
        </>
      )}

      {mail.error ? (
        <View style={s.row}>
          <Feather name="alert-circle" size={18} color={theme.colors.error} />
          <Text accessibilityLiveRegion="polite" style={[s.error, s.flex]}>
            {mail.error}
          </Text>
        </View>
      ) : null}

      {mail.notice ? (
        <Text accessibilityLiveRegion="polite" style={s.caption}>
          {mail.notice}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', gap: theme.spacing.sm },
  segment: {
    flex: 1,
    minWidth: 0,
    minHeight: theme.layout.controlHeight,
    padding: theme.spacing.md,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: theme.colors.hearingBorder,
    backgroundColor: theme.colors.hearingSurface,
    gap: theme.spacing.xs,
  },
  segmentActive: {
    borderColor: theme.colors.hearingAccent,
    backgroundColor: theme.colors.hearingRaised,
  },
  segmentTitle: {
    color: theme.colors.hearingSubtle,
    fontSize: theme.type.body,
    fontWeight: '600',
  },
  segmentTitleActive: {
    color: theme.colors.hearingText,
  },
});
