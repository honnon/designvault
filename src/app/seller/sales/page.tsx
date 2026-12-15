'use client';

import { useEffect, useMemo, useState } from 'react';
import RequireSeller from '@/components/RequireSeller';
import SellerStudioShell from '@/components/SellerStudioShell';

type Sale = { id: string; orderId: string; productId: string; title: string; quantity: number; amountVnd: number; amountUsd: number; currency?: string; status: string; paymentStatus: string; createdAt: string };

export default function SellerSalesPage() { return <RequireSeller><SalesContent /></RequireSeller>; }

function SalesContent() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch('/api/seller/sales', { cache: 'no-store' })
      .then(async (response) => { const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.error ?? 'Không thể tải đơn bán.'); setSales(data.sales ?? []); })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Không thể tải đơn bán.'))
      .finally(() => setLoading(false));
  }, []);
  const paid = useMemo(() => sales.filter((sale) => sale.status === 'completed' && sale.paymentStatus === 'paid'), [sales]);
  const pending = sales.filter((sale) => sale.status === 'pending' || sale.paymentStatus === 'pending');
  const grossVnd = paid.reduce((sum, sale) => sum + sale.amountVnd, 0);
  const grossUsd = paid.reduce((sum, sale) => sum + sale.amountUsd, 0);

  return <SellerStudioShell title="Đơn bán" description="Đơn hàng và doanh thu đã ghi nhận.">
    <div className="grid gap-3 sm:grid-cols-3">
      <Metric label="Sản phẩm trong đơn" value={sales.length} />
      <Metric label="Đơn đang chờ" value={pending.length} />
      <Metric label="Đã thanh toán" value={paid.length} />
    </div>
    <div className="mt-4 rounded-2xl border border-white/10 bg-[#121215] p-5">
      <p className="text-xs font-medium text-[#8E8E93]">Tổng giá trị đã thanh toán</p>
      <p className="mt-2 break-words font-serif text-2xl font-bold tabular-nums sm:text-3xl">{grossVnd.toLocaleString('vi-VN')} ₫ <span className="text-base text-[#A1A1AA] sm:text-lg">· ${grossUsd.toFixed(2)}</span></p>
      <p className="mt-1 text-xs leading-5 text-[#8E8E93]">Theo giá sản phẩm, chưa trừ phí và chưa phải tiền đã nhận.</p>
    </div>
    {error && <p role="alert" className="mt-5 text-sm text-rose-300">{error}</p>}
    <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#121215]">
      <div className="border-b border-white/10 p-4 sm:p-5"><h2 className="font-serif text-xl sm:text-2xl">Chi tiết đơn</h2></div>
      {loading ? <p className="p-5 text-sm text-[#8E8E93]">Đang tải…</p> : sales.length ? <div className="divide-y divide-white/10">
        {sales.map((sale) => <article key={sale.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0"><p className="font-medium">{sale.title} <span className="text-[#A1A1AA]">× {sale.quantity}</span></p><p className="mt-1 text-xs text-[#8E8E93]">Đơn {sale.orderId} · {new Date(sale.createdAt).toLocaleString('vi-VN')}</p></div>
          <div className="flex shrink-0 items-center gap-3"><div className="text-right text-sm font-semibold">{sale.currency === 'USD' ? `$${sale.amountUsd.toFixed(2)}` : `${sale.amountVnd.toLocaleString('vi-VN')} ₫`}</div><span className={`rounded-full border px-2.5 py-1 text-[11px] ${sale.paymentStatus === 'paid' ? 'border-emerald-300/20 text-emerald-200' : sale.paymentStatus === 'failed' ? 'border-rose-300/20 text-rose-200' : 'border-amber-200/20 text-amber-100'}`}>{sale.paymentStatus === 'paid' ? 'Đã thanh toán' : sale.paymentStatus === 'failed' ? 'Thanh toán lỗi' : sale.status === 'cancelled' ? 'Đã hủy' : 'Đơn chờ'}</span></div>
        </article>)}
      </div> : <p className="p-6 text-sm text-[#8E8E93]">Chưa có đơn hàng của sản phẩm bạn.</p>}
    </section>
  </SellerStudioShell>;
}

function Metric({ label, value }: { label: string; value: number }) { return <div className="rounded-2xl border border-white/10 bg-[#121215] p-5"><p className="text-sm text-[#A1A1AA]">{label}</p><p className="mt-3 font-serif text-3xl font-bold">{value.toLocaleString('vi-VN')}</p></div>; }
