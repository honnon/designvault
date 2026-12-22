'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import type { MembershipPlan } from '@/types';

type PaymentStep = 'pending' | 'completed' | 'failed' | 'cancelled';
type PendingRequest = { id: string; planId: string; status: string };

const money = (value: number) => `${value.toLocaleString('vi-VN')} ₫`;

export default function MembershipPaymentPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><MembershipPaymentRoute /></Suspense>;
}

function MembershipPaymentRoute() {
  const params = useSearchParams();
  return <MembershipPaymentContent requestId={params.get('requestId')} />;
}

function MembershipPaymentContent({ requestId }: { requestId: string | null }) {
  const { user, isLoading: authLoading } = useAuth();
  const [request, setRequest] = useState<PendingRequest | null>(null);
  const [plan, setPlan] = useState<MembershipPlan | null>(null);
  const [step, setStep] = useState<PaymentStep>('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading || !user || !requestId) return;
    const controller = new AbortController();
    Promise.all([
      fetch('/api/membership', { credentials: 'include', cache: 'no-store', signal: controller.signal }).then(async (response) => {
        if (!response.ok) throw new Error('Không thể xác minh yêu cầu đăng ký.');
        return response.json();
      }),
      fetch('/api/membership/plans', { signal: controller.signal }).then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải thông tin gói.');
        return response.json();
      }),
    ]).then(([membershipData, planData]) => {
      if (controller.signal.aborted) return;
      const found = [membershipData.pendingRequest, membershipData.membership].find((item: PendingRequest | null) => item?.id === requestId) as PendingRequest | undefined;
      if (!found) throw new Error('Không tìm thấy yêu cầu này trong tài khoản của bạn.');
      const selected = (planData.plans as MembershipPlan[] | undefined)?.find((item) => item.id === found.planId);
      if (!selected) throw new Error('Gói đăng ký không còn khả dụng.');
      setRequest(found);
      setPlan(selected);
      const saved = window.localStorage.getItem(`dv-member-payment:${user.id}:${found.id}`);
      if (saved === 'completed' || saved === 'failed' || saved === 'cancelled') setStep(saved);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Không thể tải trang thanh toán.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [authLoading, requestId, user]);

  function changeStep(next: PaymentStep) {
    if (!request || !user) return;
    window.localStorage.setItem(`dv-member-payment:${user.id}:${request.id}`, next);
    setStep(next);
  }

  const serverActive = request?.status === 'active';
  return <main className="min-h-screen bg-[#08080A] text-white">
    <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
    <section className="mx-auto max-w-5xl px-5 pb-24 pt-36 sm:px-8">
      <Link href="/pricing" className="text-sm font-medium text-[#A5B4FC] hover:text-white">← Xem các gói</Link>
      <div className="mt-8 flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#A1A1AA]">
        <span className="text-[#67E8F9]">01 Gói thành viên</span><span aria-hidden="true">/</span><span className="text-[#67E8F9]">02 Xác nhận đơn</span><span aria-hidden="true">/</span><span className="text-[#C7D2FE]">03 Thanh toán</span>
      </div>
      <h1 className="mt-5 font-sans text-4xl font-bold tracking-tight sm:text-5xl">Thanh toán gói thành viên</h1>
      {authLoading || (user && requestId && loading) ? <p role="status" className="mt-10 text-[#A1A1AA]">Đang tải đơn đăng ký…</p> : !user ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-[#121215] p-6"><p>Vui lòng đăng nhập để xem đơn.</p><Link href={`/login?returnTo=${encodeURIComponent(`/pricing/payment?requestId=${requestId ?? ''}`)}`} className="mt-4 inline-flex text-[#A5B4FC] underline">Đăng nhập</Link></div>
      ) : !request || !plan ? (
        <div role="alert" className="mt-10 rounded-2xl border border-rose-400/30 bg-rose-400/10 p-6 text-rose-200">{error || 'Không tìm thấy đơn đăng ký.'}</div>
      ) : <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-white/10 bg-[#121215] p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#67E8F9]">ĐƠN ĐĂNG KÝ</p><h2 className="mt-2 text-2xl font-bold">DesignVault {plan.name}</h2></div>
              <span className="rounded-full border border-[#818CF8]/40 bg-[#818CF8]/10 px-4 py-2 text-xs font-semibold text-[#C7D2FE]">{serverActive ? 'Đã kích hoạt' : step === 'completed' ? 'Thanh toán thành công' : step === 'failed' ? 'Cần thử lại' : step === 'cancelled' ? 'Đã hủy bước thanh toán' : 'Chờ thanh toán'}</span>
            </div>
            <div className="mt-6 grid gap-4 border-t border-white/10 pt-6 text-sm sm:grid-cols-2"><div><p className="text-[#8E8E93]">Mã đơn</p><p className="mt-2 break-all font-mono text-xs">{request.id}</p></div><div><p className="text-[#8E8E93]">Tài khoản</p><p className="mt-2 break-all font-medium">{user.email || user.phone || user.name}</p></div></div>
            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-6"><span className="text-[#A1A1AA]">Tổng thanh toán</span><strong className="text-2xl text-[#C7D2FE]">{money(plan.priceVnd)}</strong></div>
          </div>

          {serverActive ? <Result title="Gói đã được kích hoạt" description="Quyền lợi của gói đã có trong tài khoản của bạn." tone="success" /> : step === 'completed' ? (
            <Result title="Thanh toán thành công" description="Đây là trạng thái trình bày quy trình, lưu trên trình duyệt này. Quyền lợi gói chỉ được kích hoạt khi quản trị viên xác nhận trên hệ thống." tone="success" />
          ) : step === 'failed' ? (
            <Result title="Thanh toán chưa thành công" description="Bạn có thể quay lại màn hình thanh toán và thử lại." tone="failure" />
          ) : step === 'cancelled' ? (
            <Result title="Đã hủy bước thanh toán" description="Yêu cầu đăng ký vẫn còn trong tài khoản để bạn tiếp tục sau." tone="failure" />
          ) : <div className="rounded-3xl border border-white/10 bg-[#121215] p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#818CF8]">PHƯƠNG THỨC THANH TOÁN</p>
            <h2 className="mt-2 text-2xl font-bold">Quét mã và kiểm tra đơn</h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-[170px_1fr] sm:items-center">
              <ReferenceCodeVisual />
              <div className="space-y-3 text-sm leading-6 text-[#B8B8C3]"><p className="font-semibold text-white">Mã tham chiếu: <span className="font-mono">{request.id.slice(0, 8).toUpperCase()}</span></p><p>Đối chiếu đúng gói và số tiền trước khi xác nhận.</p><p className="text-xs text-amber-200">Mã QR là hình minh họa. Website chưa nhận chuyển khoản hoặc thu tiền trực tuyến.</p></div>
            </div>
          </div>}

          {!serverActive && <div className="flex flex-wrap gap-3">
            {step === 'pending' ? <><button type="button" onClick={() => changeStep('completed')} className="min-h-12 flex-1 rounded-full bg-white px-6 font-bold text-[#08080A]">Xác nhận thanh toán</button><button type="button" onClick={() => changeStep('failed')} className="min-h-12 rounded-full border border-rose-400/40 px-5 font-semibold text-rose-200">Giao dịch thất bại</button><button type="button" onClick={() => changeStep('cancelled')} className="min-h-12 rounded-full border border-white/15 px-5 font-semibold">Hủy</button></> : <button type="button" onClick={() => changeStep('pending')} className="min-h-12 rounded-full bg-white px-6 font-bold text-[#08080A]">{step === 'completed' ? 'Xem lại thanh toán' : 'Thử lại thanh toán'}</button>}
          </div>}
        </div>
        <aside className="h-fit rounded-3xl border border-[#6366F1]/30 bg-[#121215] p-6 sm:p-7"><p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#A5B4FC]">CHI TIẾT GÓI</p><h2 className="mt-3 text-2xl font-bold">{plan.name}</h2><p className="mt-3 text-sm leading-6 text-[#A1A1AA]">{plan.description}</p><div className="mt-6 border-y border-white/10 py-5 text-sm"><p>{plan.downloadLimit} lượt tải mỗi tháng</p><p className="mt-2 text-[#8E8E93]">{plan.billingInterval === 'year' ? 'Thanh toán theo năm' : 'Thanh toán theo tháng'}</p></div><div className="mt-5 flex items-center justify-between"><span>Tổng</span><strong className="text-xl text-[#C7D2FE]">{money(plan.priceVnd)}</strong></div><Link href="/account" className="mt-8 inline-flex min-h-11 items-center text-sm font-semibold text-[#A5B4FC]">Xem tài khoản →</Link></aside>
      </div>}
    </section>
  </main>;
}

function Result({ title, description, tone }: { title: string; description: string; tone: 'success' | 'failure' }) {
  return <div role="status" className={`rounded-3xl border p-6 sm:p-8 ${tone === 'success' ? 'border-emerald-400/30 bg-emerald-400/10' : 'border-rose-400/30 bg-rose-400/10'}`}><span aria-hidden="true" className={`text-3xl ${tone === 'success' ? 'text-emerald-300' : 'text-rose-300'}`}>{tone === 'success' ? '✓' : '!'}</span><h2 className="mt-3 text-2xl font-bold">{title}</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-[#B8B8C3]">{description}</p></div>;
}

function ReferenceCodeVisual() {
  return <div role="img" aria-label="Hình minh họa mã QR cho bước thanh toán" className="payment-qr mx-auto grid aspect-square w-full max-w-[170px] grid-cols-9 gap-1 rounded-2xl border-8 border-white bg-white p-2 shadow-xl">
    {Array.from({ length: 81 }, (_, index) => {
      const x = index % 9;
      const y = Math.floor(index / 9);
      const finder = (x < 3 && y < 3) || (x > 5 && y < 3) || (x < 3 && y > 5);
      return <span key={index} className={`rounded-[1px] ${finder || (x * 7 + y * 11 + x * y) % 5 < 2 ? 'bg-[#172033]' : 'bg-white'}`} />;
    })}
  </div>;
}
