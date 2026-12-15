'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import { useAuth } from '@/context/AuthContext';
import { isDevelopmentMockUser } from '@/services/developmentMockAuthAdapter';
import type { MembershipPlan } from '@/types';
import { PricingCycleToggle, RollingPrice, pricingMotionStyles as motionStyles, type PricingCycle } from '@/components/PricingMotion';

export default function PricingPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [currentPlan, setCurrentPlan] = useState('free');
  const [membershipStatus, setMembershipStatus] = useState('free');
  const [quota, setQuota] = useState<{ downloadLimit: number; downloadsUsed: number; resetAt: string } | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [cycle, setCycle] = useState<PricingCycle>('month');
  const planGridRef = useRef<HTMLFieldSetElement>(null);
  const [planFrame, setPlanFrame] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const comparisonRef = useRef<HTMLElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const requests = [
      fetch('/api/membership/plans').then((response) => {
        if (!response.ok) throw new Error('Không thể tải danh sách gói.');
        return response.json();
      }),
      user && !isDevelopmentMockUser(user) ? fetch('/api/membership', { credentials: 'include' }).then((response) => {
        if (!response.ok) throw new Error('Không thể tải gói tài khoản.');
        return response.json();
      }) : Promise.resolve(null),
    ] as const;
    Promise.all(requests)
      .then(([planData, membershipData]) => {
        setPlans(Array.isArray(planData.plans) ? planData.plans : []);
        setCurrentPlan(membershipData?.currentPlan ?? 'free');
        setSelectedPlanId((selected) => selected || membershipData?.currentPlan || (planData.plans ?? []).find((plan: MembershipPlan) => plan.id === 'pro')?.id || (planData.plans ?? [])[0]?.id || '');
        setMembershipStatus(membershipData?.membershipStatus ?? 'free');
        setQuota(membershipData?.quota ?? null);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Không thể tải thông tin gói thành viên.'))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    const grid = planGridRef.current;
    if (!grid || !selectedPlanId) return;
    const target = Array.from(grid.querySelectorAll<HTMLElement>('[data-plan-id]')).find((item) => item.dataset.planId === selectedPlanId);
    if (!target) return;
    const measure = () => setPlanFrame({ x: target.offsetLeft, y: target.offsetTop, width: target.offsetWidth, height: target.offsetHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    observer.observe(target);
    return () => observer.disconnect();
  }, [plans, selectedPlanId]);

  const canEstimateYear = plans.length > 0 && plans.every((plan) => plan.id === 'free' || plan.billingInterval === 'month');

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-36">
        <p className="text-xs uppercase tracking-widest text-[#06B6D4]">GÓI THÀNH VIÊN</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Chọn gói phù hợp</h1>
        <p className="mt-4 max-w-2xl text-[#A1A1AA]">So sánh giá và hạn mức tải trước khi chọn. Đăng ký trực tuyến cho gói Pro và Studio hiện chưa được mở.</p>

        {user && (
          <div className="mt-6 inline-flex flex-wrap items-center gap-3 rounded-full border border-[#232328] bg-[#121215] px-5 py-2 text-sm text-[#C7D2FE]">
            <span>Tài khoản: <strong>{user.email}</strong></span>
            <span className="text-[#8E8E93]">·</span>
            <span>Gói hiện tại: <strong className="uppercase text-emerald-400">{currentPlan}</strong></span>
          </div>
        )}

        {user && membershipStatus === 'expired' && <p className="mt-5 text-sm text-[#C4B5FD]">Gói trước đây đã hết hạn; tài khoản đang dùng gói Free.</p>}
        {user && quota && <p className="mt-3 text-sm text-[#8E8E93]">Đã dùng {quota.downloadsUsed}/{quota.downloadLimit} lượt · làm mới {new Date(quota.resetAt).toLocaleDateString('vi-VN')}</p>}

        {canEstimateYear && <div className="mt-9 flex flex-col items-center gap-3">
          <PricingCycleToggle cycle={cycle} onChange={setCycle} />
          <p className="max-w-lg text-center text-xs leading-5 text-[#8E8E93]">{cycle === 'year' ? 'Ước tính 12 tháng = giá tháng × 12. DesignVault chưa mở gói năm hoặc ưu đãi thanh toán.' : 'Giá hiển thị theo tháng. Gói Pro và Studio hiện chưa mở đăng ký trực tuyến.'}</p>
        </div>}

        {loading ? (
          <p className="mt-12 text-[#8E8E93]">Đang tải các gói...</p>
        ) : error ? (
          <p role="alert" className="mt-12 text-rose-400">{error}</p>
        ) : plans.length === 0 ? (
          <p className="mt-12 text-[#8E8E93]">Hiện chưa có gói thành viên khả dụng.</p>
        ) : (
          <fieldset ref={planGridRef} className={`${motionStyles.planGrid} mt-12 grid min-w-0 gap-6 border-0 p-0 md:grid-cols-3`}>
            <legend className="sr-only">Chọn gói để so sánh</legend>
            {planFrame && <span className={motionStyles.planFrame} aria-hidden="true" style={{ width: planFrame.width, height: planFrame.height, transform: `translate(${planFrame.x}px, ${planFrame.y}px)` }} />}
            {plans.map((plan) => {
              const isCurrent = Boolean(user && currentPlan === plan.id);
              const isFree = plan.id === 'free';
              const selected = selectedPlanId === plan.id;
              const displayedPrice = canEstimateYear && cycle === 'year' ? plan.priceVnd * 12 : plan.priceVnd;
              const benefits = [
                `${plan.downloadLimit} lượt tải mỗi tháng`,
                'Duyệt toàn bộ danh mục tài nguyên',
                'Lưu tài nguyên đã sở hữu vào thư viện',
                'Theo dõi hạn mức trong trang tài khoản',
              ];

              return (
                <article key={plan.id} data-plan-id={plan.id} className={`relative flex min-h-[440px] min-w-0 flex-col rounded-3xl border bg-[#121215] p-7 transition ${isCurrent ? 'border-[#6366F1]/50' : 'border-[#232328]'}`}>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h2 className="text-2xl font-semibold">{plan.name}</h2>
                        <p className="mt-2 text-sm text-[#8E8E93]">{isFree ? 'Bắt đầu khám phá DesignVault' : plan.id === 'pro' ? 'Dành cho nhu cầu tải thường xuyên' : 'Dành cho nhóm có nhu cầu tải cao'}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {isCurrent && <span className="rounded-full bg-[#6366F1]/20 px-3 py-1 text-xs font-semibold text-[#C7D2FE]">Gói hiện tại</span>}
                        <label className={motionStyles.planSelect}>
                          <input type="radio" name="pricing-plan" aria-label={`Chọn gói ${plan.name} để so sánh`} value={plan.id} checked={selected} onChange={() => setSelectedPlanId(plan.id)} />
                          <span className={motionStyles.planDot} aria-hidden="true" />
                        </label>
                      </div>
                    </div>
                    <p className="mt-7"><RollingPrice value={displayedPrice} /></p>
                    <p className="mt-1 text-xs text-[#A1A1AA]">{canEstimateYear && cycle === 'year' ? 'ước tính cho 12 tháng' : plan.billingInterval === 'year' ? 'mỗi năm' : plan.billingInterval === 'lifetime' ? 'một lần' : 'mỗi tháng'}</p>
                    <p className="mt-2 text-sm text-[#8E8E93]">{plan.downloadLimit} lượt tải / tháng</p>
                    <ul key={`${plan.id}-${selected}`} className={`${motionStyles.featureList} mt-7 space-y-3 border-t border-[#232328] pt-6`}>
                      {benefits.map((benefit, index) => <li key={benefit} style={{ '--feature-order': index } as React.CSSProperties} className="flex gap-3 text-sm text-[#D4D4D8]"><span aria-hidden="true" className="text-[#818CF8]">✓</span><span>{benefit}</span></li>)}
                    </ul>
                  </div>

                  <div className="mt-8">
                    {isCurrent ? (
                      <span className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-emerald-500/40 text-sm font-semibold text-emerald-400">Đang sử dụng</span>
                    ) : isFree ? (
                      <Link href={user ? '/account/downloads' : '/register?returnTo=%2Fpricing'} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-white text-sm font-bold text-black hover:bg-[#A5B4FC]">
                        {user ? 'Mở thư viện' : 'Bắt đầu miễn phí'}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        aria-pressed={selected}
                        aria-controls="plan-comparison"
                        onClick={() => {
                          setSelectedPlanId(plan.id);
                          setComparisonOpen(true);
                          requestAnimationFrame(() => comparisonRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' }));
                        }}
                        className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-[#6366F1]/70 text-sm font-semibold text-[#C7D2FE] transition hover:bg-[#6366F1]/15"
                      >
                        Xem quyền lợi {plan.name}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </fieldset>
        )}

        {plans.length > 0 && (
          <section ref={comparisonRef} id="plan-comparison" className="mt-10 scroll-mt-24 rounded-3xl border border-[#232328] bg-[#121215] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#818CF8]">SO SÁNH</p>
                <h2 className="mt-2 font-serif text-2xl font-semibold">Quyền lợi theo gói</h2>
              </div>
              <button type="button" aria-expanded={comparisonOpen} aria-controls="plan-comparison-table" onClick={() => setComparisonOpen((open) => !open)} className="min-h-11 rounded-full border border-[#393940] px-4 text-sm text-white hover:border-[#818CF8]">
                {comparisonOpen ? 'Thu gọn bảng' : 'Xem bảng so sánh'}
              </button>
            </div>
            {comparisonOpen && (
              <div id="plan-comparison-table" className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                  <thead><tr className="border-b border-[#393940] text-[#A1A1AA]"><th scope="col" className="py-3 pr-4 font-medium">Thông tin</th>{plans.map((plan) => <th scope="col" key={plan.id} className={`px-4 py-3 font-semibold ${selectedPlanId === plan.id ? 'text-[#C7D2FE]' : 'text-white'}`}>{plan.name}</th>)}</tr></thead>
                  <tbody>
                    <tr className="border-b border-[#232328]"><th scope="row" className="py-4 pr-4 font-medium text-[#D4D4D8]">{canEstimateYear && cycle === 'year' ? 'Ước tính 12 tháng' : 'Giá hiển thị'}</th>{plans.map((plan) => <td key={plan.id} className="px-4 py-4">{(canEstimateYear && cycle === 'year' ? plan.priceVnd * 12 : plan.priceVnd).toLocaleString('vi-VN')}₫</td>)}</tr>
                    <tr className="border-b border-[#232328]"><th scope="row" className="py-4 pr-4 font-medium text-[#D4D4D8]">Hạn mức tải</th>{plans.map((plan) => <td key={plan.id} className="px-4 py-4">{plan.downloadLimit} lượt / tháng</td>)}</tr>
                    <tr><th scope="row" className="py-4 pr-4 font-medium text-[#D4D4D8]">Đăng ký trực tuyến</th>{plans.map((plan) => <td key={plan.id} className="px-4 py-4">{plan.id === 'free' ? 'Có thể bắt đầu miễn phí' : 'Chưa mở'}</td>)}</tr>
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}
