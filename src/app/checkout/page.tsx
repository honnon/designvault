'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { UI_STRINGS } from '@/constants/ui-strings';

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

  const [method, setMethod] = useState('mock-card');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          productIds: cart.flatMap(({ product, quantity }) => Array.from({ length: quantity }, () => product.id)),
          paymentMethod: method,
          couponCode: appliedCoupon?.code,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? 'Thanh toán thất bại.');
        setLoading(false);
        return;
      }
      clearCart();
      router.replace(`/checkout/success?orderId=${data.order.id}`);
    } catch {
      setError('Không thể kết nối máy chủ. Giỏ hàng được giữ nguyên.');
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
        <h1 className="font-serif text-5xl font-bold">Thanh toán</h1>
        <p className="mt-3 text-sm text-amber-300">{UI_STRINGS.mockPaymentDevelopment}</p>
        <form onSubmit={submit} className="mt-10 grid gap-8 lg:grid-cols-[1fr_0.8fr]">
          <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
            <h2 className="text-xl font-semibold">Thông tin khách hàng</h2>
            <input value={user?.name ?? ''} readOnly aria-label="Họ tên" className="field mt-5" />
            <input value={user?.email ?? ''} readOnly aria-label="Email" className="field mt-4" />
            <label className="mt-6 block text-sm text-[#8E8E93]">
              Phương thức thanh toán
              <select value={method} onChange={(e) => setMethod(e.target.value)} className="field mt-2">
                <option value="mock-card">Mock Card (thành công)</option>
                <option value="fail">Mock Failure (kiểm thử)</option>
              </select>
            </label>
            {error && <p className="mt-5 text-sm text-rose-400">{error}</p>}
            <button disabled={loading} className="primary mt-8">
              {loading ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
            </button>
          </div>

          <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
            <h2 className="text-xl font-semibold">Tóm tắt đơn hàng</h2>
            {cart.map(({ product, quantity }) => (
              <div key={product.id} className="mt-4 flex justify-between gap-4 text-sm">
                <span>
                  {product.title} × {quantity}
                </span>
                <span>{product.price.vnd}</span>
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
