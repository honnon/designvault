'use client';

import React from 'react';
import Link from 'next/link';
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
  const [imageFailed, setImageFailed] = React.useState(false);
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
      className={`surface-card group relative flex h-full flex-col overflow-hidden rounded-2xl ${spanClass} ${className}`}
      data-cursor="XEM"
    >
      <Link href={`/products/${asset.id}`} className={`relative block w-full overflow-hidden ${aspectRatioClass} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]`}>
        {imageFailed ? (
          <div role="img" aria-label={`Ảnh xem trước ${asset.title} không khả dụng`} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] p-6 text-center">
            <span className="font-serif text-3xl font-bold text-white/80">DV</span>
            <span className="max-w-full text-xs uppercase tracking-[0.18em] text-white/45">{asset.categoryTag || asset.category || 'DesignVault'}</span>
          </div>
        ) : (
          <img
            src={asset.thumbnail || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=80'}
            alt={asset.title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#121215] via-transparent to-transparent opacity-80" />
      </Link>

      <div className="relative z-10 flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#06B6D4]">
            {asset.category || asset.categoryTag || 'Tài Nguyên'}
          </span>
          {showPrice && <span className="text-lg font-bold text-[#818CF8]">{price}</span>}
        </div>

        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold leading-tight text-[#FAFAFA]">
            <Link href={`/products/${asset.id}`} className="line-clamp-2 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]">
              {asset.title}
            </Link>
          </h3>
          <button
            type="button"
            aria-label={isInWishlist(asset.id) ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
            onClick={() => toggleWishlist(asset)}
            className={`shrink-0 text-xl transition-colors ${isInWishlist(asset.id) ? 'text-[#6366F1]' : 'text-[#8E8E93] hover:text-white'}`}
          >
            {isInWishlist(asset.id) ? '♥' : '♡'}
          </button>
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
          <Link href={`/products/${asset.id}`} className="inline-flex min-h-10 items-center rounded-full bg-[#FAFAFA] px-4 text-xs font-semibold uppercase tracking-wider text-[#08080A] hover:bg-[#6366F1] hover:text-white">
            Xem Chi Tiết
          </Link>
          {asset.isFree ? (
            <Link href={`/products/${asset.id}`} className="inline-flex min-h-10 items-center rounded-full border border-[#818CF8]/70 px-4 text-xs font-semibold uppercase tracking-wider text-[#C7D2FE] hover:bg-[#6366F1]/15">
              Tải miễn phí
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(asset)}
              className="inline-flex min-h-10 items-center rounded-full border border-[#FAFAFA] px-4 text-xs font-semibold uppercase tracking-wider text-[#FAFAFA] hover:bg-white/10"
            >
              Thêm vào giỏ
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
