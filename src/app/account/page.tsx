'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { isDevelopmentMockUser } from '@/services/developmentMockAuthAdapter';

export default function AccountPage() {
  return <RequireAuth><AccountContent /></RequireAuth>;
}

function AccountContent() {
  const { user, logout } = useAuth();
  const demoAccount = isDevelopmentMockUser(user);
  const [membership, setMembership] = useState<{ plan: string; status: string } | null>(() => demoAccount ? { plan: 'free', status: 'development' } : null);
  const [quota, setQuota] = useState<{ downloadLimit: number; downloadsUsed: number; resetAt: string }>();
  const [accountDataLoading, setAccountDataLoading] = useState(!demoAccount);
  const [accountDataError, setAccountDataError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Không thể đăng xuất khỏi tài khoản demo.');
    }
  };

  useEffect(() => {
    if (demoAccount) return;
    Promise.all([
      fetch('/api/membership').then((response) => response.json()),
      fetch('/api/entitlements').then((response) => {
        if (!response.ok) throw new Error('Không thể tải quota tài khoản.');
        return response.json();
      }),
    ])
      .then(([membershipData, entitlementData]) => {
        const plan = membershipData?.currentPlan ?? membershipData?.membership?.plan ?? 'free';
        setMembership({ plan, status: membershipData?.membershipStatus ?? 'free' });
        setQuota(entitlementData?.quota);
      })
      .catch((error: unknown) => setAccountDataError(error instanceof Error ? error.message : 'Không thể tải thông tin tài khoản.'))
      .finally(() => setAccountDataLoading(false));
  }, [demoAccount, user]);

  const remaining = quota ? Math.max(0, quota.downloadLimit - quota.downloadsUsed) : 0;
  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-5xl px-6 pb-24 pt-36">
        <p className="text-xs uppercase tracking-widest text-[#06B6D4]">TÀI KHOẢN</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Xin chào, {user?.name}</h1>
        <p className="mt-3 text-[#8E8E93]">{user?.email}</p>
        {demoAccount && <p role="status" className="mt-5 text-sm text-amber-300">Tài khoản demo DEVELOPMENT: dữ liệu thư viện và lượt tải vẫn dùng xác thực máy chủ riêng.</p>}
        {accountDataError && <p role="alert" className="mt-5 text-sm text-rose-400">{accountDataError}</p>}
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
            <p className="text-sm text-[#8E8E93]">Gói hiện tại</p>
            <p className="mt-2 text-2xl font-semibold">{accountDataLoading ? 'Đang tải...' : membership?.plan ?? 'free'}</p>
            {membership?.status === 'expired' && <p className="mt-2 text-sm text-amber-300">Gói trước đây đã hết hạn.</p>}
            {demoAccount && <p className="mt-2 text-sm text-amber-300">Thanh toán gói thành viên chưa triển khai.</p>}
            <Link href="/pricing" className="mt-4 inline-block text-sm text-[#A5B4FC]">Xem gói tải →</Link>
          </div>
          <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
            <p className="text-sm text-[#8E8E93]">Lượt tải còn lại</p>
            <p className="mt-2 text-2xl font-semibold">{demoAccount ? '—' : accountDataLoading ? 'Đang tải...' : remaining}</p>
            <p className="mt-2 text-sm text-[#8E8E93]">{quota ? `${quota.downloadsUsed}/${quota.downloadLimit} đã dùng · reset ${new Date(quota.resetAt).toLocaleDateString('vi-VN')}` : demoAccount ? 'Cần phiên máy chủ để xem quota tải.' : accountDataLoading ? 'Đang tải quota...' : 'Chưa có quota khả dụng.'}</p>
          </div>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-4">
          {[
            ['/account/orders', 'Đơn hàng'],
            ['/account/downloads', 'Thư viện tải xuống'],
            ['/account/wishlist', 'Yêu thích'],
            ['/account/recently-viewed', 'Đã xem gần đây'],
          ].map(([href, label]) => <Link key={href} href={href} className="rounded-2xl border border-[#232328] bg-[#121215] p-6 text-lg hover:border-[#6366F1]">{label} →</Link>)}
        </div>
        {logoutError && <p role="alert" className="mt-6 text-sm text-rose-300">{logoutError}</p>}
        <button onClick={() => void handleLogout()} className="mt-10 min-h-11 text-sm text-[#8E8E93] underline hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6366F1]">Đăng xuất</button>
      </section>
    </main>
  );
}


