import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { expertBookingStyles as b } from '@/features/consultation/constants/expertBookingStyles';
import { expertBookingNotice } from '@/features/consultation/constants/expertBooking';
import { consultationModeLabel, formatConsultationPrice } from '@/features/consultation/constants/consultation';
import { sharedStyles } from '@/shared/theme/styles';
import { useExpertBookingConfirmation } from '@/features/consultation/hooks/useExpertBookingConfirmation';
import { useExpertProfile } from '@/features/consultation/hooks/useExpertProfile';
import { AccountSecurityPage } from '@/shared/layout/AccountSecurityPage';
import { Button, Field, InfoState } from '@/shared/ui/Controls';
import { ExpertPortrait, ExpertCredentialBadge, ExpertRating } from '@/features/consultation/components/ExpertConsultationUI';
import type { ExpertBookingSelection } from '@/features/consultation/services/expertBookingPreviewService';

interface ExpertBookingSummaryProps { selection: ExpertBookingSelection; dateLabel: string; timeLabel: string; showName?: boolean; }
const ExpertBookingSummary = memo(function ExpertBookingSummary({ selection, dateLabel, timeLabel, showName = false }: ExpertBookingSummaryProps) {
  return <View style={b.panel}><View style={b.row}><Feather name="calendar" size={20} color={theme.colors.scoreAccent}/><Text style={b.title}>예약 희망 일정</Text></View>{showName ? <View style={b.between}><Text style={b.subtle}>상담자</Text><Text style={b.body}>{selection.draft.name.trim()}</Text></View> : null}<Text style={b.body}>{dateLabel}</Text><Text style={b.body}>{timeLabel}</Text><View style={b.between}><Text style={b.subtle}>상담 방식 · 시간</Text><Text style={b.body}>{consultationModeLabel(selection.draft.mode)} · {selection.draft.minutes}분</Text></View><View style={b.rule}/><Text style={b.title}>결제 상세 · 예상 금액</Text><View style={b.between}><Text style={b.subtle}>상담료 · {formatConsultationPrice(selection.quote.rate)} × {selection.draft.minutes}분</Text><Text style={b.body}>{formatConsultationPrice(selection.quote.subtotal)}</Text></View><View style={b.between}><Text style={b.subtle}>추가 수수료 · 예시</Text><Text style={b.body}>{formatConsultationPrice(selection.quote.fee)}</Text></View><View style={b.rule}/><View style={b.between}><Text style={b.title}>총 예상 금액</Text><Text style={b.price}>{formatConsultationPrice(selection.quote.total)}</Text></View><Text style={b.subtle}>확정 견적이나 예약이 아닙니다. 실제 청구는 발생하지 않습니다.</Text></View>;
});
interface BookingExpertIdentityProps { selection: ExpertBookingSelection; }
const BookingExpertIdentity = memo(function BookingExpertIdentity({ selection }: BookingExpertIdentityProps) {
  const profile = useExpertProfile(selection.expert, selection.category);
  return <View style={[b.panel, styles.identity]}><ExpertPortrait expert={selection.expert} compact/><View style={styles.identityCopy}><Text style={b.label}>{profile.categoryName}</Text><Text style={styles.name}>{selection.expert.display_name}</Text><ExpertCredentialBadge expert={selection.expert}/><ExpertRating expert={selection.expert}/>{selection.expert.is_test ? <Text style={b.subtle}>샘플 프로필 · 실제 전문가 아님</Text> : null}</View></View>;
});
interface ExpertBookingConfirmationScreenProps {}
export function ExpertBookingConfirmationScreen(_props: ExpertBookingConfirmationScreenProps) {
  const booking = useExpertBookingConfirmation();
  const selection = booking.selection;
  if (!selection) return <AccountSecurityPage><InfoState title="예약 일정을 먼저 선택해 주세요" description="이 화면은 메모리에만 유지되는 UI 미리보기입니다. 새로고침하거나 계정을 변경하면 선택 내용이 초기화됩니다."/><Button label="전문가 프로필에서 일정 선택" icon="calendar" onPress={booking.edit}/><Button secondary label="전문가 목록 보기" onPress={booking.browse}/></AccountSecurityPage>;
  return <AccountSecurityPage>
    <View style={styles.heading}><Text style={styles.kicker}>OBLIGE · PRIVATE CONSULTATION</Text><View style={b.between}><Text accessibilityRole="header" style={styles.headingTitle}>{booking.stage === 'review' ? '일정 확인, 결제 준비.' : booking.stage === 'stripe' ? 'Stripe 결제 미리보기' : '미리보기를 마쳤습니다.'}</Text><View style={styles.step}><Text style={b.label}>{booking.stage === 'review' ? '01' : booking.stage === 'stripe' ? '02' : '03'} / 03</Text></View></View></View>
    <View style={b.notice}><Feather name="eye" size={20} color={theme.colors.scoreAccent}/><Text style={[b.subtle, sharedStyles.flexText]}>{expertBookingNotice}</Text></View>
    {booking.stage === 'done' ? <><View style={[b.panel, styles.done]}><View style={styles.doneIcon}><Feather name="eye" size={32} color={theme.colors.scoreAccent}/></View><Text style={b.title}>실제 예약·결제는 생성되지 않았습니다</Text><Text style={b.body}>전문가에게 예약이나 알림이 전송되지 않았으며, 카드 청구·상담권·영수증도 발급되지 않았습니다.</Text><Text style={b.subtle}>선택한 일정은 수정할 수 있습니다. 이 미리보기는 앱을 종료하면 초기화됩니다.</Text></View><BookingExpertIdentity selection={selection}/><ExpertBookingSummary selection={selection} dateLabel={booking.dateLabel} timeLabel={booking.timeLabel} showName/><Button label="다른 전문가 둘러보기" onPress={booking.browse}/><Button secondary label="희망 일정 다시 선택" icon="calendar" onPress={booking.edit}/></> : <>
      <BookingExpertIdentity selection={selection}/>
      {booking.stage === 'review' ? <View style={b.panel}><Text style={b.title}>상담자 정보 · 미리보기</Text><Field label="상담자 이름" value={selection.draft.name} onChangeText={booking.setName} placeholder="미리보기용 이름을 입력해 주세요" maxLength={40} autoCorrect={false} autoComplete="off"/><Text style={b.subtle}>이름은 화면 확인용으로 메모리에만 유지됩니다. 서버나 전문가에게 전송하지 않습니다.</Text></View> : null}
      <ExpertBookingSummary selection={selection} dateLabel={booking.dateLabel} timeLabel={booking.timeLabel} showName={booking.stage === 'stripe'}/>
      {booking.stage === 'review' ? <View style={b.panel}><View style={b.row}><Feather name="credit-card" size={24} color={theme.colors.scoreAccent}/><View style={sharedStyles.flexText}><Text style={b.title}>결제 수단</Text><Text style={b.body}>Stripe · 카드 결제</Text></View></View><Text style={b.subtle}>다음 화면은 Stripe Checkout을 참고한 UI입니다. 결제 API와 연결되지 않았습니다.</Text></View> : <View style={[b.panel, styles.checkout]}><View style={b.between}><Text style={styles.stripe}>stripe</Text><View style={b.row}><Feather name="lock" size={16} color={theme.colors.scoreAccent}/><Text style={b.label}>UI ONLY</Text></View></View><Text style={b.title}>카드 결제 화면</Text><View style={styles.cardPlaceholder}><Feather name="credit-card" size={22} color={theme.colors.subtle}/><Text style={[b.body, sharedStyles.flexText]}>카드 번호 입력 영역 · 미연결</Text></View><View style={styles.cardFields}><View style={[styles.cardPlaceholder, styles.cardHalf]}><Text style={b.subtle}>MM / YY</Text></View><View style={[styles.cardPlaceholder, styles.cardHalf]}><Text style={b.subtle}>CVC</Text><Feather name="help-circle" size={18} color={theme.colors.subtle}/></View></View><Text style={b.subtle}>카드 입력은 받지 않으며 저장하지 않습니다. Stripe SDK·API·테스트 결제를 호출하지 않습니다.</Text><Button label={`${formatConsultationPrice(selection.quote.total)} 결제하기 · 미연결`} icon="lock" disabled onPress={() => {}}/><Text style={b.subtle}>실제 결제는 비활성화되어 있습니다. 아래 버튼으로 UI 미리보기만 마칠 수 있습니다.</Text></View>}
      {booking.error ? <View style={b.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text accessibilityRole="alert" style={b.error}>{booking.error}</Text></View> : null}
      {booking.stage === 'review' ? <><Button label="Stripe 결제 화면 보기" icon="arrow-right" disabled={!booking.canContinue} onPress={booking.openStripe}/><Button secondary label="날짜·시간 수정" icon="calendar" onPress={booking.edit}/></> : <><Button label="UI 미리보기 마치기" icon="eye" onPress={booking.finishPreview}/><Button secondary label="예약 내용 다시 확인" icon="arrow-left" onPress={booking.backToReview}/></>}
    </>}
  </AccountSecurityPage>;
}
const styles = StyleSheet.create({
  heading: { gap: theme.spacing.sm }, kicker: { color: theme.colors.scoreAccent, fontSize: theme.type.small, lineHeight: 20, letterSpacing: 1, includeFontPadding: false },
  headingTitle: { color: theme.colors.text, fontSize: theme.type.title, lineHeight: 34, fontWeight: '600', flexShrink: 1, includeFontPadding: false },
  step: { paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.xs, borderWidth: 1, borderColor: theme.colors.expertBorder, borderRadius: theme.radii.pill },
  identity: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.cardInset }, identityCopy: { flex: 1, minWidth: 0, gap: theme.spacing.sm },
  name: { color: theme.colors.text, fontSize: theme.type.mediaTitle, lineHeight: 28, fontWeight: '600', includeFontPadding: false },
  checkout: { borderColor: theme.colors.scoreAccent }, stripe: { color: theme.colors.text, fontSize: theme.type.title, fontWeight: '700', lineHeight: 32, includeFontPadding: false },
  cardPlaceholder: { minHeight: theme.layout.controlHeight, borderWidth: 1, borderColor: theme.colors.expertBorder, borderRadius: theme.radii.sm, padding: theme.spacing.cardInset, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, backgroundColor: theme.colors.input },
  cardFields: { flexDirection: 'row', gap: theme.spacing.sm }, cardHalf: { flex: 1, minWidth: 0, justifyContent: 'space-between' },
  done: { gap: theme.spacing.md }, doneIcon: { width: theme.layout.soundPlaySize, height: theme.layout.soundPlaySize, backgroundColor: theme.colors.expertBadge, borderRadius: theme.radii.pill, alignItems: 'center', justifyContent: 'center' },
});
