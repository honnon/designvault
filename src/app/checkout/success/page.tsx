'use client';
/* eslint-disable react-hooks/set-state-in-effect -- Read the browser-only demo order after hydration; localStorage is unavailable during server rendering. */

import Link from 'next/link';
import Image from 'next/image';
import { Suspense, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import { getDemoOrder, isDemoOrder, updateDemoOrder } from '@/services/demoOrders';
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
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState(orderId ? '' : 'Không tìm thấy mã đơn hàng để xác minh.');
  const [requiresLogin, setRequiresLogin] = useState(false);
  const paymentConfirmed = order?.status === 'completed' && (order.paymentStatus === 'paid' || !order.paymentStatus);

  useEffect(() => {
    if (!orderId) return;
    const userId = user?.id;
    const localDemoOrder = userId ? getDemoOrder(orderId, userId) : undefined;
    if (localDemoOrder && isDemoOrder(localDemoOrder)) {
      setOrder(localDemoOrder);
      setIsDemo(true);
      setLoading(false);
      setError('');
      return;
    }

    const controller = new AbortController();
    setIsDemo(false);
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
  }, [orderId, user?.id]);

  function changeDemoStatus(status: 'pending' | 'completed' | 'failed' | 'cancelled') {
    if (!user || !orderId) return;
    const updatedOrder = updateDemoOrder(orderId, user.id, status);
    if (!updatedOrder) {
      setError('Không thể lưu trạng thái demo trong trình duyệt này.');
      return;
    }
    setError('');
    setOrder(updatedOrder);
  }

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} />
      <section className="mx-auto max-w-3xl px-4 pb-20 pt-32 sm:px-6 sm:pt-40">
        {loading ? (
          <p role="status" className="text-center text-[#8E8E93]">Đang xác minh đơn hàng...</p>
        ) : order && isDemo && order.status === 'pending' ? (
          <>
            <div className="mx-auto mb-5 flex w-fit items-center gap-2 rounded-full border border-amber-300/35 bg-amber-300/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-amber-200">
              <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-amber-300" />
              Đang chờ thanh toán
            </div>
            <h1 className="text-center font-serif text-5xl font-bold text-white sm:text-6xl">Đơn demo đang chờ</h1>
            <div className="mt-8 grid gap-5 rounded-3xl border border-amber-300/30 bg-gradient-to-br from-[#19171a] via-[#121215] to-[#121a20] p-5 shadow-[0_0_45px_rgba(251,191,36,0.08)] sm:grid-cols-[220px_1fr] sm:items-center sm:p-7">
              <PaymentQrPlaceholder />
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#8E8E93]">Mã đơn demo</p>
                <p className="mt-2 break-all font-mono text-sm text-white">{order.id}</p>
                <p className="mt-5 text-sm text-[#8E8E93]">Tổng minh họa</p>
                <p className="mt-1 text-2xl font-bold text-cyan-200">{order.totalVnd.toLocaleString('vi-VN')}₫</p>
                <p className="mt-4 text-sm text-[#A1A1AA]">{order.items.length} sản phẩm · gửi xác nhận tới {order.userEmail}</p>
              </div>
            </div>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => changeDemoStatus('completed')} className="min-h-12 rounded-full bg-cyan-200 px-5 py-3 font-semibold text-[#071116] transition hover:bg-white">Xác nhận thanh toán</button>
              <button type="button" onClick={() => changeDemoStatus('failed')} className="min-h-12 rounded-full border border-rose-400/40 px-5 py-3 font-semibold text-rose-200 transition hover:bg-rose-400/10">Giao dịch thất bại</button>
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-4 text-sm">
              <button type="button" onClick={() => changeDemoStatus('cancelled')} className="min-h-11 px-4 text-[#A1A1AA] underline underline-offset-4">Hủy đơn demo</button>
              <Link href="/account/orders" className="inline-flex min-h-11 items-center px-4 text-cyan-200 underline underline-offset-4">Xem lịch sử đơn</Link>
            </div>
          </>
        ) : order && isDemo && order.status === 'failed' ? (
          <DemoStatusCard
            icon="!"
            title="Mô phỏng thanh toán thất bại"
            description="Đây chỉ là trạng thái demo. Bạn có thể thử lại hoặc hủy đơn; không có giao dịch thật được gửi đi."
            order={order}
            action={<button type="button" onClick={() => changeDemoStatus('pending')} className="min-h-12 rounded-full bg-white px-5 py-3 font-semibold text-black">Thử lại</button>}
            secondary={<button type="button" onClick={() => changeDemoStatus('cancelled')} className="min-h-12 rounded-full border border-white/15 px-5 py-3 text-sm">Hủy đơn demo</button>}
          />
        ) : order && isDemo && order.status === 'cancelled' ? (
          <DemoStatusCard
            icon="↶"
            title="Đơn demo đã hủy"
            description="Đơn đã được giữ trong lịch sử trên trình duyệt này. Bạn có thể mở lại bước thanh toán mô phỏng nếu cần trình bày luồng."
            order={order}
            action={<button type="button" onClick={() => changeDemoStatus('pending')} className="min-h-12 rounded-full bg-white px-5 py-3 font-semibold text-black">Thử lại đơn demo</button>}
            secondary={<Link href="/account/orders" className="inline-flex min-h-12 items-center rounded-full border border-white/15 px-5 py-3 text-sm">Lịch sử đơn</Link>}
          />
        ) : order && paymentConfirmed ? (
          <>
            <p aria-hidden="true" className="text-center text-5xl text-emerald-400">✓</p>
            {!isDemo && <p className="mt-5 text-center text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300">ĐƠN HÀNG ĐÃ XÁC NHẬN</p>}
            <h1 className="mt-3 text-center font-serif text-4xl font-bold sm:text-5xl">{isDemo ? 'Mô phỏng thành công' : 'Thanh toán thành công'}</h1>
            {!isDemo && <p className="mx-auto mt-4 max-w-2xl text-center leading-7 text-[#A1A1AA]">Đơn hàng đã được xác minh và tài nguyên đã có trong thư viện.</p>}
            <div className="mt-8 rounded-2xl border border-[#232328] bg-[#121215] p-5 sm:p-6">
              <div className="flex flex-wrap justify-between gap-3 text-sm"><span className="text-[#8E8E93]">Mã đơn</span><strong className="break-all font-mono">{order.id}</strong></div>
              <div className="mt-3 flex justify-between gap-3 text-sm"><span className="text-[#8E8E93]">Tổng</span><strong className="text-cyan-200">{order.totalVnd.toLocaleString('vi-VN')}₫</strong></div>
              {order.items.map((item, index) => (
                <div key={`${item.productId}-${index}`} className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center">
                  {item.thumbnail ? <Image src={item.thumbnail} alt="" width={80} height={64} className="h-16 w-20 rounded-lg bg-black object-cover" /> : <span aria-hidden="true" className="h-16 w-20 rounded-lg bg-[#20212a]" />}
                  <div className="min-w-0 flex-1"><p className="font-medium">{item.title}</p><p className="mt-1 text-xs text-[#8E8E93]">{item.license}</p></div>
                  {isDemo ? <a href={item.downloadUrl} download className="inline-flex min-h-11 items-center justify-center rounded-full bg-cyan-200 px-5 py-3 text-sm font-semibold text-[#071116]">Tải file mẫu</a> : null}
                </div>
              ))}
            </div>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/account/orders" className="inline-flex min-h-12 items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-bold text-black">Xem đơn hàng</Link>
              {!isDemo && <Link href="/account/downloads" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#232328] px-5 py-3 text-sm font-bold">Mở thư viện</Link>}
              <Link href="/explore" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#232328] px-5 py-3 text-sm font-bold">Tiếp tục khám phá</Link>
            </div>
          </>
        ) : order ? (
          <>
            <p aria-hidden="true" className="text-center text-5xl text-amber-300">◷</p>
            <h1 className="mt-6 text-center font-serif text-4xl font-bold sm:text-5xl">Đơn hàng đang chờ thanh toán</h1>
            <p className="mt-4 text-center leading-7 text-[#8E8E93]">Đơn thật vẫn ở trạng thái chờ. Website chưa xử lý thanh toán, nên đơn chưa được xác nhận và tài nguyên chưa được mở khóa.</p>
            <div className="mt-8 rounded-2xl border border-[#232328] bg-[#121215] p-6 text-left">
              <p>Mã đơn: <strong className="break-all">{order.id}</strong></p>
              <p className="mt-3">Trạng thái: <strong className="text-amber-300">Chờ thanh toán</strong></p>
              <p className="mt-3">Tổng: <strong className="text-cyan-200">{order.totalVnd.toLocaleString('vi-VN')}₫</strong></p>
            </div>
            <p className="mt-5 text-center text-sm text-amber-200">Đơn này thuộc database thật; không thể xác nhận thanh toán bằng nút mô phỏng.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link href="/account/orders" className="rounded-full bg-white px-5 py-3 text-sm font-bold text-black">Xem đơn hàng</Link>
              <Link href="/explore" className="rounded-full border border-[#232328] px-5 py-3 text-sm font-bold">Tiếp tục khám phá</Link>
            </div>
          </>
        ) : (
          <>
            <p aria-hidden="true" className="text-center text-5xl text-amber-300">!</p>
            <h1 className="mt-6 text-center font-serif text-4xl font-bold">Chưa thể xác nhận đơn hàng</h1>
            <p role="alert" className="mt-4 text-center text-[#8E8E93]">{error}</p>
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

function DemoStatusCard({
  icon,
  title,
  description,
  order,
  action,
  secondary,
}: {
  icon: string;
  title: string;
  description: string;
  order: Order;
  action: ReactNode;
  secondary: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-xl text-center">
      <p aria-hidden="true" className="text-5xl text-rose-300">{icon}</p>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">ĐỒ ÁN · TRẠNG THÁI MÔ PHỎNG</p>
      <h1 className="mt-3 font-serif text-4xl font-bold">{title}</h1>
      <p className="mt-4 leading-7 text-[#A1A1AA]">{description}</p>
      <div className="mt-7 rounded-2xl border border-[#232328] bg-[#121215] p-5 text-left text-sm">
        <p>Mã đơn: <strong className="break-all font-mono">{order.id}</strong></p>
        <p className="mt-3">Tổng: <strong className="text-cyan-200">{order.totalVnd.toLocaleString('vi-VN')}₫</strong></p>
      </div>
      <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">{action}{secondary}</div>
      <Link href="/account/orders" className="mt-5 inline-flex min-h-11 items-center px-4 text-sm text-cyan-200 underline underline-offset-4">Xem lịch sử đơn</Link>
    </div>
  );
}

function PaymentQrPlaceholder() {
  return (
    <div className="mx-auto w-full max-w-[220px] rounded-2xl border border-white/10 bg-[#090a0d] p-4 text-center">
      <div className="mx-auto flex aspect-square w-full flex-col items-center justify-center rounded-lg border border-dashed border-white/20 bg-[#12151b] p-4">
        <span aria-hidden="true" className="text-5xl leading-none text-[#8E8E93]">▦</span>
        <p className="mt-4 text-sm font-semibold text-white">QR thanh toán</p>
        <p className="mt-2 text-xs leading-5 text-[#8E8E93]">Chưa cấu hình tài khoản nhận tiền</p>
      </div>
      <p className="mt-3 text-xs text-[#8E8E93]">Cần thông tin ngân hàng để tạo QR thật</p>
    </div>
  );
}
