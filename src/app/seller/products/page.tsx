'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import RequireSeller from '@/components/RequireSeller';
import SellerStudioShell from '@/components/SellerStudioShell';
import type { Product } from '@/types';

type Filter = 'all' | NonNullable<Product['status']>;

export default function SellerProductsPage() {
  return <RequireSeller><ProductsContent /></RequireSeller>;
}

function ProductsContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [failedThumbnails, setFailedThumbnails] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/seller/products', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? 'Không thể tải sản phẩm.');
        setProducts(data.products ?? []);
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Không thể tải sản phẩm.'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => products.filter((product) => {
    const matchesQuery = `${product.title} ${product.category} ${product.categoryTag ?? ''}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (filter === 'all' || product.status === filter);
  }), [products, query, filter]);

  return <SellerStudioShell title="Sản phẩm của tôi" description="Tạo bản nháp, chuẩn bị tệp, gửi Admin duyệt và theo dõi trạng thái xuất bản.">
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm sản phẩm…" aria-label="Tìm sản phẩm" className="field min-h-11 w-full sm:max-w-sm" />
      <Link href="/seller/products/new" className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-black transition-colors hover:bg-[#E6C7A5] sm:w-auto">+ Tạo sản phẩm</Link>
    </div>
    <div className="-mx-4 mt-4 flex snap-x gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0" aria-label="Lọc trạng thái sản phẩm">
      {(['all', 'draft', 'pending', 'published', 'rejected', 'archived'] as const).map((status) => <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)} className={`min-h-10 shrink-0 snap-start rounded-full border px-4 py-2 text-xs font-medium transition-colors ${filter === status ? 'border-[#D4A373]/55 bg-[#D4A373]/10 text-[#F1D3B4]' : 'border-white/10 text-[#A1A1AA] hover:text-white'}`}>{status === 'all' ? 'Tất cả' : statusLabel(status)}</button>)}
    </div>
    {error && <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-950/20 p-4 text-sm text-rose-200">{error}</p>}
    {loading ? <p className="mt-8 text-sm text-[#8E8E93]">Đang tải danh sách…</p> : <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {filtered.map((product) => <article key={product.id} className="overflow-hidden rounded-2xl border border-white/10 bg-[#121215]">
        <div className="relative aspect-[16/9] overflow-hidden bg-[#1b1b20]">
          {product.thumbnail && !failedThumbnails.includes(product.id) ? <><div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] text-center"><span className="font-serif text-3xl font-semibold text-white/80">DV</span><span className="max-w-[85%] truncate text-[10px] uppercase tracking-[0.16em] text-white/50">{product.category}</span></div><Image src={product.thumbnail} alt={`Ảnh xem trước ${product.title}`} fill sizes="(max-width: 639px) 100vw, (max-width: 1279px) 50vw, 33vw" onError={() => setFailedThumbnails((current) => current.includes(product.id) ? current : [...current, product.id])} className="object-cover" /></> : <div role="img" aria-label={`Ảnh xem trước ${product.title} không khả dụng`} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] text-center"><span className="font-serif text-3xl font-semibold text-white/80">DV</span><span className="max-w-[85%] truncate text-[10px] uppercase tracking-[0.16em] text-white/50">{product.category}</span></div>}
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/15 via-transparent to-black/50" />
          <span className="absolute left-3 top-3 rounded-full border border-black/20 bg-black/60 px-2.5 py-1 text-[11px] text-white">{statusLabel(product.status ?? 'draft')}</span>
        </div>
        <div className="p-4">
          <p className="text-xs uppercase tracking-wide text-[#8E8E93]">{product.category}</p>
          <h2 className="mt-1 line-clamp-2 min-h-12 font-semibold">{product.title}</h2>
          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#A1A1AA]"><span>{product.isFree ? 'Miễn phí' : `${product.price.vnd} ₫`}</span><span>{product.downloads} lượt tải</span></div>
          {product.status === 'rejected' && <p className="mt-3 text-xs text-rose-200">Admin yêu cầu chỉnh sửa. Mở sản phẩm để cập nhật và gửi lại.</p>}
          <Link href={`/seller/products/${encodeURIComponent(product.id)}/edit`} className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-full border border-white/15 text-sm hover:border-white/40">Mở quản lý sản phẩm</Link>
        </div>
      </article>)}
      {!filtered.length && !error && <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-[#A1A1AA] sm:col-span-2 xl:col-span-3">{products.length ? 'Không tìm thấy sản phẩm theo bộ lọc.' : 'Bạn chưa có sản phẩm. Tạo bản nháp đầu tiên để bắt đầu.'}</div>}
    </div>}
  </SellerStudioShell>;
}

function statusLabel(status: string) {
  const labels: Record<string, string> = { draft: 'Bản nháp', pending: 'Chờ duyệt', published: 'Đã xuất bản', rejected: 'Cần chỉnh sửa', archived: 'Đã lưu trữ' };
  return labels[status] ?? status;
}
