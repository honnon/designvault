'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import { UI_STRINGS } from '@/constants/ui-strings';
import type { MembershipPlan } from '@/types';
import { isDevelopmentMockUser } from '@/services/developmentMockAuthAdapter';

export default function PricingPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<string>('free');
  const [membershipStatus, setMembershipStatus] = useState('free');
  const [quota, setQuota] = useState<{ downloadLimit: number; downloadsUsed: number; resetAt: string } | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const demoAccount = isDevelopmentMockUser(user);
    const requests = [
      fetch('/api/membership/plans').then((response) => {
        if (!response.ok) throw new Error('Không thể tải danh sách gói.');
        return response.json();
      }),
      user && !demoAccount ? fetch('/api/membership', { credentials: 'include' }).then((response) => {
        if (!response.ok) throw new Error('Không thể tải gói tài khoản.');
        return response.json();
      }) : Promise.resolve(null),
    ] as const;
    Promise.all(requests)
      .then(([planData, membershipData]) => {
        setPlans(Array.isArray(planData.plans) ? planData.plans : []);
        setCurrentPlan(membershipData?.currentPlan ?? 'free');
        setMembershipStatus(membershipData?.membershipStatus ?? 'free');
        setQuota(membershipData?.quota ?? null);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Không thể tải thông tin gói thành viên.'))
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-36">
        <p className="text-xs uppercase tracking-widest text-[#06B6D4]">MEMBERSHIP</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Chọn gói phù hợp</h1>
        <p className="mt-4 max-w-xl text-[#8E8E93]">{UI_STRINGS.membershipPaymentNotImplemented}</p>
        {isDevelopmentMockUser(user) && <p role="status" className="mt-3 text-sm text-amber-300">Phiên đăng nhập DEVELOPMENT chỉ dùng để xem giao diện; thanh toán và membership cần xác thực máy chủ.</p>}

        {user && (
          <div className="mt-6 inline-flex items-center gap-3 rounded-full border border-[#232328] bg-[#121215] px-5 py-2 text-sm text-[#A5B4FC]">
            <span>Tài khoản: <strong>{user.email}</strong></span>
            <span className="text-[#8E8E93]">·</span>
            <span>Gói hiện tại: <strong className="uppercase text-emerald-400">{currentPlan}</strong></span>
          </div>
        )}

        {user && membershipStatus === 'expired' && (
          <p className="mt-6 text-sm text-amber-300">Gói thành viên trước đây đã hết hạn; tài khoản đang sử dụng gói Free.</p>
        )}
        {user && quota && (
          <p className="mt-3 text-sm text-[#8E8E93]">Quota hiện tại: {quota.downloadsUsed}/{quota.downloadLimit} lượt tải · reset {new Date(quota.resetAt).toLocaleDateString('vi-VN')}</p>
        )}
        {loading ? (
          <p className="mt-12 text-[#8E8E93]">Đang tải các gói...</p>
        ) : error ? (
          <p role="alert" className="mt-12 text-rose-400">{error}</p>
        ) : plans.length === 0 ? (
          <p className="mt-12 text-[#8E8E93]">Hiện chưa có gói thành viên khả dụng.</p>
        ) : <div className="mt-12 grid gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = user && currentPlan === plan.id;
            const isFree = plan.id === 'free';
            const formattedPrice =
              plan.priceVnd === 0
                ? '0₫'
                : `${plan.priceVnd.toLocaleString('vi-VN')}₫`;

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-3xl border bg-[#121215] p-7 transition ${
                  isCurrent || selectedPlan?.id === plan.id ? 'border-[#6366F1] shadow-[0_0_25px_rgba(99,102,241,0.2)]' : 'border-[#232328]'
                }`}
              >
                {isCurrent && (
                  <span className="absolute -top-3 right-6 rounded-full bg-[#6366F1] px-3 py-0.5 text-xs font-bold uppercase text-white">
                    Gói của bạn
                  </span>
                )}
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-semibold">{plan.name}</h2>
                    {!isFree && (
                      <span className="rounded-full border border-amber-400/30 px-2.5 py-0.5 text-[10px] uppercase text-amber-300">
                        MOCKED
                      </span>
                    )}
                  </div>
                  <p className="mt-5 text-3xl font-bold text-[#A5B4FC]">{formattedPrice}</p>
                  <p className="mt-4 font-medium text-white">{plan.downloadLimit} lượt tải / tháng</p>
                  <p className="mt-2 text-sm text-[#8E8E93]">
                    {plan.id === 'pro'
                      ? 'Tải không giới hạn kho Icon vector, Font chữ độc quyền, Ảnh Stock 8K và File PSD Mockup chuyên nghiệp'
                      : plan.description}
                  </p>
                </div>

                <div className="mt-8 border-t border-[#232328] pt-6">
                  {isCurrent ? (
                    <span className="inline-block w-full rounded-full border border-emerald-500/40 py-3 text-center text-sm font-semibold text-emerald-400">
                      ✓ Đang sử dụng
                    </span>
                  ) : isFree ? (
                    <Link
                      href={user ? '/account/downloads' : '/register?returnTo=%2Fpricing'}
                      className="inline-block w-full rounded-full bg-white py-3 text-center text-sm font-bold text-black hover:bg-[#A5B4FC]"
                    >
                      {user ? 'Mở thư viện' : 'Bắt đầu miễn phí'}
                    </Link>
                  ) : (
                    <div className="text-center">
                      <button
                        type="button"
                        aria-pressed={selectedPlan?.id === plan.id}
                        onClick={() => setSelectedPlan(plan)}
                        className={`inline-block w-full rounded-full border py-3 text-sm transition-colors ${selectedPlan?.id === plan.id ? 'border-[#6366F1] text-white' : 'border-[#232328] text-[#8E8E93] hover:border-white/50 hover:text-white'}`}
                      >
                        {selectedPlan?.id === plan.id ? 'Đang xem gói này' : 'Xem gói này'}
                      </button>
                      <p className="mt-2 text-[11px] text-amber-300">Thanh toán thành viên chưa khả dụng</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>}
        {selectedPlan && (
          <p role="status" className="mt-6 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">
            Bạn đang xem gói {selectedPlan.name}. Đây chỉ là lựa chọn xem thông tin; chưa phát sinh thanh toán hoặc thay đổi membership.
          </p>
        )}
      </section>
    </main>
  );
}

