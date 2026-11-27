import { getSupabaseClient } from '@/core/supabase/supabaseClient';
export interface WalletSummary { balanceKrw: number; remainingSeconds: number; activePassCount: number; }
export interface WalletEntry { id: string; entry_kind: 'credit' | 'usage' | 'refund' | 'adjustment'; amount_krw: number; description: string; is_test: boolean; created_at: string; }
export interface ConsultationTimePass { id: string; title: string; consultation_mode: 'chat' | 'video'; total_seconds: number; remaining_seconds: number; status: 'active' | 'used' | 'expired' | 'revoked'; is_test: boolean; expires_at: string | null; created_at: string; }
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'partially_refunded' | 'refunded';
export interface ConsultationPayment { id: string; user_id: string; provider: string; provider_payment_id: string; description: string; currency: string; amount_krw: number; refunded_amount_krw: number; status: PaymentStatus; is_test: boolean; paid_at: string | null; receipt_pdf_path: string | null; created_at: string; }
export const emptyWalletSummary: WalletSummary = { balanceKrw: 0, remainingSeconds: 0, activePassCount: 0 };
export interface BillingPage<T> { items: T[]; nextOffset: number | null; }
const pageSize = 30;
export async function getWalletSummary(): Promise<WalletSummary> {
  const { data, error } = await getSupabaseClient().rpc('get_consultation_wallet_summary');
  if (error) throw error;
  const summary = data?.[0];
  if (!summary) throw new Error('잔액 정보를 불러오지 못했습니다.');
  return { balanceKrw: Number(summary.balance_krw), remainingSeconds: Number(summary.remaining_seconds), activePassCount: Number(summary.active_pass_count) };
}
export async function getWalletEntries(userId: string, offset = 0): Promise<BillingPage<WalletEntry>> {
  const { data, error } = await getSupabaseClient().from('consultation_wallet_ledger').select('id,entry_kind,amount_krw,description,is_test,created_at').eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize);
  if (error) throw error;
  const items = (data ?? []).slice(0, pageSize).map(item => ({ ...item, amount_krw: Number(item.amount_krw) })) as WalletEntry[];
  return { items, nextOffset: (data?.length ?? 0) > pageSize ? offset + pageSize : null };
}
export async function getTimePasses(userId: string, offset = 0): Promise<BillingPage<ConsultationTimePass>> {
  const { data, error } = await getSupabaseClient().from('consultation_time_passes').select('id,title,consultation_mode,total_seconds,remaining_seconds,status,is_test,expires_at,created_at').eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize);
  if (error) throw error;
  return { items: (data ?? []).slice(0, pageSize) as ConsultationTimePass[], nextOffset: (data?.length ?? 0) > pageSize ? offset + pageSize : null };
}
export async function getPayments(userId: string, offset = 0): Promise<BillingPage<ConsultationPayment>> {
  const { data, error } = await getSupabaseClient().from('consultation_payments').select('id,user_id,provider,provider_payment_id,description,currency,amount_krw,refunded_amount_krw,status,is_test,paid_at,receipt_pdf_path,created_at').eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false }).range(offset, offset + pageSize);
  if (error) throw error;
  const items = (data ?? []).slice(0, pageSize).map(item => ({ ...item, amount_krw: Number(item.amount_krw), refunded_amount_krw: Number(item.refunded_amount_krw) })) as ConsultationPayment[];
  return { items, nextOffset: (data?.length ?? 0) > pageSize ? offset + pageSize : null };
}
export async function getPayment(userId: string, id: string): Promise<ConsultationPayment> {
  const { data, error } = await getSupabaseClient().from('consultation_payments').select('*').eq('user_id', userId).eq('id', id).single();
  if (error) throw error;
  return { ...data, amount_krw: Number(data.amount_krw), refunded_amount_krw: Number(data.refunded_amount_krw) } as ConsultationPayment;
}
export function canDownloadReceipt(payment: ConsultationPayment): boolean { return Boolean(payment.receipt_pdf_path && ['paid', 'partially_refunded', 'refunded'].includes(payment.status)); }
export async function getReceiptDownload(userId: string, id: string): Promise<{ url: string; filename: string }> {
  const payment = await getPayment(userId, id);
  const path = payment.receipt_pdf_path;
  if (!canDownloadReceipt(payment) || !path || !path.startsWith(`${userId}/`) || path.includes('..') || !path.endsWith('.pdf')) throw new Error('이 결제의 PDF 영수증이 아직 발급되지 않았습니다.');
  const filename = `OBLIGE-${payment.is_test ? 'TEST-' : ''}receipt-${payment.id}.pdf`;
  const { data, error } = await getSupabaseClient().storage.from('consultation-receipts').createSignedUrl(path, 60, { download: filename });
  if (error) throw error;
  return { url: data.signedUrl, filename };
}
