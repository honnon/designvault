'use client';

import { useEffect, useMemo, useState } from 'react';
import RequireSeller from '@/components/RequireSeller';
import SellerStudioShell from '@/components/SellerStudioShell';
import { UI_STRINGS } from '@/constants/ui-strings';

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

  return <SellerStudioShell title="Đơn bán & doanh thu" description="Theo dõi các dòng sản phẩm trong đơn. Khách có thể tạo đơn chờ; trang này không xác nhận thanh toán và không thực hiện chuyển tiền.">
    <div className="grid gap-3 sm:grid-cols-3">
      <Metric label="Dòng đơn đã ghi nhận" value={sales.length} />
      <Metric label="Đang chờ xử lý" value={pending.length} />
      <Metric label="Tổng dòng đã thanh toán" value={paid.length} />
    </div>
    <div className="mt-4 rounded-2xl border border-white/10 bg-[#121215] p-5">
      <p className="text-xs uppercase tracking-wide text-[#8E8E93]">TỔNG GIÁ TRỊ DÒNG ĐƠN ĐÃ THANH TOÁN</p>
      <p className="mt-2 font-serif text-3xl font-bold">{grossVnd.toLocaleString('vi-VN')} ₫ <span className="text-lg text-[#A1A1AA]">· ${grossUsd.toFixed(2)}</span></p>
      <p className="mt-2 text-xs leading-5 text-[#8E8E93]">Đây là tổng tiền theo giá snapshot của sản phẩm, chưa trừ phí/chiết khấu ở cấp đơn. Không đồng nghĩa số tiền Seller đã nhận.</p>
    </div>
    <p className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm leading-6 text-amber-100">{UI_STRINGS.payoutNotImplemented} Đối soát, phương thức nhận tiền và chuyển khoản sẽ làm ở giai đoạn sau.</p>
    {error && <p role="alert" className="mt-5 text-sm text-rose-300">{error}</p>}
    <section className="mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#121215]">
      <div className="border-b border-white/10 p-5"><h2 className="font-serif text-2xl">Các dòng đơn hàng</h2></div>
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
