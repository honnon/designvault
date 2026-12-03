'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AssetCard from './AssetCard';
import type { Product } from '@/types';

export default function FeaturedAssets() {
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/products?featured=true')
      .then((res) => {
        if (!res.ok) throw new Error('Không thể tải tài nguyên nổi bật.');
        return res.json();
      })
      .then((data) => {
        if (active) {
          setItems(Array.isArray(data.products) ? data.products : []);
          setError('');
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không thể tải tài nguyên nổi bật.');
          setLoading(false);
        }
      })
        .finally(() => {
        if (active) setLoading(false);
      });
      return () => { active = false; };
  }, [retry]);

  const assets = items.filter((asset) => asset.featured).slice(0, 4);

  return (
      <section id="tai-nguyen" className="site-section bg-[#08080A]">
        <div className="site-container">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2 className="mb-3 font-display text-3xl font-bold text-[#FAFAFA] sm:text-4xl md:text-5xl">
                TÀI NGUYÊN NỔI BẬT
              </h2>
              <p className="text-base leading-7 text-[#A1A1AA] sm:text-lg">
                Được tuyển chọn kỹ lưỡng cho các dự án sáng tạo đỉnh cao.
              </p>
            </div>
          
            <Link href="/explore" className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-[#C4C4CC] underline decoration-white/20 underline-offset-4 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#818CF8] sm:self-auto">
              Khám phá kho tài nguyên →
            </Link>
          </div>

          {loading ? (
            <div role="status" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Đang tải tài nguyên nổi bật">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="surface-card overflow-hidden rounded-2xl">
                  <div className="aspect-[4/3] animate-pulse bg-white/[0.04]" />
                  <div className="space-y-3 p-5">
                    <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.05]" />
                    <div className="h-5 w-4/5 animate-pulse rounded bg-white/[0.05]" />
                    <div className="h-4 w-2/5 animate-pulse rounded bg-white/[0.05]" />
                  </div>
                </div>
              ))}
              <span className="sr-only">Đang tải tài nguyên nổi bật...</span>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-400/20 bg-rose-400/5 p-5" role="alert">
              <p className="text-sm text-rose-200">{error}</p>
              <button type="button" onClick={() => { setLoading(true); setError(''); setRetry((value) => value + 1); }} className="mt-3 min-h-11 text-sm text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                Thử tải lại
              </button>
            </div>
          ) : assets.length ? (
            <div className="resource-grid">
              {assets.map((asset) => (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  showPrice={false}
                  className="h-full"
                />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-white/[0.08] bg-[#141418] p-6 text-sm text-[#A1A1AA]">Chưa có tài nguyên nổi bật. <Link href="/explore" className="text-white underline underline-offset-4">Khám phá kho tài nguyên</Link></p>
          )}
        </div>
      </section>
  );
}
