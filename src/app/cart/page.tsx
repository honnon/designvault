'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import SiteLayout from '@/components/SiteLayout';
import { useCart } from '@/context/CartContext';

export default function CartPage() {
  const { cart, isHydrated, itemCount, removeFromCart, updateQuantity, getTotals } = useCart();
  const totals = getTotals('vnd');

  return (
    <SiteLayout currency="vnd" showCurrencyToggle={false}>
      <main className="site-container max-w-6xl pb-8">
        <nav aria-label="Tiến trình đặt hàng" className="mb-8 mt-6 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.14em] text-[#71717A] sm:mt-8">
          <span className="inline-flex items-center gap-2 text-white"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[11px] font-bold text-[#08080A]">01</span> Giỏ hàng</span>
          <span aria-hidden="true" className="h-px w-8 bg-white/15" />
          <span className="inline-flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15 text-[11px]">02</span> Xác nhận đơn</span>
        </nav>

        <header className="mb-8 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-7 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#67D9E8]">BỘ SƯU TẬP CỦA BẠN</p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white sm:text-5xl">Giỏ hàng</h1>
          </div>
          {cart.length > 0 && <p className="text-sm text-[#A1A1AA]">{itemCount} sản phẩm trong giỏ</p>}
        </header>

        {!isHydrated ? (
          <section role="status" aria-label="Đang khôi phục giỏ hàng" className="space-y-3">
            {[0, 1].map((item) => <div key={item} className="grid grid-cols-[84px_minmax(0,1fr)] gap-4 rounded-2xl border border-white/[0.08] bg-[#111115] p-3 sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:p-4"><div className="aspect-square animate-pulse rounded-xl bg-white/[0.05]" /><div className="flex flex-col justify-center gap-3"><div className="h-3 w-1/4 animate-pulse rounded bg-white/[0.06]" /><div className="h-5 w-3/4 animate-pulse rounded bg-white/[0.06]" /><div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" /></div></div>)}
            <span className="sr-only">Đang khôi phục giỏ hàng đã lưu...</span>
          </section>
        ) : cart.length === 0 ? (
          <section className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#111115] px-5 py-16 text-center sm:px-10 sm:py-24">
            <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-52 w-72 -translate-x-1/2 rounded-full bg-[#6366F1]/10 blur-3xl" />
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-2xl text-[#C7D2FE]" aria-hidden="true">⌑</div>
            <h2 className="relative mt-6 font-display text-2xl font-semibold text-white sm:text-3xl">Chưa có gì trong giỏ</h2>
            <p className="relative mx-auto mt-3 max-w-md text-sm leading-6 text-[#A1A1AA]">Khám phá các tài nguyên được tuyển chọn và lưu lại những món phù hợp với dự án của bạn.</p>
            <Link href="/explore" className="relative mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-[#08080A] transition-colors hover:bg-[#C7D2FE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
              Khám phá tài nguyên <span className="ml-2" aria-hidden="true">→</span>
            </Link>
          </section>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:gap-8">
            <section aria-label="Sản phẩm trong giỏ" className="space-y-3">
              {cart.map(({ product, quantity }) => {
                const lineTotal = formatLineTotal(product.price.rawVnd, quantity, product.price.vnd);
                return (
                  <article key={product.id} className="grid grid-cols-[84px_minmax(0,1fr)] gap-4 rounded-2xl border border-white/[0.08] bg-[#111115] p-3 transition-colors hover:border-white/[0.14] sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:items-center sm:gap-5 sm:p-4">
                  <CartProductThumbnail productId={product.id} title={product.title} src={product.thumbnail} />

                  <div className="flex min-w-0 flex-col justify-center py-1">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#67D9E8]">{product.category}</p>
                    <h2 className="mt-1.5 line-clamp-2 text-sm font-semibold leading-5 text-white sm:text-base">
                      <Link href={`/products/${product.id}`} className="hover:text-[#C7D2FE]">{product.title}</Link>
                    </h2>
                    <p className="mt-1 text-xs text-[#858590]">{product.formats.slice(0, 3).join(' · ') || 'Tài nguyên số'}</p>
                    <p className="mt-3 text-xs text-[#858590] sm:hidden">{quantity} × {product.price.vnd}</p>
                    <p className="mt-1 text-sm font-semibold text-[#C7D2FE] sm:hidden">{lineTotal}</p>
                  </div>

                  <div className="col-start-2 flex items-center justify-between gap-3 sm:col-start-auto sm:flex-col sm:items-end sm:gap-3">
                    <div className="hidden text-sm font-semibold text-white sm:block">{lineTotal}</div>
                    <div className="flex items-center gap-2">
                      <div className="inline-flex min-h-13 items-center rounded-full border border-white/10 bg-[#09090B] p-1" aria-label={`Số lượng ${product.title}`}>
                        <button type="button" onClick={() => updateQuantity(product.id, quantity - 1)} aria-label={`Giảm số lượng ${product.title}`} className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-full text-lg text-[#C4C4CC] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">−</button>
                        <span aria-live="polite" className="w-7 text-center text-xs tabular-nums text-white">{quantity}</span>
                        <button type="button" onClick={() => updateQuantity(product.id, quantity + 1)} aria-label={`Tăng số lượng ${product.title}`} className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-full text-lg text-[#C4C4CC] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">+</button>
                      </div>
                      <button type="button" onClick={() => removeFromCart(product.id)} aria-label={`Xóa ${product.title} khỏi giỏ hàng`} className="flex h-11 w-11 touch-manipulation items-center justify-center rounded-full text-[#858590] transition-colors hover:bg-rose-400/10 hover:text-rose-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></svg>
                      </button>
                    </div>
                  </div>
                  </article>
                );
              })}

              <Link href="/explore" className="inline-flex min-h-11 items-center px-1 text-sm text-[#A1A1AA] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                <span aria-hidden="true" className="mr-2">←</span> Tiếp tục khám phá
              </Link>
            </section>

            <aside className="rounded-2xl border border-white/[0.09] bg-[#111115] p-5 sm:p-6 lg:sticky lg:top-28">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#858590]">TÓM TẮT ĐƠN HÀNG</p>
              <div className="mt-5 flex items-center justify-between gap-4 text-sm text-[#A1A1AA]"><span>Tạm tính</span><span className="font-medium text-white">{totals.formattedTotal}</span></div>
              <div className="mt-3 flex items-center justify-between gap-4 text-sm text-[#A1A1AA]"><span>Số lượng</span><span className="font-medium text-white">{itemCount}</span></div>
              <div className="my-5 h-px bg-white/[0.08]" />
              <div className="flex items-end justify-between gap-4"><span className="text-sm font-medium text-white">Tổng dự kiến</span><strong className="text-right text-xl font-semibold tracking-tight text-[#C7D2FE]">{totals.formattedTotal}</strong></div>
              <p className="mt-3 text-xs leading-5 text-[#858590]">Bạn sẽ xem lại thông tin trước khi tạo đơn chờ xác nhận. Bước này chưa thu tiền trực tuyến.</p>
              <Link href="/checkout" className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#08080A] transition-colors hover:bg-[#C7D2FE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                Tiếp tục xác nhận đơn <span aria-hidden="true">→</span>
              </Link>
              <div className="mt-5 flex items-start gap-3 border-t border-white/[0.08] pt-4 text-xs leading-5 text-[#858590]">
                <span className="mt-0.5 text-[#67D9E8]" aria-hidden="true">◇</span>
                <p>Tài nguyên số được lưu trong giỏ này trên thiết bị hiện tại của bạn.</p>
              </div>
            </aside>
          </div>
        )}
      </main>
    </SiteLayout>
  );
}

function formatLineTotal(rawVnd: number | undefined, quantity: number, fallback: string) {
  if (rawVnd === undefined) return fallback;
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(rawVnd * quantity);
}

function CartProductThumbnail({ productId, title, src }: { productId: string; title: string; src: string }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <Link href={`/products/${productId}`} aria-label={`Xem ${title}`} className="group relative block aspect-square overflow-hidden rounded-xl bg-[#19191F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]">
      {imageFailed || !src ? (
        <span role="img" aria-label={`Ảnh xem trước ${title} không khả dụng`} className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] font-display text-2xl font-semibold text-white/70">DV</span>
      ) : (
        <Image src={src} alt="" fill sizes="(max-width: 639px) 84px, 112px" onError={() => setImageFailed(true)} className="object-cover transition-transform duration-500 group-hover:scale-105" />
      )}
    </Link>
  );
}
