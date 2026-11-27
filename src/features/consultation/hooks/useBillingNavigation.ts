import { useCallback } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { useConsultationBilling } from '@/features/consultation/hooks/useConsultationBilling';
import { useMembershipAccess } from '@/core/auth/hooks/useMembershipAccess';
export function useBillingNavigation(refreshOnFocus = false) {
  const router = useRouter();
  const billing = useConsultationBilling();
  const access = useMembershipAccess();
  useFocusEffect(useCallback(() => { if (refreshOnFocus) void billing.refresh(); }, [refreshOnFocus, billing.refresh]));
  const openWallet = useCallback(() => access.requireMember(() => router.push('/(tabs)/consultation-wallet'), '잔액 · 상담권 · 잔여 시간'), [access.requireMember, router]);
  const openPayments = useCallback(() => access.requireMember(() => router.push('/(tabs)/consultation-payments'), '결제 내역 · 영수증'), [access.requireMember, router]);
  const openReceipt = useCallback((id: string) => router.push({ pathname: '/(tabs)/consultation-receipt', params: { id } }), [router]);
  const back = useCallback(() => router.navigate('/(tabs)/account'), [router]);
  return { ...billing, openWallet, openPayments, openReceipt, back };
}
