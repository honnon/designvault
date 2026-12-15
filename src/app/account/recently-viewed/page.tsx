'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { getRecentlyViewed, pruneRecentlyViewed } from '@/services/recentlyViewed';
import type { Product } from '@/types';

function RecentlyViewedContent() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const ids = getRecentlyViewed();
    let active = true;
    Promise.all(
      ids.map(async (id): Promise<{ product: Product | null; failed: boolean }> => {
        try {
          const res = await fetch(`/api/products/${id}`);
          if (!res.ok) {
            if (res.status === 404) pruneRecentlyViewed(id);
            return { product: null, failed: res.status !== 404 };
          }
          const data = await res.json();
          return { product: (data?.product as Product) ?? null, failed: false };
        } catch {
          return { product: null, failed: true };
        }
      })
    )
      .then((results) => {
        if (!active) return;
        setProducts(results.flatMap(({ product }) => product ? [product] : []));
        if (results.some((result) => result.failed)) setError('Một số tài nguyên đã xem không thể tải. Vui lòng thử lại sau.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-36">
        <p className="text-xs uppercase tracking-widest text-[#06B6D4]">TÀI KHOẢN</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Đã xem gần đây</h1>

        {loading ? (
          <p className="mt-10 text-[#8E8E93]">Đang tải danh sách tài nguyên đã xem...</p>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-rose-500/20 bg-[#121215] p-8 text-center">
            <p role="alert" className="text-rose-400">{error}</p>
            {products.length > 0 && <p className="mt-3 text-sm text-[#8E8E93]">{products.length} tài nguyên vẫn tải được.</p>}
          </div>
        ) : !products.length ? (
          <div className="mt-10 rounded-2xl border border-[#232328] bg-[#121215] p-12 text-center text-[#8E8E93]">
            Bạn chưa xem tài nguyên nào gần đây.{' '}
            <Link href="/explore" className="text-[#A5B4FC] underline">
              Khám phá ngay
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Link
                href={`/products/${product.id}`}
                key={product.id}
                className="rounded-2xl border border-[#232328] bg-[#121215] p-5 transition hover:border-[#6366F1]"
              >
                <img src={product.thumbnail} alt={product.title} className="aspect-video w-full rounded-xl object-cover" />
                <h2 className="mt-4 font-semibold">{product.title}</h2>
                <p className="mt-2 text-sm text-[#8E8E93]">{product.price.vnd}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default function RecentlyViewedPage() {
  return (
    <RequireAuth>
      <RecentlyViewedContent />
    </RequireAuth>
  );
}
