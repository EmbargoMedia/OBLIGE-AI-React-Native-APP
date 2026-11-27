import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { careLoungeStyles as s } from '@/features/care/constants/careLoungeStyles';
import type { WelfareBenefit } from '@/features/care/constants/careLounge';
import { Button } from '@/shared/ui/Controls';
interface BenefitDetailProps { label: string; value: string; }
const BenefitDetail = memo(function BenefitDetail({ label, value }: BenefitDetailProps) { return <View style={styles.detail}><Text style={s.small}>{label}</Text><Text style={s.body}>{value}</Text></View>; });
interface WelfareBenefitCardProps { benefit: WelfareBenefit; expanded: boolean; busy: boolean; onToggle: () => void; onOpenSource: () => void; }
export const WelfareBenefitCard = memo(function WelfareBenefitCard({ benefit, expanded, busy, onToggle, onOpenSource }: WelfareBenefitCardProps) {
  return <View style={[s.card, expanded ? styles.expanded : null]}>
    <Pressable accessibilityRole="button" accessibilityLabel={`${benefit.title} 지원 대상과 신청 방법 ${expanded ? '접기' : '보기'}`} accessibilityState={{ expanded }} onPress={onToggle} style={({ pressed }) => [styles.header, pressed ? s.pressed : null]}>
      <View style={s.icon}><Feather name={benefit.category === 'hearing' ? 'headphones' : benefit.category === 'living' ? 'gift' : 'heart'} size={22} color={theme.colors.scoreAccent}/></View><View style={s.flex}><Text style={s.kicker}>{benefit.categoryLabel}</Text><Text style={s.heading}>{benefit.title}</Text></View><Feather name={expanded ? 'chevron-up' : 'chevron-down'} size={20} color={theme.colors.scoreAccent}/>
    </Pressable>
    <Text style={s.body}>{benefit.summary}</Text>
    {expanded ? <View style={styles.details}><View style={s.divider}/><BenefitDetail label="지원 대상" value={benefit.audience}/><BenefitDetail label="지원 내용" value={benefit.support}/><BenefitDetail label="신청 방법" value={benefit.application}/><BenefitDetail label="준비할 서류 · 정보" value={benefit.preparation}/><View style={s.notice}><Feather name="info" size={18} color={theme.colors.scoreAccent}/><Text style={[s.subtle, s.flex]}>{benefit.caution}</Text></View><Text style={s.subtle}>출처: {benefit.sourceName}</Text><Button secondary label="공식 안내 보기 · 외부 링크" icon="external-link" busy={busy} onPress={onOpenSource}/></View> : <Pressable accessibilityRole="button" accessibilityLabel={`${benefit.title} 자세히 보기`} onPress={onToggle} style={({ pressed }) => [styles.more, pressed ? s.pressed : null]}><Text style={s.small}>대상 · 신청 방법 확인</Text><Feather name="arrow-right" size={16} color={theme.colors.scoreAccent}/></Pressable>}
  </View>;
});
const styles = StyleSheet.create({ header: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset }, expanded: { borderColor: theme.colors.scoreAccent }, detail: { gap: theme.spacing.xs }, details: { gap: theme.spacing.md }, more: { minHeight: theme.layout.controlHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm } });
