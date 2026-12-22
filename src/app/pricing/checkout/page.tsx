'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import type { MembershipPlan } from '@/types';

type MembershipState = {
  id: string;
  planId: string;
  status: string;
};

const currency = (amount: number) => `${amount.toLocaleString('vi-VN')} ₫`;

export default function PlanCheckoutPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><PlanCheckoutRoute /></Suspense>;
}

function PlanCheckoutRoute() {
  const params = useSearchParams();
  const planId = params.get('plan');
  return <PlanCheckoutContent key={planId ?? ''} planId={planId} />;
}

function PlanCheckoutContent({ planId }: { planId: string | null }) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const returnTo = `/pricing/checkout?plan=${encodeURIComponent(planId ?? '')}`;
  const [plan, setPlan] = useState<MembershipPlan | null>(null);
  const [membership, setMembership] = useState<MembershipState | null>(null);
  const [currentPlan, setCurrentPlan] = useState('free');
  const validPlanId = planId === 'pro' || planId === 'studio';
  const [loading, setLoading] = useState(validPlanId);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(validPlanId ? '' : 'Gói thành viên không hợp lệ.');

  useEffect(() => {
    const controller = new AbortController();
    if (authLoading) return () => controller.abort();
    if (!validPlanId) return () => controller.abort();

    Promise.all([
      fetch('/api/membership/plans', { signal: controller.signal }).then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải thông tin gói.');
        return response.json();
      }),
      user ? fetch('/api/membership', { signal: controller.signal, credentials: 'include' }).then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải trạng thái tài khoản.');
        return response.json();
      }) : Promise.resolve(null),
    ])
      .then(([planData, membershipData]) => {
        if (controller.signal.aborted) return;
        const selected = (planData.plans as MembershipPlan[] | undefined)?.find((item) => item.id === planId && item.active);
        if (!selected) throw new Error('Gói này hiện không khả dụng.');
        setPlan(selected);
        setMembership(membershipData?.pendingRequest ?? membershipData?.membership ?? null);
        setCurrentPlan(membershipData?.currentPlan ?? 'free');
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Không thể tải trang đăng ký gói.');
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [authLoading, planId, user, validPlanId]);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!plan || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/membership', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Không thể gửi yêu cầu đăng ký.');
      setMembership({ id: data.membership.id, planId: data.membership.plan_id, status: data.membership.status });
      router.push(`/pricing/payment?requestId=${encodeURIComponent(data.membership.id)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể gửi yêu cầu đăng ký.');
    } finally {
      setSubmitting(false);
    }
  }

  const pending = membership?.status === 'pending';
  const pendingForThisPlan = pending && membership?.planId === plan?.id;
  const alreadyActive = currentPlan === plan?.id;

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-6xl px-5 pb-24 pt-36 sm:px-8">
        <Link href="/pricing" className="text-sm text-[#A5B4FC] hover:text-white">← Quay lại các gói</Link>
        <div className="mt-8 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#67E8F9]">ĐĂNG KÝ THÀNH VIÊN</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">Hoàn tất đăng ký gói</h1>
          <p className="mt-4 text-base leading-7 text-[#A1A1AA]">Xem lại gói và thông tin tài khoản trước khi gửi yêu cầu thanh toán.</p>
        </div>

        {loading ? <p className="mt-12 text-[#A1A1AA]">Đang tải thông tin gói...</p> : !plan ? (
          <div className="mt-10 rounded-3xl border border-[#33333A] bg-[#121215] p-7">
            <p role="alert" className="text-rose-300">{error || 'Không thể mở gói đã chọn.'}</p>
            <Link href="/pricing" className="mt-5 inline-block text-[#A5B4FC] underline">Chọn gói khác</Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <div className="space-y-6">
              <section className="rounded-3xl border border-white/10 bg-[#121215] p-6 sm:p-8" aria-labelledby="member-details">
                <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#818CF8]">01 / TÀI KHOẢN</p>
                <h2 id="member-details" className="mt-3 text-2xl font-bold">Thông tin thành viên</h2>
                {user ? <><div className="mt-7 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-xs text-[#8E8E93]">Tên hiển thị</p><p className="mt-2 break-words font-semibold">{user.name || 'Thành viên'}</p></div>
                  <div className="rounded-2xl border border-white/10 bg-black/20 p-4"><p className="text-xs text-[#8E8E93]">{user.email ? 'Email tài khoản' : 'Số điện thoại'}</p><p className="mt-2 break-all font-semibold">{user.email || user.phone || 'Chưa cập nhật'}</p></div>
                </div><p className="mt-5 text-sm leading-6 text-[#A1A1AA]">Thông tin đăng ký sẽ gắn với tài khoản đang đăng nhập.</p></> : <div className="mt-7 rounded-2xl border border-white/10 bg-black/20 p-5"><p className="font-semibold">Đăng nhập để tiếp tục</p><p className="mt-2 text-sm leading-6 text-[#A1A1AA]">Tạo tài khoản bằng số điện thoại hoặc Google để lưu yêu cầu đăng ký gói.</p><Link href={`/register?returnTo=${encodeURIComponent(returnTo)}`} className="mt-4 inline-flex text-sm font-semibold text-[#A5B4FC] hover:text-white">Tạo tài khoản →</Link></div>}
              </section>

              <section className="rounded-3xl border border-white/10 bg-[#121215] p-6 sm:p-8" aria-labelledby="payment-details">
                <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#818CF8]">02 / THANH TOÁN</p>
                <h2 id="payment-details" className="mt-3 text-2xl font-bold">Phương thức thanh toán</h2>
                <div className="mt-6 flex items-start gap-4 rounded-2xl border border-[#6366F1]/50 bg-[#6366F1]/10 p-5">
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#6366F1]/25 text-xl">↗</span>
                  <div><p className="font-semibold">Thanh toán bằng mã đơn</p><p className="mt-1 text-sm leading-6 text-[#B8B8C3]">Sau bước này, bạn sẽ xem mã đơn, số tiền và các trạng thái thanh toán trên một trang riêng.</p></div>
                </div>
                <p className="mt-4 text-xs leading-5 text-[#8E8E93]">Giao dịch trực tuyến chưa được kết nối; trang tiếp theo dùng để trình bày quy trình.</p>
              </section>
            </div>

            <aside className="h-fit rounded-3xl border border-[#6366F1]/35 bg-[#121215] p-6 shadow-[0_18px_70px_rgba(37,35,112,0.2)] sm:p-8" aria-labelledby="order-summary">
              <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#A5B4FC]">03 / TỔNG QUAN</p>
              <h2 id="order-summary" className="mt-3 text-2xl font-bold">Chi tiết đăng ký</h2>
              <div className="mt-7 rounded-2xl border border-white/10 bg-black/20 p-5">
                <div className="flex items-start justify-between gap-4"><div><p className="text-xl font-bold">{plan.name}</p><p className="mt-1 text-sm text-[#A1A1AA]">{plan.downloadLimit} lượt tải mỗi tháng</p></div><span className="rounded-full bg-[#6366F1]/20 px-3 py-1 text-xs font-semibold text-[#C7D2FE]">{plan.billingInterval === 'year' ? 'Hằng năm' : 'Hằng tháng'}</span></div>
                {plan.description && <p className="mt-5 border-t border-white/10 pt-5 text-sm leading-6 text-[#B8B8C3]">{plan.description}</p>}
              </div>
              <div className="mt-6 flex items-center justify-between border-b border-white/10 pb-5 text-sm"><span className="text-[#A1A1AA]">Giá gói</span><strong>{currency(plan.priceVnd)}</strong></div>
              <div className="mt-5 flex items-center justify-between"><span className="font-semibold">Tổng cần thanh toán</span><strong className="text-2xl text-[#A5B4FC]">{currency(plan.priceVnd)}</strong></div>

              {!user ? (
                <Link href={`/register?returnTo=${encodeURIComponent(returnTo)}`} className="mt-8 inline-flex min-h-14 w-full items-center justify-center rounded-full bg-white px-6 font-bold text-black transition hover:bg-[#C7D2FE]">Tạo tài khoản</Link>
              ) : alreadyActive ? (
                <div role="status" className="mt-8 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-sm text-emerald-200">Bạn đang sử dụng gói này.</div>
              ) : pending ? (
                <div role="status" className="mt-8 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-5">
                  <p className="text-lg font-bold text-amber-200">Yêu cầu đang chờ xử lý</p>
                  <p className="mt-2 text-sm leading-6 text-[#E5D6B0]">{pendingForThisPlan ? 'Yêu cầu đăng ký của bạn đã được ghi nhận.' : `Bạn đã có yêu cầu cho gói ${membership?.planId?.toUpperCase()}.`} Tiếp tục đến trang thanh toán để xem mã đơn và hoàn tất quy trình.</p>
                  {membership?.id && <p className="mt-3 break-all text-xs text-[#C9B88A]">Mã yêu cầu: {membership.id}</p>}
                  {membership?.id && <Link href={`/pricing/payment?requestId=${encodeURIComponent(membership.id)}`} className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-amber-200 px-5 text-sm font-bold text-[#201609]">Tiếp tục thanh toán →</Link>}
                </div>
              ) : (
                <form onSubmit={submitRequest} className="mt-8">
                  <button type="submit" disabled={submitting} className="min-h-14 w-full rounded-full bg-white px-6 font-bold text-black transition hover:bg-[#C7D2FE] disabled:cursor-wait disabled:opacity-60">{submitting ? 'Đang gửi yêu cầu...' : 'Tiếp tục đăng ký gói'}</button>
                  <p className="mt-3 text-center text-xs leading-5 text-[#8E8E93]">Bạn sẽ kiểm tra đơn trước khi xác nhận.</p>
                </form>
              )}
              {error && <p role="alert" className="mt-5 rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">{error}</p>}
              <Link href="/account" className="mt-6 inline-flex text-sm text-[#A5B4FC] hover:text-white">Xem tài khoản →</Link>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
