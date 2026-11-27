import React, { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { theme } from '@/shared/theme/theme';
import { sharedStyles } from '@/shared/theme/styles';
import { useBillingNavigation } from '@/features/consultation/hooks/useBillingNavigation';
interface AccountBillingLinksProps { }
export const AccountBillingLinks = memo(function AccountBillingLinks(_props: AccountBillingLinksProps) {
  const billing = useBillingNavigation();
  return <View style={styles.panel}>
    <Pressable accessibilityRole="button" accessibilityLabel="잔액 상담권 잔여시간 페이지 열기" onPress={billing.openWallet} style={({ pressed }) => [styles.row, pressed ? sharedStyles.pressed : null]}><View style={styles.icon}><Feather name="clock" size={22} color={theme.colors.scoreAccent}/></View><View style={sharedStyles.flexText}><Text style={sharedStyles.sectionTitle}>잔액 · 상담권 · 잔여 시간</Text><Text style={sharedStyles.subtle}>나의 상담 이용 현황</Text></View><Feather name="chevron-right" size={20} color={theme.colors.scoreAccent}/></Pressable>
    <View style={styles.divider}/>
    <Pressable accessibilityRole="button" accessibilityLabel="결제 내역 영수증 페이지 열기" onPress={billing.openPayments} style={({ pressed }) => [styles.row, pressed ? sharedStyles.pressed : null]}><View style={styles.icon}><Feather name="file-text" size={22} color={theme.colors.scoreAccent}/></View><View style={sharedStyles.flexText}><Text style={sharedStyles.sectionTitle}>결제 내역 · 영수증</Text><Text style={sharedStyles.subtle}>결제 확인 및 PDF 저장</Text></View><Feather name="chevron-right" size={20} color={theme.colors.scoreAccent}/></Pressable>
  </View>;
});
const styles = StyleSheet.create({ panel: { borderRadius: theme.radii.md, backgroundColor: theme.colors.expertSurface, borderWidth: 1, borderColor: theme.colors.scoreBorder, overflow: 'hidden' }, row: { minHeight: theme.layout.controlHeight, padding: theme.spacing.md, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.cardInset }, icon: { width: theme.layout.controlHeight, height: theme.layout.controlHeight, borderRadius: theme.radii.sm, backgroundColor: theme.colors.expertBadge, alignItems: 'center', justifyContent: 'center' }, divider: { height: 1, backgroundColor: theme.colors.scoreBorder, marginHorizontal: theme.spacing.md } });
