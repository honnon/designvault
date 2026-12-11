'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import MagneticButton from '@/components/MagneticButton';
import type { Product } from '@/types';
import { useRouter } from 'next/navigation';

const MAX_FEATURED_SLIDES = 5;
const SLIDE_INTERVAL_MS = 3000;

export default function HeroSlider() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [featuredItems, setFeaturedItems] = useState<Product[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImageIds, setFailedImageIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const featured = featuredItems[activeIndex] ?? null;

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = searchQuery.trim();
    router.push(query ? `/explore?q=${encodeURIComponent(query)}` : '/explore');
  };

  useEffect(() => {
    let active = true;
    fetch('/api/products?sort=popular')
      .then((response) => {
        if (!response.ok) throw new Error('Không thể tải bộ sưu tập nổi bật.');
        return response.json();
      })
      .then((data) => {
        if (!active) return;
        const catalogProducts = Array.isArray(data.products) ? data.products as Product[] : [];
        const featuredProducts = catalogProducts.filter((product) => product.featured);
        const slides = (featuredProducts.length >= 2 ? featuredProducts : catalogProducts).slice(0, MAX_FEATURED_SLIDES);
        setFeaturedItems(slides);
        setActiveIndex(0);
        setFailedImageIds([]);
        setLoadError('');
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

  useEffect(() => {
    if (featuredItems.length < 2) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        setActiveIndex((current) => (current + 1) % featuredItems.length);
      }
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [featuredItems.length]);

  function goToSlide(index: number) {
    setActiveIndex((index + featuredItems.length) % featuredItems.length);
  }

  return (
    <section className="relative overflow-hidden border-b border-white/5 bg-[#0D0D10] pt-[104px] pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pt-[148px] md:pb-16">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.16),transparent_42%)]" />
      <div className="site-container relative grid items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div>
          <p className="hero-brand-glow text-xs font-semibold uppercase tracking-[0.2em]">DESIGNVAULT</p>
          <h1 className="mt-3 max-w-2xl font-display text-3xl font-bold leading-tight text-white sm:text-4xl md:text-5xl">
            Tài nguyên chỉn chu cho những ý tưởng lớn.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[#C4C4CC] sm:text-base">
            Khám phá UI Kit, icon, font và mockup được tuyển chọn để biến ý tưởng thành sản phẩm sẵn sàng ra mắt.
          </p>

          <form onSubmit={submitSearch} role="search" className="mt-6 flex w-full max-w-xl flex-col gap-2 sm:flex-row">
            <label htmlFor="home-resource-search" className="sr-only">Tìm tài nguyên thiết kế</label>
            <input
              id="home-resource-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Tìm UI Kit, icon, font..."
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#121215] px-4 text-base text-white placeholder:text-white/55 outline-none focus:border-[#A5B4FC] focus:ring-2 focus:ring-[#818CF8]/40 sm:text-sm"
            />
            <button type="submit" className="min-h-12 w-full shrink-0 rounded-xl bg-white px-4 text-sm font-semibold text-[#08080A] transition-colors hover:bg-[#C7D2FE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:w-auto">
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

        <div
          className="surface-card overflow-hidden rounded-3xl"
          role="region"
          aria-label="Ảnh tài nguyên trên trang chủ"
          aria-roledescription="carousel"
        >
          {featured ? (
            <>
              <div className="relative aspect-[16/9] overflow-hidden bg-[#19191F]">
                <div
                  className="flex h-full w-full"
                  style={{
                    transform: `translate3d(-${activeIndex * 100}%, 0, 0)`,
                    transition: 'transform 650ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {featuredItems.map((product, index) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.id}`}
                      aria-hidden={index !== activeIndex}
                      aria-label={`${index + 1} / ${featuredItems.length}: ${product.title}`}
                      className="relative block h-full w-full shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#818CF8]"
                      tabIndex={index === activeIndex ? 0 : -1}
                    >
                      {failedImageIds.includes(product.id) || !product.thumbnail ? (
                        <div role="img" aria-label={`Ảnh xem trước ${product.title} không khả dụng`} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] text-center">
                          <span className="font-display text-4xl font-semibold text-white/80">DV</span>
                          <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">{product.category}</span>
                        </div>
                      ) : (
                        <>
                          <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] text-center">
                            <span className="font-display text-4xl font-semibold text-white/80">DV</span>
                            <span className="text-[10px] uppercase tracking-[0.2em] text-white/45">{product.category}</span>
                          </div>
                          <Image
                            src={product.thumbnail}
                            alt={product.title}
                            fill
                            sizes="(max-width: 1023px) 100vw, 44vw"
                            loading={index < 2 ? 'eager' : 'lazy'}
                            fetchPriority={index === 0 ? 'high' : 'auto'}
                            onError={() => setFailedImageIds((current) => current.includes(product.id) ? current : [...current, product.id])}
                            className="object-cover"
                          />
                        </>
                      )}
                      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                    </Link>
                  ))}
                </div>
                {featuredItems.length > 1 && <>
                  <button type="button" onClick={() => goToSlide(activeIndex - 1)} aria-label="Tài nguyên trước" className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/55 text-white shadow-lg backdrop-blur transition hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">‹</button>
                  <button type="button" onClick={() => goToSlide(activeIndex + 1)} aria-label="Tài nguyên tiếp theo" className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/55 text-white shadow-lg backdrop-blur transition hover:bg-black/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">›</button>
                </>}
              </div>
              <div className="flex items-center justify-between gap-4 p-4 sm:p-5">
                <Link href={`/products/${featured.id}`} className="min-w-0 flex-1 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                  <p className="text-xs uppercase tracking-[0.16em] text-[#06B6D4]">{featured.category}</p>
                  <p className="mt-1 truncate text-base font-semibold text-white sm:text-lg">{featured.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#A1A1AA] sm:text-sm">{featured.tagline}</p>
                </Link>
                {featuredItems.length > 1 && <div className="flex shrink-0 items-center gap-2" aria-label="Chọn ảnh nổi bật">
                  {featuredItems.map((product, index) => <button key={product.id} type="button" onClick={() => goToSlide(index)} aria-label={`Xem ảnh ${index + 1}: ${product.title}`} aria-current={index === activeIndex ? 'true' : undefined} className={`h-2.5 rounded-full transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${index === activeIndex ? 'w-7 bg-[#D4A373]' : 'w-2.5 bg-white/30 hover:bg-white/60'}`} />)}
                  <span className="sr-only">Ảnh {activeIndex + 1} trên {featuredItems.length}</span>
                </div>}
              </div>
            </>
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
