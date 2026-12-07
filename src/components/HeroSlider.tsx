'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import MagneticButton from '@/components/MagneticButton';
import type { Product } from '@/types';
import { useRouter } from 'next/navigation';

export default function HeroSlider() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [featured, setFeatured] = useState<Product | null>(null);
  const [featuredImageFailed, setFeaturedImageFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    router.push(query ? `/explore?q=${encodeURIComponent(query)}` : '/explore');
  };

  useEffect(() => {
    let active = true;
    fetch('/api/products?featured=true&sort=popular')
      .then((response) => {
        if (!response.ok) throw new Error('Không thể tải bộ sưu tập nổi bật.');
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        const products = Array.isArray(data.products) ? (data.products as Product[]) : [];
        setFeaturedImageFailed(false);
        setFeatured(products[0] ?? null);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : 'Không thể tải bộ sưu tập nổi bật.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="relative overflow-hidden border-b border-white/5 bg-[#0D0D10] pt-24 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-16 md:pt-28">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.16),transparent_42%)]" />
      <div className="site-container relative grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#06B6D4]">DESIGNVAULT</p>
          <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold leading-tight text-white sm:text-4xl md:text-5xl">
            Tài nguyên chỉn chu cho những ý tưởng lớn.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[#C4C4CC] sm:text-base">
            Khám phá UI Kit, icon, font và mockup được tuyển chọn để biến ý tưởng thành sản phẩm sẵn sàng ra mắt.
          </p>

          <form onSubmit={submitSearch} role="search" className="mt-6 flex max-w-xl gap-2">
            <label htmlFor="home-resource-search" className="sr-only">Tìm tài nguyên thiết kế</label>
            <input
              id="home-resource-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Tìm UI Kit, icon, font..."
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#121215] px-4 text-sm text-white placeholder:text-white/55 outline-none focus:border-[#A5B4FC] focus:ring-2 focus:ring-[#818CF8]/40"
            />
            <button type="submit" className="min-h-12 shrink-0 rounded-xl bg-white px-4 text-sm font-semibold text-[#08080A] transition-colors hover:bg-[#C7D2FE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Tìm kiếm
            </button>
          </form>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {featured ? (
              <MagneticButton href={`/products/${featured.id}`} className="group relative inline-flex min-h-11 items-center gap-2 overflow-hidden border border-white/80 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-white transition-colors duration-300 hover:bg-white hover:text-[#08080A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6 sm:text-sm">
                XEM TÀI NGUYÊN NỔI BẬT →
              </MagneticButton>
            ) : (
              <MagneticButton href="/explore" className="mt-1 border-2 border-[#FAFAFA] px-8 py-4 text-sm font-semibold uppercase tracking-widest hover:bg-[#FAFAFA] hover:text-[#08080A]">
                KHÁM PHÁ →
              </MagneticButton>
            )}
            <Link href="/explore" className="inline-flex min-h-11 items-center text-sm text-[#C4C4CC] underline decoration-white/20 underline-offset-4 hover:text-white">
              Xem toàn bộ kho
            </Link>
          </div>
          {slidesStatus(loading, loadError, featured)}
        </div>

        <div className="surface-card overflow-hidden rounded-3xl">
          {featured ? (
            <Link href={`/products/${featured.id}`} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]">
              <div className="relative aspect-[16/10] bg-[#19191F]">
                {featuredImageFailed || !featured.thumbnail ? (
                  <div role="img" aria-label={`Ảnh xem trước ${featured.title} không khả dụng`} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] text-center">
                    <span className="font-display text-4xl font-semibold text-white/80">DV</span>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">{featured.category}</span>
                  </div>
                ) : (
                  <Image src={featured.thumbnail} alt={featured.title} fill sizes="(max-width: 1023px) 100vw, 44vw" loading="eager" fetchPriority="high" onError={() => setFeaturedImageFailed(true)} className="object-cover" />
                )}
              </div>
              <div className="p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-[#06B6D4]">{featured.category}</p>
                <p className="mt-2 text-lg font-semibold text-white">{featured.title}</p>
                <p className="mt-2 line-clamp-2 text-sm text-[#A1A1AA]">{featured.tagline}</p>
              </div>
            </Link>
          ) : (
            <div className="flex aspect-[16/10] items-center justify-center p-8 text-sm text-[#A1A1AA]">
              {loading ? 'Đang tải bộ sưu tập nổi bật...' : loadError || 'Chưa có tài nguyên nổi bật.'}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function slidesStatus(loading: boolean, loadError: string, featured: Product | null) {
  if (featured) return null;
  return (
    <p className="mt-4 text-sm text-[#A1A1AA]">
      {loading ? 'Đang tải bộ sưu tập nổi bật...' : loadError || 'Chưa có tài nguyên nổi bật.'}
    </p>
  );
}
