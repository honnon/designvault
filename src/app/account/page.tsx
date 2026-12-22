'use client';

import { FormEvent, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { isDevelopmentMockUser } from '@/services/developmentMockAuthAdapter';
import styles from './AccountPage.module.css';

type Shortcut = { href: string; title: string; description: string; icon: 'orders' | 'downloads' | 'wishlist' | 'recent' };

const shortcuts: Shortcut[] = [
  { href: '/account/orders', title: 'Đơn hàng', description: 'Theo dõi các đơn đã tạo', icon: 'orders' },
  { href: '/account/downloads', title: 'Thư viện tải xuống', description: 'Mở lại tài nguyên của bạn', icon: 'downloads' },
  { href: '/account/wishlist', title: 'Danh sách yêu thích', description: 'Các sản phẩm đã lưu', icon: 'wishlist' },
  { href: '/account/recently-viewed', title: 'Đã xem gần đây', description: 'Tiếp tục khám phá', icon: 'recent' },
];

export default function AccountPage() {
  return <RequireAuth><AccountContent /></RequireAuth>;
}

function AccountContent() {
  const { user, logout, updateProfile } = useAuth();
  const demoAccount = isDevelopmentMockUser(user);
  const [membership, setMembership] = useState<{ plan: string; status: string; pendingPlan?: string } | null>(() => demoAccount ? { plan: 'free', status: 'development' } : null);
  const [quota, setQuota] = useState<{ downloadLimit: number; downloadsUsed: number; resetAt: string }>();
  const [accountDataLoading, setAccountDataLoading] = useState(!demoAccount);
  const [accountDataError, setAccountDataError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [profileName, setProfileName] = useState(user?.name ?? '');
  const [profileMessage, setProfileMessage] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileMessage('');
    setProfileSaving(true);
    try {
      const result = await updateProfile(profileName.trim());
      if (result.ok) setProfileName(result.user?.name ?? profileName.trim());
      setProfileMessage(result.ok ? 'Hồ sơ đã được cập nhật.' : result.error ?? 'Không thể cập nhật hồ sơ.');
    } catch {
      setProfileMessage('Không thể kết nối để cập nhật hồ sơ.');
    } finally {
      setProfileSaving(false);
    }
  }

  const handleLogout = async () => {
    setLogoutError('');
    try {
      await logout();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Không thể đăng xuất khỏi tài khoản.');
    }
  };

  useEffect(() => {
    if (demoAccount) return;
    const controller = new AbortController();
    Promise.all([
      fetch('/api/membership', { signal: controller.signal }).then((response) => response.json()),
      fetch('/api/entitlements', { signal: controller.signal }).then((response) => {
        if (!response.ok) throw new Error('Không thể tải hạn mức tài khoản.');
        return response.json();
      }),
    ])
      .then(([membershipData, entitlementData]) => {
        const plan = membershipData?.currentPlan ?? membershipData?.membership?.plan ?? 'free';
        setMembership({ plan, status: membershipData?.membershipStatus ?? 'free', pendingPlan: membershipData?.pendingRequest?.planId });
        setQuota(entitlementData?.quota);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setAccountDataError(error instanceof Error ? error.message : 'Không thể tải thông tin tài khoản.');
      })
      .finally(() => { if (!controller.signal.aborted) setAccountDataLoading(false); });
    return () => controller.abort();
  }, [demoAccount]);

  const remaining = quota ? Math.max(0, quota.downloadLimit - quota.downloadsUsed) : 0;
  const displayName = user?.name?.trim() || user?.email?.split('@')[0] || 'Thành viên';
  const initials = displayName.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('vi')).join('') || 'DV';
  const role = user?.role === 'seller' ? 'Nhà sáng tạo' : user?.role === 'admin' ? 'Quản trị viên' : 'Thành viên';
  const roleDescription = user?.role === 'seller'
    ? 'Quản lý tài nguyên và hoạt động bán hàng trong Seller Studio.'
    : user?.role === 'admin'
      ? 'Quản lý nội dung và vận hành tại trang quản trị.'
      : 'Mua, lưu và quản lý tài nguyên thiết kế của bạn.';
  const roleHref = user?.role === 'seller' ? '/seller' : user?.role === 'admin' ? '/admin' : '/seller/apply';
  const roleAction = user?.role === 'seller' ? 'Mở Seller Studio' : user?.role === 'admin' ? 'Mở trang quản trị' : 'Tìm hiểu bán hàng';

  return (
    <main className={styles.accountPage}>
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <div className={styles.accountContainer}>
        <div className={styles.breadcrumb}><span>DESIGNVAULT</span><span aria-hidden="true">/</span><span>TÀI KHOẢN</span></div>

        <section className={styles.profileHero} aria-labelledby="account-title">
          <div className={styles.profileIdentity}>
            <div className={styles.avatar} aria-hidden="true">{initials}</div>
            <div className={styles.profileCopy}>
              <p className={styles.eyebrow}>KHÔNG GIAN CỦA BẠN</p>
              <h1 id="account-title">Xin chào, <span>{displayName}</span></h1>
              <p className={styles.email}>{user?.email || user?.phone || 'Chưa có thông tin liên hệ'}</p>
            </div>
          </div>
          <div className={styles.heroMeta}>
            <span className={`${styles.roleBadge} ${user?.role === 'admin' ? styles.adminBadge : user?.role === 'seller' ? styles.sellerBadge : ''}`}><span className={styles.statusDot} />{role}</span>
            <p>{roleDescription}</p>
            <Link href={roleHref} className={styles.roleAction}>{roleAction}<span aria-hidden="true">↗</span></Link>
          </div>
        </section>

        <section className={styles.accountSection} aria-labelledby="shortcuts-title">
          <div className={styles.sectionHeading}>
            <div><p className={styles.eyebrow}>TRUY CẬP NHANH</p><h2 id="shortcuts-title">Thư viện cá nhân</h2></div>
            <span className={styles.sectionNote}>Tài khoản · 04 mục</span>
          </div>
          <div className={styles.shortcutGrid}>
            {shortcuts.map((item, index) => <Link key={item.href} href={item.href} className={styles.shortcutCard}>
              <span className={styles.shortcutIcon}><AccountIcon name={item.icon} /></span>
              <span className={styles.shortcutText}><strong>{item.title}</strong><small>{item.description}</small></span>
              <span className={styles.shortcutArrow} aria-hidden="true">↗</span>
              <span className={styles.shortcutIndex}>{String(index + 1).padStart(2, '0')}</span>
            </Link>)}
          </div>
        </section>

        <div className={styles.detailsGrid}>
          <form onSubmit={saveProfile} className={styles.profileCard}>
            <div className={styles.cardHeading}><span className={styles.cardIcon}><AccountIcon name="profile" /></span><div><p className={styles.eyebrow}>THÔNG TIN CÁ NHÂN</p><h2>Hồ sơ</h2></div></div>
            <label htmlFor="account-display-name">Tên hiển thị</label>
            <div className={styles.nameField}><input id="account-display-name" value={profileName} onChange={(event) => setProfileName(event.target.value)} maxLength={100} required autoComplete="name" /><button disabled={profileSaving || profileName.trim() === user?.name}>{profileSaving ? 'Đang lưu…' : 'Lưu thay đổi'}</button></div>
            <div className={styles.emailField}><span>{user?.email ? 'Email tài khoản' : 'Số điện thoại đăng nhập'}</span><strong>{user?.email || user?.phone || 'Chưa cập nhật'}</strong><small>{user?.email ? 'Email được quản lý bởi phương thức đăng nhập hiện tại.' : 'Số điện thoại này chưa được xác minh qua SMS.'}</small></div>
            {profileMessage && <p role="status" className={styles.formMessage}>{profileMessage}</p>}
          </form>

          <section className={styles.usageCard} aria-labelledby="usage-title">
            <div className={styles.cardHeading}><span className={styles.cardIcon}><AccountIcon name="downloads" /></span><div><p className={styles.eyebrow}>QUYỀN SỬ DỤNG</p><h2 id="usage-title">Gói & lượt tải</h2></div></div>
            <div className={styles.usageRows}>
              <div className={styles.usageRow}><span>Gói hiện tại</span><strong>{accountDataLoading ? 'Đang tải…' : membership?.plan ?? 'Miễn phí'}</strong></div>
              <div className={styles.usageRow}><span>Lượt tải còn lại</span><strong>{accountDataLoading ? '…' : quota ? remaining : '—'}</strong></div>
            </div>
            <p className={styles.usageNote}>{membership?.pendingPlan ? `Yêu cầu gói ${membership.pendingPlan.toUpperCase()} đang chờ xác nhận thanh toán.` : quota ? `${quota.downloadsUsed}/${quota.downloadLimit} lượt đã dùng · làm mới ${new Date(quota.resetAt).toLocaleDateString('vi-VN')}` : demoAccount ? 'Tài khoản demo chưa có hạn mức tải.' : accountDataLoading ? 'Đang đồng bộ quyền sử dụng.' : membership?.status === 'expired' ? 'Gói trước đây đã hết hạn.' : 'Chưa có hạn mức tải khả dụng.'}</p>
            <Link href="/pricing" className={styles.usageLink}>Xem quyền lợi tài khoản<span aria-hidden="true">→</span></Link>
          </section>
        </div>

        {accountDataError && <p role="alert" className={styles.errorMessage}>{accountDataError}</p>}
        <div className={styles.signoutBar}>
          <div><strong>Cần đổi tài khoản?</strong><span>Đăng xuất an toàn khỏi thiết bị này.</span></div>
          <button type="button" onClick={() => void handleLogout()} className={styles.signoutButton}>Đăng xuất<span aria-hidden="true">↗</span></button>
        </div>
        {logoutError && <p role="alert" className={styles.errorMessage}>{logoutError}</p>}
      </div>
    </main>
  );
}

function AccountIcon({ name }: { name: Shortcut['icon'] | 'profile' }) {
  const paths: Record<Shortcut['icon'] | 'profile', ReactNode> = {
    orders: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 9h8M8 13h5M8 3v4M16 3v4" /></>,
    downloads: <><path d="M12 3v11m0 0 4-4m-4 4-4-4" /><path d="M5 17v3h14v-3" /></>,
    wishlist: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
    recent: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    profile: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-1.5a7 7 0 0 1 14 0V21" /></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
