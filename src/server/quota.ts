type QuotaRow = {
  downloads_used: number;
  period_end: string;
};

export function firstRelated<T>(related: T | T[] | null | undefined): T | undefined {
  return Array.isArray(related) ? related[0] : related ?? undefined;
}

export function toQuotaView(quota: QuotaRow | null | undefined, downloadLimit: number) {
  const now = new Date();
  const periodEnd = quota?.period_end ? new Date(quota.period_end) : undefined;
  const needsReset = !periodEnd || Number.isNaN(periodEnd.getTime()) || periodEnd <= now;
  const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  return {
    downloadLimit,
    downloadsUsed: needsReset ? 0 : quota?.downloads_used ?? 0,
    resetAt: needsReset ? nextMonth.toISOString() : periodEnd.toISOString(),
  };
}
