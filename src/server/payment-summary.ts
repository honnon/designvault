import type { PaymentSummary } from '@/types';
import type { Database } from '@/types/database.generated';

type PaymentRow = Pick<
  Database['public']['Tables']['payments']['Row'],
  'id' | 'provider' | 'amount_vnd' | 'amount_usd' | 'currency' | 'status' | 'created_at'
>;

export function toPaymentSummaries(rows: PaymentRow[] | null | undefined): PaymentSummary[] {
  return [...(rows ?? [])]
    .sort((left, right) => right.created_at.localeCompare(left.created_at))
    .map((row) => ({
      id: row.id,
      provider: row.provider,
      amountVnd: row.amount_vnd === null ? undefined : Number(row.amount_vnd),
      amountUsd: row.amount_usd === null ? undefined : Number(row.amount_usd),
      currency: row.currency.toLowerCase() as PaymentSummary['currency'],
      status: row.status as PaymentSummary['status'],
      createdAt: row.created_at,
    }));
}
