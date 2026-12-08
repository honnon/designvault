'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Category } from '@/types';

export default function FeaturedCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    fetch('/api/categories')
      .then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải danh mục.');
        return response.json();
      })
      .then((data: { categories?: Category[] }) => {
        if (!active) return;
        const available = Array.isArray(data.categories)
          ? data.categories.filter((category) => category.isActive)
          : [];
        setCategories(available.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).slice(0, 4));
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Không thể tải danh mục.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [retry]);

  return (
    <section id="danh-muc" className="site-section border-y border-white/5 bg-[#0D0D10]">
      <div className="site-container">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#06B6D4]">BẮT ĐẦU TỪ ĐÂU</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">Danh mục nổi bật</h2>
          </div>
          <Link href="/categories" className="min-h-11 inline-flex items-center text-sm font-medium text-[#C4C4CC] underline decoration-white/20 underline-offset-4 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#818CF8]">
            Tất cả danh mục →
          </Link>
        </div>

        {loading ? (
          <div role="status" className="flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 lg:grid-cols-4" aria-label="Đang tải danh mục">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-32 min-w-[78vw] animate-pulse snap-start rounded-2xl border border-white/5 bg-white/[0.03] sm:min-w-0" />)}
            <span className="sr-only">Đang tải danh mục...</span>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-400/20 bg-rose-400/5 p-5" role="alert">
            <p className="text-sm text-rose-200">{error}</p>
            <button type="button" onClick={() => { setLoading(true); setError(''); setRetry((value) => value + 1); }} className="mt-3 min-h-11 text-sm text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
              Thử tải lại
            </button>
          </div>
        ) : categories.length ? (
          <nav aria-label="Danh mục nổi bật" className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.slug}`}
                className="surface-card group flex min-h-32 min-w-[78vw] snap-start flex-col justify-between rounded-2xl p-5 transition-colors hover:border-[#818CF8]/60 hover:bg-[#19191F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8] sm:min-w-0"
              >
                <span className="font-semibold text-white">{category.name}</span>
                <span className="mt-4 line-clamp-2 text-sm leading-6 text-[#A1A1AA]">
                  {category.description || 'Khám phá tài nguyên trong danh mục này.'}
                  <span aria-hidden="true" className="ml-2 text-[#A5B4FC] transition-transform group-hover:translate-x-1">→</span>
                </span>
              </Link>
            ))}
          </nav>
        ) : (
          <div className="surface-card rounded-2xl p-6 text-sm text-[#A1A1AA]">
            Chưa có danh mục đang hoạt động. <Link href="/categories" className="text-white underline underline-offset-4">Xem danh mục</Link>
          </div>
        )}
      </div>
    </section>
  );
}
