import React, { memo, useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { expertBookingStyles as b } from '@/features/consultation/constants/expertBookingStyles';
import { expertBookingDurations, expertBookingModes, expertBookingNotice } from '@/features/consultation/constants/expertBooking';
import { formatConsultationPrice } from '@/features/consultation/constants/consultation';
import { Button, IconButton, SegmentedTabs } from '@/shared/ui/Controls';
import type { ExpertBookingView } from '@/features/consultation/hooks/useExpertBooking';
import type { ExpertBookingDay } from '@/features/consultation/services/expertBookingPreviewService';

interface ExpertBookingScheduleProps { booking: ExpertBookingView; }
export const ExpertBookingSchedule = memo(function ExpertBookingSchedule({ booking }: ExpertBookingScheduleProps) {
  const renderDay = useCallback(({ item }: { item: ExpertBookingDay }) => {
    const selected = booking.draft.date === item.value;
    return <Pressable accessibilityRole="button" accessibilityLabel={`${item.label} 상담 희망 날짜 선택`} accessibilityState={{ selected }} onPress={() => booking.setDate(item.value)} style={({ pressed }) => [styles.day, selected ? styles.selected : null, pressed ? b.pressed : null]}><Text style={[styles.weekday, selected ? styles.selectedText : null]}>{item.weekday}</Text><Text style={[styles.dayNumber, selected ? styles.selectedText : null]}>{item.day}</Text></Pressable>;
  }, [booking.draft.date, booking.setDate]);
  const renderTime = useCallback(({ item }: { item: { value: string; disabled: boolean } }) => {
    const selected = booking.draft.time === item.value;
    return <Pressable accessibilityRole="button" accessibilityLabel={`${item.value} 상담 희망 시간 선택`} accessibilityState={{ selected, disabled: item.disabled }} disabled={item.disabled} onPress={() => booking.setTime(item.value)} style={({ pressed }) => [styles.time, selected ? styles.selected : null, item.disabled ? styles.disabled : null, pressed ? b.pressed : null]}><Text style={[styles.timeText, selected ? styles.selectedText : null]}>{item.value}</Text></Pressable>;
  }, [booking.draft.time, booking.setTime]);
  return <View style={[b.panel, styles.schedule]}>
    <View style={b.between}><View style={b.row}><Feather name="calendar" size={22} color={theme.colors.scoreAccent}/><Text accessibilityRole="header" style={b.title}>상담 예약</Text></View><View style={styles.badge}><Text style={b.label}>UI 미리보기</Text></View></View>
    <View style={b.notice}><Feather name="info" size={18} color={theme.colors.scoreAccent}/><Text style={[b.subtle, styles.flex]}>{expertBookingNotice}</Text></View>
    <View style={styles.block}><Text style={b.label}>상담 방식</Text><SegmentedTabs value={booking.draft.mode} onChange={booking.setMode} options={expertBookingModes}/></View>
    <View style={styles.block}><View style={b.between}><Text style={b.title}>예약 날짜 선택</Text><View style={b.row}><IconButton icon="chevron-left" label="이전 7일" disabled={!booking.canPrevious} onPress={booking.previousPage}/><IconButton icon="chevron-right" label="다음 7일" disabled={!booking.canNext} onPress={booking.nextPage}/></View></View><Text accessibilityLiveRegion="polite" style={b.subtle}>{booking.rangeLabel} · 한국 시간 기준</Text><View style={styles.dayRail}><FlatList key={`dates-${booking.page}`} horizontal data={booking.visibleDays} keyExtractor={item => item.value} renderItem={renderDay} showsHorizontalScrollIndicator={false} style={styles.dayList} contentContainerStyle={styles.dates}/></View></View>
    <View style={styles.block}><Text style={b.title}>예약 시간 선택</Text><Text style={b.subtle}>{booking.draft.date ? '선택 시간은 예시입니다. 지난 시간은 선택할 수 없습니다.' : '먼저 희망 날짜를 선택해 주세요.'}</Text><FlatList data={booking.timeOptions} keyExtractor={item => item.value} renderItem={renderTime} numColumns={3} scrollEnabled={false} columnWrapperStyle={styles.timeRow} contentContainerStyle={styles.times}/></View>
    <View style={styles.block}><Text style={b.label}>상담 시간</Text><SegmentedTabs value={String(booking.draft.minutes)} onChange={booking.setMinutes} options={expertBookingDurations}/></View>
    <View style={b.rule}/><View style={styles.block}><Text style={b.label}>선택한 희망 일정</Text><Text accessibilityLiveRegion="polite" style={b.body}>{booking.dateLabel}</Text><Text accessibilityLiveRegion="polite" style={b.body}>{booking.timeLabel} · {booking.draft.minutes}분</Text><View style={b.between}><Text style={b.subtle}>예상 상담 금액</Text><Text accessibilityLiveRegion="polite" style={b.price}>{booking.quote ? formatConsultationPrice(booking.quote.total) : '요금 확인 필요'}</Text></View><Text style={b.subtle}>Stripe 카드 결제 화면에서 확인 · 실제 청구 없음</Text></View>
    <Button label="상담 예약 · 결제 확인" icon="arrow-right" disabled={!booking.canReview} onPress={booking.review}/>
    <Text style={b.subtle}>날짜와 시간을 선택하면 예약·결제 확인 화면을 열 수 있습니다.</Text>
    {booking.error ? <View style={b.row}><Feather name="alert-circle" size={18} color={theme.colors.error}/><Text accessibilityRole="alert" style={b.error}>{booking.error}</Text></View> : null}
  </View>;
});
const styles = StyleSheet.create({
  schedule: { borderColor: theme.colors.scoreAccent },
  badge: { backgroundColor: theme.colors.expertBadge, paddingHorizontal: theme.spacing.cardInset, paddingVertical: theme.spacing.xs, borderRadius: theme.radii.pill },
  block: { gap: theme.spacing.sm }, flex: { flex: 1, minWidth: 0 },
  dayRail: { minHeight: theme.layout.controlHeight + theme.spacing.heroInset, justifyContent: 'center', paddingVertical: theme.spacing.xs },
  dayList: { flexGrow: 0 }, dates: { gap: theme.spacing.sm, alignItems: 'center' },
  day: { minWidth: theme.layout.controlHeight + theme.spacing.md, minHeight: theme.layout.controlHeight + theme.spacing.xl, padding: theme.spacing.cardInset, borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.expertBadge, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.xs },
  weekday: { color: theme.colors.subtle, fontSize: theme.type.caption, lineHeight: 22, includeFontPadding: false },
  dayNumber: { color: theme.colors.text, fontSize: theme.type.title, fontWeight: '600', lineHeight: 32, includeFontPadding: false },
  selected: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primaryLight }, selectedText: { color: theme.colors.white },
  times: { gap: theme.spacing.sm }, timeRow: { gap: theme.spacing.sm },
  time: { flex: 1, minHeight: theme.layout.controlHeight, paddingHorizontal: theme.spacing.xs, paddingVertical: theme.spacing.sm, borderRadius: theme.radii.sm, borderWidth: 1, borderColor: theme.colors.expertBorder, backgroundColor: theme.colors.expertBadge, justifyContent: 'center', alignItems: 'center' },
  timeText: { color: theme.colors.text, fontSize: theme.type.body, lineHeight: 26, fontWeight: '500', includeFontPadding: false },
  disabled: { opacity: 0.4 },
});
