import type { PaymentStatus, ConsultationTimePass } from '@/features/consultation/services/consultationBillingService';
export const paymentStatusLabels: Record<PaymentStatus, string> = { pending: '결제 대기', paid: '결제 완료', failed: '결제 실패', cancelled: '결제 취소', partially_refunded: '부분 환불', refunded: '전액 환불' };
export function formatBillingMoney(amount: number): string { return `${Number(amount).toLocaleString('ko-KR')}원`; }
export function formatBillingDate(value: string | null): string { if (!value) return '미정'; const date = new Date(value); return Number.isNaN(date.getTime()) ? '날짜 확인 필요' : date.toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' }); }
export function formatRemainingTime(seconds: number): string { const total = Math.max(0, Math.floor(seconds)); return `${Math.floor(total / 60).toLocaleString('ko-KR')}분 ${total % 60}초`; }
export function getTimePassStatus(pass: ConsultationTimePass): string {
  if (pass.status === 'revoked') return '사용 중지';
  if (pass.status === 'expired' || (pass.expires_at && Date.parse(pass.expires_at) <= Date.now())) return '기간 만료';
  if (pass.status === 'used' || pass.remaining_seconds <= 0) return '사용 완료';
  return '사용 가능';
}
