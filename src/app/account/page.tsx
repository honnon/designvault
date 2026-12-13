'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { isDevelopmentMockUser } from '@/services/developmentMockAuthAdapter';

export default function AccountPage() {
  return <RequireAuth><AccountContent /></RequireAuth>;
}

function AccountContent() {
  const { user, logout, updateProfile } = useAuth();
  const demoAccount = isDevelopmentMockUser(user);
  const [membership, setMembership] = useState<{ plan: string; status: string } | null>(() => demoAccount ? { plan: 'free', status: 'development' } : null);
  const [quota, setQuota] = useState<{ downloadLimit: number; downloadsUsed: number; resetAt: string }>();
  const [accountDataLoading, setAccountDataLoading] = useState(!demoAccount);
  const [accountDataError, setAccountDataError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [profileName,setProfileName]=useState(user?.name??'');
  const [profileMessage,setProfileMessage]=useState('');
  const [profileSaving,setProfileSaving]=useState(false);
  async function saveProfile(event:FormEvent){event.preventDefault();setProfileMessage('');setProfileSaving(true);try{const result=await updateProfile(profileName);setProfileMessage(result.ok?'Đã cập nhật hồ sơ.':result.error??'Không thể cập nhật hồ sơ.');}catch{setProfileMessage('Không thể kết nối để cập nhật hồ sơ.');}finally{setProfileSaving(false);}}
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
        <section aria-label="Vai trò tài khoản" className="mt-6 flex flex-col gap-4 rounded-2xl border border-[#232328] bg-[#121215] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#8E8E93]">VAI TRÒ HIỆN TẠI</p>
            <p className="mt-2 inline-flex rounded-full border border-[#6366F1]/40 bg-[#6366F1]/10 px-3 py-1 text-sm font-semibold text-[#C7D2FE]">
              {user?.role === 'seller' ? 'Seller' : user?.role === 'admin' ? 'Admin' : 'Thành viên'}
            </p>
            <p className="mt-2 max-w-xl text-sm text-[#8E8E93]">
              {user?.role === 'seller' ? 'Bạn vừa có thể mua tài nguyên, vừa có thể quản lý sản phẩm của mình trong Seller Studio.' : user?.role === 'admin' ? 'Bạn có thể quản lý nội dung và tài khoản trong trang quản trị.' : 'Bạn đang dùng tài khoản thành viên. Gửi yêu cầu seller nếu muốn đăng và quản lý tài nguyên trên DesignVault.'}
            </p>
          </div>
          {user?.role === 'seller' ? <Link href="/seller" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-black">Mở Seller Studio</Link> : user?.role === 'admin' ? <Link href="/admin" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-black">Mở trang quản trị</Link> : <Link href="/seller/apply" className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-white/20 px-5 text-sm font-semibold hover:border-white/50">Đăng ký / xem trạng thái</Link>}
        </section>
        <form onSubmit={saveProfile} className="mt-6 max-w-xl rounded-2xl border border-[#232328] bg-[#121215] p-5">
          <label htmlFor="account-display-name" className="block text-sm text-[#D4D4D8]">Tên hiển thị</label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row"><input id="account-display-name" value={profileName} onChange={(event)=>setProfileName(event.target.value)} maxLength={100} required className="field min-h-11 flex-1"/><button disabled={profileSaving||profileName.trim()===user?.name} className="min-h-11 rounded-full bg-white px-5 text-sm font-semibold text-black disabled:opacity-50">{profileSaving?'Đang lưu...':'Lưu hồ sơ'}</button></div>
          {profileMessage&&<p role="status" className="mt-3 text-sm text-[#A5B4FC]">{profileMessage}</p>}
        </form>
        {accountDataError && <p role="alert" className="mt-5 text-sm text-rose-400">{accountDataError}</p>}
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
            <p className="text-sm text-[#8E8E93]">Gói hiện tại</p>
            <p className="mt-2 text-2xl font-semibold">{accountDataLoading ? 'Đang tải...' : membership?.plan ?? 'free'}</p>
            {membership?.status === 'expired' && <p className="mt-2 text-sm text-amber-300">Gói trước đây đã hết hạn.</p>}
            <Link href="/pricing" className="mt-4 inline-block text-sm text-[#A5B4FC]">Xem gói tải →</Link>
          </div>
          <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
            <p className="text-sm text-[#8E8E93]">Lượt tải còn lại</p>
            <p className="mt-2 text-2xl font-semibold">{accountDataLoading ? 'Đang tải...' : quota ? remaining : '—'}</p>
            <p className="mt-2 text-sm text-[#8E8E93]">{quota ? `${quota.downloadsUsed}/${quota.downloadLimit} đã dùng · làm mới ${new Date(quota.resetAt).toLocaleDateString('vi-VN')}` : demoAccount ? 'Chưa có dữ liệu hạn mức cho tài khoản này.' : accountDataLoading ? 'Đang tải quota...' : 'Chưa có quota khả dụng.'}</p>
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
        <button type="button" onClick={() => void handleLogout()} className="mt-10 inline-flex min-h-11 items-center rounded-full border border-rose-300/30 px-5 text-sm font-semibold text-rose-200 transition-colors hover:border-rose-300/60 hover:bg-rose-300/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6366F1]">Đăng xuất khỏi tài khoản</button>
      </section>
    </main>
  );
}


