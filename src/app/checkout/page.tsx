'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { createDemoOrder, saveDemoOrder } from '@/services/demoOrders';

export default function CheckoutPage() {
  return (
    <RequireAuth>
      <CheckoutContent />
    </RequireAuth>
  );
}

function CheckoutContent() {
  const { user } = useAuth();
  const { cart, getTotals, clearCart } = useCart();
  const router = useRouter();
  const totals = getTotals('vnd');
  const usdTotals = getTotals('usd');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [receiptEmailInput, setReceiptEmail] = useState<string | null>(null);
  const receiptEmail = receiptEmailInput ?? user?.email ?? '';

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    subtotal: number;
    finalTotal: number;
    description?: string;
  } | null>(null);

  async function applyCouponCode() {
    const code = couponInput.trim();
    if (!code) return;
    setCouponLoading(true);
    setCouponError('');
    try {
      const response = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          code,
          productIds: cart.flatMap(({ product, quantity }) => Array.from({ length: quantity }, () => product.id)),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setCouponError(data.error ?? 'Mã giảm giá không hợp lệ.');
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon({
          code: data.coupon.code,
          discount: data.discount ?? 0,
          subtotal: data.subtotal,
          finalTotal: data.finalTotal,
          description: data.coupon.description,
        });
        setCouponError('');
      }
    } catch {
      setCouponError('Không thể kiểm tra mã giảm giá.');
    } finally {
      setCouponLoading(false);
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  }

  const finalTotalNumber = appliedCoupon?.finalTotal ?? totals.subtotal;
  const formattedFinalTotal = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(finalTotalNumber);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!user || !cart.length) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(receiptEmail.trim())) {
      setError('Vui lòng nhập email nhận đơn hợp lệ.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const finalTotalUsd = appliedCoupon && totals.subtotal > 0
        ? Math.round(usdTotals.subtotal * finalTotalNumber / totals.subtotal)
        : usdTotals.subtotal;
      const order = createDemoOrder({
        user: { ...user, email: receiptEmail.trim() },
        cart,
        subtotalVnd: appliedCoupon?.subtotal ?? totals.subtotal,
        subtotalUsd: usdTotals.subtotal,
        totalVnd: finalTotalNumber,
        totalUsd: finalTotalUsd,
        couponCode: appliedCoupon?.code,
      });
      if (!saveDemoOrder(order)) {
        throw new Error('Trình duyệt không lưu được đơn demo. Hãy kiểm tra dung lượng lưu trữ rồi thử lại.');
      }
      clearCart();
      router.replace(`/checkout/success?orderId=${encodeURIComponent(order.id)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể tạo đơn demo. Giỏ hàng được giữ nguyên.');
      setLoading(false);
    }
  }

  if (!cart.length) {
    return (
      <main className="min-h-screen bg-[#08080A] text-white">
        <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
        <section className="mx-auto max-w-3xl px-6 pt-40 text-center">
          <h1 className="font-serif text-5xl font-bold">Giỏ hàng trống</h1>
          <Link href="/explore" className="mt-8 inline-block rounded-full bg-white px-6 py-3 font-bold text-black">
            Khám phá sản phẩm
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-5xl px-6 pb-24 pt-36">
        <h1 className="font-serif text-4xl font-bold sm:text-5xl">Xác nhận đơn hàng</h1>
        <form onSubmit={submit} className="mt-10 grid gap-8 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
            <h2 className="text-xl font-semibold">Thông tin nhận đơn</h2>
            <label className="mt-5 block text-xs text-[#8E8E93]" htmlFor="checkout-name">Họ tên</label>
            <input id="checkout-name" value={user?.name ?? ''} readOnly className="field mt-2" />
            <label className="mt-4 block text-xs text-[#8E8E93]" htmlFor="checkout-email">Email nhận đơn</label>
            <input id="checkout-email" type="email" value={receiptEmail} onChange={(event) => setReceiptEmail(event.target.value)} required className="field mt-2" />
            {error && <p className="mt-5 text-sm text-rose-400">{error}</p>}
            <button type="submit" disabled={loading} className="primary mt-8 min-h-12 w-full">
              {loading ? 'Đang tạo đơn hàng...' : 'Tạo đơn & tiếp tục'}
            </button>
          </div>

          <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
            <h2 className="text-xl font-semibold">Tóm tắt đơn hàng</h2>
            {cart.map(({ product, quantity }) => (
              <div key={product.id} className="mt-4 flex gap-3 border-b border-[#232328] pb-4 text-sm last:border-0">
                {product.thumbnail ? <Image src={product.thumbnail} alt="" width={80} height={64} className="h-16 w-20 shrink-0 rounded-lg bg-[#08080A] object-cover" /> : <span aria-hidden="true" className="h-16 w-20 shrink-0 rounded-lg bg-[#20212a]" />}
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{product.title} × {quantity}</p>
                  <p className="mt-1 text-xs text-[#8E8E93]">{product.formats.join(', ') || 'Tệp mẫu'} · {product.fileSize} · {product.license}</p>
                </div>
                <span className="shrink-0 text-right">{product.price.vnd}</span>
              </div>
            ))}

            {/* Coupon input */}
            <div className="mt-6 border-t border-[#232328] pt-4">
              <label className="block text-xs uppercase tracking-wider text-[#8E8E93]">Mã giảm giá</label>
              <div className="mt-2 flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Nhập mã (ví dụ: WELCOME10)"
                  disabled={Boolean(appliedCoupon)}
                  className="field py-2 text-sm"
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="rounded-xl border border-rose-500/40 px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10"
                  >
                    Xóa
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={applyCouponCode}
                    disabled={couponLoading || !couponInput.trim()}
                    className="rounded-xl border border-[#6366F1] px-4 py-2 text-xs font-semibold text-[#A5B4FC] hover:bg-[#6366F1] hover:text-white disabled:opacity-50"
                  >
                    {couponLoading ? '...' : 'Áp dụng'}
                  </button>
                )}
              </div>
              {appliedCoupon && (
                <p className="mt-2 text-xs text-emerald-400">
                  Đã áp dụng mã {appliedCoupon.code} (-{appliedCoupon.discount.toLocaleString('vi-VN')}₫)
                </p>
              )}
              {couponError && <p className="mt-2 text-xs text-rose-400">{couponError}</p>}
            </div>

            <div className="mt-6 space-y-2 border-t border-[#232328] pt-5 text-sm">
              <div className="flex justify-between text-[#8E8E93]">
                <span>Tạm tính</span>
                <span>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(appliedCoupon?.subtotal ?? totals.subtotal)}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-400">
                  <span>Giảm giá ({appliedCoupon.code})</span>
                  <span>-{appliedCoupon.discount.toLocaleString('vi-VN')}₫</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#232328] pt-3 text-xl font-bold">
                <span>Tổng</span>
                <span className="text-[#6366F1]">{formattedFinalTotal}</span>
              </div>
            </div>
          </div>
        </form>
      </section>
    </main>
  );
}
