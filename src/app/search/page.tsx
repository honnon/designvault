'use client';

import { FormEvent, Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import SiteLayout from '@/components/SiteLayout';
import AssetCard from '@/components/AssetCard';
import type { Product } from '@/types';

export default function SearchPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><SearchRoute /></Suspense>;
}

function SearchRoute() {
  const params = useSearchParams();
  const query = params.get('q')?.trim() ?? '';
  return <SearchContent key={query} query={query} />;
}

function SearchContent({ query }: { query: string }) {
  const router = useRouter();
  const [input, setInput] = useState(query);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(Boolean(query));
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    fetch(`/api/products?q=${encodeURIComponent(query)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Không thể tìm kiếm tài nguyên lúc này.');
        const data = await response.json();
        setProducts(data.products ?? []);
        setError('');
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === 'AbortError') return;
        setError(cause instanceof Error ? cause.message : 'Không thể tải kết quả tìm kiếm.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, retry]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = input.trim();
    router.push(value ? `/search?q=${encodeURIComponent(value)}` : '/search');
  }

  return (
    <SiteLayout>
      <section className="site-container">
        <p className="text-xs uppercase tracking-[0.2em] text-[#06B6D4]">TÌM KIẾM</p>
        <h1 className="mt-3 font-serif text-4xl font-bold md:text-5xl">Tìm tài nguyên thiết kế</h1>
        <form onSubmit={submit} className="mt-8 flex max-w-3xl flex-col gap-3 sm:flex-row">
          <label htmlFor="product-search" className="sr-only">Từ khóa tìm kiếm</label>
          <input id="product-search" type="search" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Tìm mẫu thiết kế, bộ biểu tượng, ảnh mockup..." className="field min-w-0 flex-1" />
          <button className="primary sm:w-auto">Tìm kiếm</button>
        </form>
        <Link href={query ? `/explore?q=${encodeURIComponent(query)}` : '/explore'} className="mt-4 inline-block text-sm text-[#A5B4FC] hover:text-white">
          Khám phá và lọc toàn bộ kho tài nguyên →
        </Link>

        {!query ? (
          <p className="mt-12 rounded-2xl border border-[#232328] bg-[#121215] p-8 text-[#8E8E93]">Nhập từ khóa để bắt đầu tìm kiếm.</p>
        ) : loading ? (
          <p role="status" className="mt-12 text-sm text-[#8E8E93]">Đang tìm tài nguyên...</p>
        ) : error ? (
          <div className="mt-12 rounded-2xl border border-rose-900/60 bg-rose-950/20 p-8">
            <p role="alert" className="text-rose-300">{error}</p>
            <button onClick={() => { setLoading(true); setError(''); setRetry((value) => value + 1); }} className="mt-4 text-sm underline">Thử tải lại</button>
          </div>
        ) : products.length ? (
          <>
            <p className="mt-10 text-sm text-[#8E8E93]">{products.length} kết quả cho “{query}”</p>
            <div className="resource-grid mt-5">
              {products.map((product) => <AssetCard key={product.id} asset={product} />)}
            </div>
          </>
        ) : (
          <div className="mt-12 rounded-2xl border border-[#232328] bg-[#121215] p-8">
            <h2 className="text-xl font-semibold">Không tìm thấy kết quả phù hợp</h2>
            <p className="mt-2 text-sm text-[#8E8E93]">Thử từ khóa khác hoặc xem toàn bộ kho tài nguyên.</p>
            <Link href="/explore" className="mt-5 inline-block text-sm text-[#A5B4FC]">Xem tất cả tài nguyên →</Link>
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
