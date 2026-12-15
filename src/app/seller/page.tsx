'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import RequireAuth from '@/components/RequireAuth';
import SellerStudioShell from '@/components/SellerStudioShell';
import SiteLayout from '@/components/SiteLayout';
import { useAuth } from '@/context/AuthContext';
import styles from './SellerDashboard.module.css';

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
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#06B6D4]">SELLER PROGRAM</p>
      <h1 className="mt-3 max-w-3xl font-serif text-3xl font-bold leading-tight sm:text-4xl">Bắt đầu bán tài nguyên</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#A1A1AA]">Dùng tài khoản hiện tại. Admin duyệt xong sẽ cấp quyền Seller.</p>
      <Link href="/seller/apply" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">Đăng ký hoặc xem trạng thái</Link>
    </section></SiteLayout>;
  }

  return <SellerStudioShell title="Tổng quan" description="Quản lý sản phẩm, đơn bán và lượt tải.">
    {error && <div role="alert" className="rounded-xl border border-rose-400/30 bg-rose-950/20 p-4 text-sm text-rose-200">{error}</div>}
    <div className={styles.metricStrip} aria-label="Tóm tắt hoạt động bán hàng">
      <Metric label="Sản phẩm" value={data?.products.total} detail={`${data?.products.published ?? 0} đã đăng`} />
      <Metric label="Cần xử lý" value={(data?.products.draft ?? 0) + (data?.products.rejected ?? 0)} detail={`${data?.products.pending ?? 0} đang chờ duyệt`} />
      <Metric label="Đơn bán" value={data?.sales.orderLines} detail={`${data?.sales.pendingLines ?? 0} đang chờ`} />
      <Metric label="Lượt tải" value={data?.products.downloads} detail="Trên sản phẩm của bạn" />
    </div>

    <div className="mt-6 flex flex-wrap gap-3">
      <Link href="/seller/products/new" className="inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">+ Tạo sản phẩm</Link>
      <Link href="/seller/products" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-5 text-sm hover:border-white/40">Quản lý sản phẩm</Link>
      <Link href="/seller/sales" className="inline-flex min-h-11 items-center rounded-full border border-white/15 px-5 text-sm hover:border-white/40">Đơn bán</Link>
    </div>

    <div className="mt-8 grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl border border-white/10 bg-[#121215] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#55cfc2]">CATALOG</p><h2 className="mt-1 font-sans text-xl font-semibold tracking-tight sm:text-2xl">Sản phẩm gần đây</h2></div><Link className="text-sm text-cyan-300" href="/seller/products">Tất cả <span aria-hidden="true">↗</span></Link></div>
        <div className="mt-4 divide-y divide-white/10">
          {data?.recentProducts.map((product) => <Link key={product.id} href={`/seller/products/${encodeURIComponent(product.id)}/edit`} className="flex min-h-14 items-center justify-between gap-3 py-3 hover:text-cyan-100"><span className="truncate text-sm">{product.title}</span><StatusBadge status={product.status ?? 'draft'} /></Link>)}
          {data && data.recentProducts.length === 0 && <p className="py-5 text-sm text-[#8E8E93]">Chưa có sản phẩm. Tạo bản nháp đầu tiên để bắt đầu.</p>}
          {!data && !error && <p className="py-5 text-sm text-[#8E8E93]">Đang tải…</p>}
        </div>
      </section>
      <section className="rounded-2xl border border-white/10 bg-[#121215] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#55cfc2]">ACTIVITY</p><h2 className="mt-1 font-sans text-xl font-semibold tracking-tight sm:text-2xl">Đơn bán gần đây</h2></div><Link className="text-sm text-cyan-300" href="/seller/sales">Xem tất cả <span aria-hidden="true">↗</span></Link></div>
        <div className="mt-4 divide-y divide-white/10">
          {data?.recentSales.map((sale) => <div key={sale.id} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm">{sale.title} × {sale.quantity}</p><p className="mt-1 text-xs text-[#8E8E93]">Đơn {sale.orderId.slice(0, 8)} · {new Date(sale.createdAt).toLocaleDateString('vi-VN')}</p></div><StatusBadge status={sale.paymentStatus === 'paid' ? 'paid' : sale.status} /></div>)}
          {data && data.recentSales.length === 0 && <p className="py-5 text-sm text-[#8E8E93]">Chưa có dòng đơn hàng được ghi nhận.</p>}
          {!data && !error && <p className="py-5 text-sm text-[#8E8E93]">Đang tải…</p>}
        </div>
      </section>
    </div>

  </SellerStudioShell>;
}

function Metric({ label, value, detail }: { label: string; value?: number; detail: string }) {
  return <div className={styles.metric}><p className={styles.metricLabel}>{label}</p><p className={styles.metricValue}>{value === undefined ? '—' : value.toLocaleString('vi-VN')}</p><p className={styles.metricDetail}>{detail}</p></div>;
}

function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = { draft: 'Bản nháp', pending: 'Chờ duyệt', published: 'Đã xuất bản', rejected: 'Cần chỉnh sửa', archived: 'Đã lưu trữ', paid: 'Đã thanh toán', completed: 'Hoàn tất' };
  const tone = status === 'published' || status === 'paid' || status === 'completed' ? 'text-emerald-300 border-emerald-300/20 bg-emerald-300/5' : status === 'rejected' ? 'text-rose-300 border-rose-300/20 bg-rose-300/5' : 'text-amber-200 border-amber-200/20 bg-amber-200/5';
  return <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${tone}`}>{labels[status] ?? status}</span>;
}
