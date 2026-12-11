'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Product } from '@/types';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useCurrency } from '@/context/CurrencyContext';

interface AssetCardProps {
  asset: Product;
  currency?: 'vnd' | 'usd';
  className?: string;
  gridSpan?: 'normal' | 'tall' | 'wide';
  showPrice?: boolean;
}

export default function AssetCard({
  asset,
  currency,
  className = '',
  gridSpan = 'normal',
  showPrice = true,
}: AssetCardProps) {
  const imageCandidates = Array.from(new Set([asset.thumbnail, ...(asset.gallery ?? [])].filter(Boolean)));
  const [imageIndex, setImageIndex] = React.useState(0);
  const activeImage = imageCandidates[imageIndex];
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { currency: contextCurrency } = useCurrency();
  const activeCurrency = currency ?? contextCurrency;

  const price = typeof asset.price === 'object' && asset.price !== null
    ? (activeCurrency === 'vnd' ? asset.price.vnd : asset.price.usd)
    : (activeCurrency === 'vnd'
        ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(0)
        : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(0));

  const aspectRatioClass =
    gridSpan === 'tall' ? 'aspect-[3/4]' :
    gridSpan === 'wide' ? 'aspect-[16/9]' :
    'aspect-[4/3]';

  const spanClass =
    gridSpan === 'tall' ? 'row-span-2' :
    gridSpan === 'wide' ? 'col-span-1 md:col-span-2' : '';

  return (
    <article
      className={`surface-card group relative flex h-full flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-0.5 hover:border-white/20 hover:shadow-[0_24px_70px_-46px_rgba(99,102,241,0.6)] ${spanClass} ${className}`}
      data-cursor="XEM"
    >
      <Link href={`/products/${asset.id}`} className={`relative block w-full overflow-hidden ${aspectRatioClass} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]`}>
        {!activeImage ? (
          <div role="img" aria-label={`Ảnh xem trước ${asset.title} không khả dụng`} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] p-6 text-center">
            <span className="font-serif text-3xl font-bold text-white/80">DV</span>
            <span className="max-w-full text-xs uppercase tracking-[0.18em] text-white/45">{asset.categoryTag || asset.category || 'DesignVault'}</span>
          </div>
        ) : (
          <>
            <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] p-6 text-center">
              <span className="font-serif text-3xl font-bold text-white/80">DV</span>
              <span className="max-w-full text-xs uppercase tracking-[0.18em] text-white/45">{asset.categoryTag || asset.category || 'DesignVault'}</span>
            </div>
            <Image
              src={activeImage}
              alt={asset.title}
              fill
              sizes="(max-width: 389px) 100vw, (max-width: 767px) 50vw, (max-width: 1279px) 33vw, 25vw"
              onError={() => setImageIndex((index) => index + 1)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#121215] via-transparent to-transparent opacity-80" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {asset.isFree && <span className="rounded-full border border-white/15 bg-black/55 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur">Miễn phí</span>}
          {asset.featured && <span className="rounded-full border border-[#818CF8]/35 bg-[#111115]/75 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#C7D2FE] backdrop-blur">Tuyển chọn</span>}
        </div>
      </Link>

      <div className="relative z-10 flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#06B6D4]">
            {asset.category || asset.categoryTag || 'Tài Nguyên'}
          </span>
          {showPrice && <span className="whitespace-nowrap text-sm font-semibold text-[#C7D2FE]">{asset.isFree ? 'Miễn phí' : price}</span>}
        </div>

        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 text-base font-semibold leading-snug text-[#FAFAFA] sm:text-lg">
            <Link href={`/products/${asset.id}`} className="line-clamp-2 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]">
              {asset.title}
            </Link>
          </h3>
          <button
            type="button"
            aria-label={isInWishlist(asset.id) ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
            onClick={() => toggleWishlist(asset)}
            aria-pressed={isInWishlist(asset.id)}
            className={`flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-xl transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8] ${isInWishlist(asset.id) ? 'bg-[#818CF8]/10 text-[#A5B4FC]' : 'text-[#8E8E93] hover:bg-white/[0.06] hover:text-white'}`}
          >
            {isInWishlist(asset.id) ? '♥' : '♡'}
          </button>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-[#858590]">
          <span className="inline-flex items-center gap-1 text-amber-300"><span aria-hidden="true">★</span> {asset.rating.toFixed(1)}</span>
          <span>{asset.reviewCount} đánh giá</span>
          <span aria-hidden="true" className="text-white/20">·</span>
          <span>{new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 }).format(asset.downloads)} lượt tải</span>
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          {(asset.formats || []).slice(0, 3).map((format: string) => (
            <span
              key={format}
              className="rounded-full border border-[#232328] bg-[#08080A]/50 px-2 py-1 text-[10px] font-bold uppercase text-[#8E8E93]"
            >
              {format}
            </span>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Link href={`/products/${asset.id}`} className="inline-flex min-h-11 touch-manipulation items-center justify-center rounded-full bg-[#FAFAFA] px-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#08080A] transition-colors hover:bg-[#C7D2FE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Xem Chi Tiết
          </Link>
          {asset.isFree ? (
            <Link href={`/products/${asset.id}`} className="inline-flex min-h-11 touch-manipulation items-center justify-center rounded-full border border-white/15 px-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#C7D2FE] transition-colors hover:border-[#818CF8]/60 hover:bg-[#6366F1]/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]">
              Xem & nhận miễn phí
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(asset)}
              className="inline-flex min-h-11 touch-manipulation items-center justify-center rounded-full border border-white/15 px-4 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAFAFA] transition-colors hover:border-white/35 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]"
            >
              Thêm vào giỏ
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
