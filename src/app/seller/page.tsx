'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import RequireAuth from '@/components/RequireAuth';
import SellerStudioShell from '@/components/SellerStudioShell';
import SiteLayout from '@/components/SiteLayout';
import { useAuth } from '@/context/AuthContext';

type Dashboard = {
  products: { total: number; draft: number; pending: number; published: number; archived: number; rejected?: number; downloads: number };
  sales: { orderLines: number; paidLines: number; pendingLines: number; grossVnd: number; grossUsd: number };
  recentSales: Array<{ id: string; orderId: string; title: string; quantity: number; amountVnd: number; amountUsd: number; currency?: string; status: string; paymentStatus: string; createdAt: string }>;
  recentProducts: Array<{ id: string; title: string; status?: string; download_count?: number; downloads?: number; created_at?: string; createdAt?: string }>;
};

export default function SellerPage() {
  return <RequireAuth><SellerContent /></RequireAuth>;
}

function SellerContent() {
  const { user } = useAuth();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!['seller', 'admin'].includes(user?.role ?? '')) return;
    fetch('/api/seller/dashboard', { cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.error ?? 'Không thể tải Seller Studio.');
        return body as Dashboard;
      })
      .then(setData)
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Không thể tải Seller Studio.'));
  }, [user?.role]);

  if (!['seller', 'admin'].includes(user?.role ?? '')) {
    return <SiteLayout><section className="site-container">
      <p className="text-xs uppercase tracking-[0.2em] text-[#06B6D4]">SELLER PROGRAM</p>
      <h1 className="mt-3 font-serif text-4xl font-bold">Bắt đầu bán tài nguyên</h1>
      <p className="mt-4 max-w-2xl text-[#A1A1AA]">Bạn dùng tài khoản thành viên hiện tại để gửi yêu cầu. Sau khi Admin duyệt, quyền Seller được thêm vào chính tài khoản này.</p>
      <Link href="/seller/apply" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">Đăng ký hoặc xem trạng thái</Link>
    </section></SiteLayout>;
  }

  return <SellerStudioShell title="Tổng quan cửa hàng" description={`Đang đăng nhập bằng ${user?.email ?? 'tài khoản Seller'}${user?.role === 'admin' ? ' · quyền Admin' : ''}. Theo dõi sản phẩm, đơn chờ và lượt tải tại đây.`}>
    {error && <div role="alert" className="rounded-xl border border-rose-400/30 bg-rose-950/20 p-4 text-sm text-rose-200">{error}</div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Metric label="Tổng sản phẩm" value={data?.products.total} detail={`${data?.products.published ?? 0} đã xuất bản`} />
      <Metric label="Cần xử lý" value={(data?.products.draft ?? 0) + (data?.products.rejected ?? 0)} detail={`${data?.products.pending ?? 0} đang chờ duyệt`} />
      <Metric label="Đơn hàng" value={data?.sales.orderLines} detail={`${data?.sales.pendingLines ?? 0} dòng đơn đang chờ`} />
      <Metric label="Lượt tải" value={data?.products.downloads} detail="Tổng trên sản phẩm của bạn" />
    </div>

    <div className="mt-6 flex flex-wrap gap-3">
      <Link href="/seller/products/new" className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">+ Tạo sản phẩm</Link>
      <Link href="/seller/products" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-5 text-sm hover:border-white/40">Quản lý sản phẩm</Link>
      <Link href="/seller/sales" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-5 text-sm hover:border-white/40">Xem đơn bán</Link>
    </div>

    <div className="mt-8 grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl border border-white/10 bg-[#121215] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><h2 className="font-serif text-2xl">Sản phẩm gần đây</h2><Link className="text-sm text-cyan-300" href="/seller/products">Tất cả</Link></div>
        <div className="mt-4 divide-y divide-white/10">
          {data?.recentProducts.map((product) => <Link key={product.id} href={`/seller/products/${encodeURIComponent(product.id)}/edit`} className="flex min-h-14 items-center justify-between gap-3 py-3 hover:text-cyan-100"><span className="truncate text-sm">{product.title}</span><StatusBadge status={product.status ?? 'draft'} /></Link>)}
          {data && data.recentProducts.length === 0 && <p className="py-5 text-sm text-[#8E8E93]">Chưa có sản phẩm. Tạo bản nháp đầu tiên để bắt đầu.</p>}
          {!data && !error && <p className="py-5 text-sm text-[#8E8E93]">Đang tải…</p>}
        </div>
      </section>
      <section className="rounded-2xl border border-white/10 bg-[#121215] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><h2 className="font-serif text-2xl">Đơn bán gần đây</h2><Link className="text-sm text-cyan-300" href="/seller/sales">Chi tiết</Link></div>
        <div className="mt-4 divide-y divide-white/10">
          {data?.recentSales.map((sale) => <div key={sale.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm">{sale.title} × {sale.quantity}</p><p className="mt-1 text-xs text-[#8E8E93]">Đơn {sale.orderId.slice(0, 8)} · {new Date(sale.createdAt).toLocaleDateString('vi-VN')}</p></div><StatusBadge status={sale.paymentStatus === 'paid' ? 'paid' : sale.status} /></div>)}
          {data && data.recentSales.length === 0 && <p className="py-5 text-sm text-[#8E8E93]">Chưa có dòng đơn hàng được ghi nhận.</p>}
          {!data && !error && <p className="py-5 text-sm text-[#8E8E93]">Đang tải…</p>}
        </div>
      </section>
    </div>

    <p className="mt-6 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm leading-6 text-amber-100">Số liệu doanh thu chỉ phản ánh các đơn đã được ghi nhận là đã thanh toán trong database. Nhận tiền, đối soát và chuyển khoản cho Seller chưa được triển khai.</p>
  </SellerStudioShell>;
}

function Metric({ label, value, detail }: { label: string; value?: number; detail: string }) {
  return <div className="rounded-2xl border border-white/10 bg-[#121215] p-5"><p className="text-sm text-[#A1A1AA]">{label}</p><p className="mt-3 font-serif text-3xl font-bold">{value === undefined ? '—' : value.toLocaleString('vi-VN')}</p><p className="mt-2 text-xs text-[#777780]">{detail}</p></div>;
}

function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = { draft: 'Bản nháp', pending: 'Chờ duyệt', published: 'Đã xuất bản', rejected: 'Cần chỉnh sửa', archived: 'Đã lưu trữ', paid: 'Đã thanh toán', completed: 'Hoàn tất' };
  const tone = status === 'published' || status === 'paid' || status === 'completed' ? 'text-emerald-300 border-emerald-300/20 bg-emerald-300/5' : status === 'rejected' ? 'text-rose-300 border-rose-300/20 bg-rose-300/5' : 'text-amber-200 border-amber-200/20 bg-amber-200/5';
  return <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${tone}`}>{labels[status] ?? status}</span>;
}
