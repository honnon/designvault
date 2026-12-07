'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import type { Order } from '@/types';

export default function SuccessPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><SuccessRoute /></Suspense>;
}

function SuccessRoute() {
  const params = useSearchParams();
  const orderId = params.get('orderId');
  return <SuccessContent key={orderId ?? 'missing'} orderId={orderId} />;
}

function SuccessContent({ orderId }: { orderId: string | null }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState(orderId ? '' : 'Không tìm thấy mã đơn hàng để xác minh.');
  const [requiresLogin, setRequiresLogin] = useState(false);
  const paymentConfirmed = order?.status === 'completed' && (order.paymentStatus === 'paid' || !order.paymentStatus);

  useEffect(() => {
    if (!orderId) return;
    const controller = new AbortController();
    fetch(`/api/orders/${encodeURIComponent(orderId)}`, { credentials: 'include', signal: controller.signal })
      .then(async (response) => {
        if (response.status === 401) {
          setRequiresLogin(true);
          throw new Error('Vui lòng đăng nhập để xác minh đơn hàng.');
        }
        if (!response.ok) throw new Error(response.status === 404 ? 'Không tìm thấy đơn hàng này.' : 'Không thể xác minh đơn hàng lúc này.');
        const data = await response.json();
        const verifiedOrder = data.order as Order | undefined;
        if (!verifiedOrder) throw new Error('Không thể xác minh đơn hàng lúc này.');
        const confirmed = verifiedOrder.status === 'completed' && (verifiedOrder.paymentStatus === 'paid' || !verifiedOrder.paymentStatus);
        const awaitingPayment = verifiedOrder.status === 'pending' || (verifiedOrder.status === 'completed' && verifiedOrder.paymentStatus === 'pending');
        if (!confirmed && !awaitingPayment) throw new Error('Đơn hàng chưa được xác nhận thanh toán.');
        setOrder(verifiedOrder);
      })
      .catch((cause: unknown) => {
        if (cause instanceof Error && cause.name === 'AbortError') return;
        setError(cause instanceof Error ? cause.message : 'Không thể xác minh đơn hàng lúc này.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [orderId]);

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} />
      <section className="mx-auto max-w-2xl px-6 pb-24 pt-40 text-center">
        {loading ? (
          <p role="status" className="text-[#8E8E93]">Đang xác minh đơn hàng...</p>
        ) : order && !paymentConfirmed ? (
          <>
            <p aria-hidden="true" className="text-5xl text-amber-300">◷</p>
            <h1 className="mt-6 font-serif text-5xl font-bold">Đơn hàng đang chờ thanh toán</h1>
            <p className="mt-4 text-[#8E8E93]">Đơn đã được lưu. Website hiện chưa xử lý thanh toán, nên đơn chưa được xác nhận và tài nguyên chưa được mở khóa.</p>
            <div className="mt-8 rounded-2xl border border-[#232328] bg-[#121215] p-6 text-left">
              <p>Mã đơn: <strong>{order.id}</strong></p>
              <p className="mt-3">Trạng thái: <strong className="text-amber-300">Chờ thanh toán</strong></p>
              <p className="mt-3">Tổng: <strong className="text-[#6366F1]">{order.totalVnd.toLocaleString('vi-VN')}₫</strong></p>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link href="/account/orders" className="rounded-full bg-white px-5 py-3 text-sm font-bold text-black">Xem đơn hàng</Link>
              <Link href="/explore" className="rounded-full border border-[#232328] px-5 py-3 text-sm font-bold">Tiếp tục khám phá</Link>
            </div>
          </>
        ) : order ? (
          <>
            <p aria-hidden="true" className="text-5xl text-emerald-400">✓</p>
            <h1 className="mt-6 font-serif text-5xl font-bold">Thanh toán thành công</h1>
            <p className="mt-4 text-[#8E8E93]">Đơn hàng đã được xác minh và tài nguyên đã có trong thư viện.</p>
            <div className="mt-8 rounded-2xl border border-[#232328] bg-[#121215] p-6 text-left">
              <p>Mã đơn: <strong>{order.id}</strong></p>
              <p className="mt-3">Tổng: <strong className="text-[#6366F1]">{order.totalVnd.toLocaleString('vi-VN')}₫</strong></p>
            </div>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link href="/account/orders" className="rounded-full bg-white px-5 py-3 text-sm font-bold text-black">Xem đơn hàng</Link>
              <Link href="/account/downloads" className="rounded-full border border-[#232328] px-5 py-3 text-sm font-bold">Mở thư viện</Link>
            </div>
          </>
        ) : (
          <>
            <p aria-hidden="true" className="text-5xl text-amber-300">!</p>
            <h1 className="mt-6 font-serif text-4xl font-bold">Chưa thể xác nhận đơn hàng</h1>
            <p role="alert" className="mt-4 text-[#8E8E93]">{error}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              {requiresLogin && <Link href={`/login?returnTo=${encodeURIComponent(`/checkout/success?orderId=${orderId ?? ''}`)}`} className="rounded-full bg-white px-5 py-3 text-sm font-bold text-black">Đăng nhập để xác minh</Link>}
              <Link href="/account/orders" className="rounded-full border border-[#232328] px-5 py-3 text-sm font-bold">Đơn hàng của tôi</Link>
              <Link href="/explore" className="rounded-full border border-[#232328] px-5 py-3 text-sm font-bold">Khám phá tài nguyên</Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
