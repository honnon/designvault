'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import styles from './AdminPage.module.css';
import type {
  Product,
  Order,
  User,
  Category,
  MembershipPlan,
  SellerApplication,
  ViolationReport,
} from '@/types';

type Tab =
  | 'overview'
  | 'users'
  | 'seller_applications'
  | 'moderation'
  | 'reports'
  | 'categories'
  | 'membership'
  | 'transactions'
  | 'analytics';

async function readAdminResource<T extends object>(endpoint: string): Promise<T> {
  const response = await fetch(endpoint, { credentials: 'include', cache: 'no-store' });
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
      ? data.error
      : `Yêu cầu ${endpoint} thất bại (${response.status}).`;
    throw new Error(detail);
  }
  if (!data || typeof data !== 'object') throw new Error(`API ${endpoint} trả dữ liệu không hợp lệ.`);
  return data as T;
}

export default function AdminPage() {
  return (
    <RequireAuth>
      <AdminContent />
    </RequireAuth>
  );
}

function AdminContent() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('overview');

  // Data states
  const [products, setProducts] = useState<Product[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<Product[] | null>(null);
  const [catalogLoadError, setCatalogLoadError] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [sellerApps, setSellerApps] = useState<SellerApplication[]>([]);
  const [revealedSellerId, setRevealedSellerId] = useState<string | null>(null);
  const [reports, setReports] = useState<ViolationReport[]>([]);
  const [adminDataSource, setAdminDataSource] = useState<'supabase' | 'json-store' | null>(null);
  const [adminDataError, setAdminDataError] = useState('');
  const [adminDataReloadKey, setAdminDataReloadKey] = useState(0);
  const paidOrders = useMemo(() => orders.filter((order) => order.paymentStatus === 'paid' || (!order.paymentStatus && order.status === 'completed')), [orders]);

  // UI / Action states
  const [query, setQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<string>('all');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [loading, setLoading] = useState(true);

  // User Lock Modal State
  const [lockModalUser, setLockModalUser] = useState<User | null>(null);
  const [lockReasonInput, setLockReasonInput] = useState('');

  // Reject Modal State for Products / Seller Apps
  const [rejectModalItem, setRejectModalItem] = useState<{ type: 'product' | 'seller'; id: string; title: string } | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  // Category Edit / Add State
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#6366F1');

  useEffect(() => {
    if (user?.role !== 'admin') return;

    let active = true;
    Promise.all([
      readAdminResource<{ products?: Product[] }>('/api/admin/products'),
      readAdminResource<{ orders?: Order[] }>('/api/admin/orders'),
      readAdminResource<{ users?: User[] }>('/api/admin/users'),
      readAdminResource<{ categories?: Category[]; source?: string }>('/api/admin/categories'),
      readAdminResource<{ plans?: MembershipPlan[] }>('/api/membership/plans'),
      readAdminResource<{ applications?: SellerApplication[] }>('/api/admin/seller-applications'),
      readAdminResource<{ reports?: ViolationReport[] }>('/api/admin/reports'),
    ])
      .then(([prodRes, orderRes, userRes, catRes, planRes, appRes, repRes]) => {
        if (!Array.isArray(prodRes.products) || !Array.isArray(orderRes.orders)
          || !Array.isArray(userRes.users) || !Array.isArray(catRes.categories)
          || !Array.isArray(planRes.plans) || !Array.isArray(appRes.applications)
          || !Array.isArray(repRes.reports)) {
          throw new Error('Một API quản trị trả về thiếu danh sách dữ liệu. Hãy thử tải lại.');
        }
        if (catRes.source !== 'supabase' && catRes.source !== 'json-store') {
          throw new Error('API danh mục không xác nhận được nguồn dữ liệu. Hãy kiểm tra cấu hình Supabase.');
        }
        if (!active) return;
        setProducts(prodRes.products);
        setOrders(orderRes.orders);
        setUsers(userRes.users);
        setCategories(catRes.categories);
        setPlans(planRes.plans);
        setSellerApps(appRes.applications);
        setReports(repRes.reports);
        setAdminDataSource(catRes.source);
        setAdminDataError('');
      })
      .catch((error: unknown) => {
        if (active) setAdminDataError(error instanceof Error ? error.message : 'Không thể tải dữ liệu quản trị.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.id, user?.role, adminDataReloadKey]);

  useEffect(() => {
    if (user?.role !== 'admin') return;
    let active = true;
    fetch('/api/products')
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok || !Array.isArray(data.products)) throw new Error('Catalog chưa sẵn sàng.');
        if (active) {
          setCatalogProducts(data.products);
          setCatalogLoadError(false);
        }
      })
      .catch(() => { if (active) setCatalogLoadError(true); });
    return () => { active = false; };
  }, [user?.role]);

  // Derived filterings
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const matchQuery = u.name.toLowerCase().includes(query.toLowerCase()) || u.email.toLowerCase().includes(query.toLowerCase());
      const matchRole = userRoleFilter === 'all' || u.role === userRoleFilter;
      return matchQuery && matchRole;
    });
  }, [users, query, userRoleFilter]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => p.title.toLowerCase().includes(query.toLowerCase()) || p.category.toLowerCase().includes(query.toLowerCase()));
  }, [products, query]);

  if (user?.role !== 'admin') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#08080A] p-6 text-white">
        <div className="max-w-md rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
          <h1 className="text-2xl font-bold text-rose-400">Không có quyền truy cập</h1>
          <p className="mt-3 text-sm text-[#8E8E93]">
            Trang này chỉ dành riêng cho tài khoản Quản trị viên (Admin). Bạn không có quyền xem hoặc thao tác tại đây.
          </p>
          <Link
            href="/login/admin"
            className="mt-6 inline-block rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Đăng nhập tài khoản Quản trị
          </Link>
          <Link
            href="/login"
            className="mt-3 block text-sm text-[#B0B0B8] underline underline-offset-4 hover:text-white"
          >
            Đăng nhập bằng tài khoản người dùng
          </Link>
        </div>
      </main>
    );
  }

  // --- ACTIONS ---

  async function handleLockUser() {
    if (!lockModalUser) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: lockModalUser.id,
          action: 'lock',
          reason: lockReasonInput.trim() || 'Vi phạm chính sách nền tảng DesignVault',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Lỗi khi khóa tài khoản');
      setUsers((prev) => prev.map((u) => (u.id === lockModalUser.id ? data.user : u)));
      setMessage({ text: `Đã khóa tài khoản ${lockModalUser.email}`, type: 'success' });
      setLockModalUser(null);
      setLockReasonInput('');
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'Lỗi khi khóa tài khoản', type: 'error' });
    }
  }

  async function handleUnlockUser(userId: string) {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action: 'unlock' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Lỗi khi mở khóa tài khoản');
      setUsers((prev) => prev.map((u) => (u.id === userId ? data.user : u)));
      setMessage({ text: 'Đã mở khóa tài khoản thành công', type: 'success' });
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'Lỗi khi mở khóa', type: 'error' });
    }
  }

  async function handleChangeUserRole(userId: string, newRole: User['role']) {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Lỗi khi cập nhật vai trò');
      setUsers((prev) => prev.map((u) => (u.id === userId ? data.user : u)));
      setMessage({ text: `Đã cập nhật vai trò thành ${newRole}`, type: 'success' });
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'Lỗi khi cập nhật vai trò', type: 'error' });
    }
  }

  async function handleReviewSellerApp(appId: string, status: 'approved' | 'rejected', reason?: string) {
    try {
      const res = await fetch('/api/admin/seller-applications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: appId, status, rejectionReason: reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Lỗi khi duyệt đơn Seller');
      setSellerApps((prev) => prev.map((a) => (a.id === appId ? data.application : a)));
      if (status === 'approved') {
        const app = sellerApps.find((a) => a.id === appId);
        if (app) {
          setUsers((prev) => prev.map((u) => (u.id === app.userId ? { ...u, role: 'seller' } : u)));
        }
      }
      setMessage({ text: `Đã ${status === 'approved' ? 'duyệt' : 'từ chối'} đơn đăng ký Seller.`, type: 'success' });
      setRejectModalItem(null);
      setRejectReasonInput('');
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'Lỗi khi duyệt đơn', type: 'error' });
    }
  }

  async function handleModerateProduct(productId: string, status: 'published' | 'rejected', reason?: string) {
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: productId, action: 'moderate', status, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Lỗi khi kiểm duyệt sản phẩm');
      setProducts((prev) => prev.map((p) => (p.id === productId ? data.product : p)));
      setMessage({ text: `Sản phẩm đã được chuyển sang trạng thái: ${status}`, type: 'success' });
      setRejectModalItem(null);
      setRejectReasonInput('');
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'Lỗi khi kiểm duyệt', type: 'error' });
    }
  }

  async function handleResolveReport(reportId: string, status: 'resolved' | 'dismissed') {
    try {
      const res = await fetch('/api/admin/reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: reportId, status, resolutionNote: `Đã xử lý bởi admin ${user?.email}` }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Lỗi khi cập nhật báo cáo');
      setReports((prev) => prev.map((r) => (r.id === reportId ? data.report : r)));
      setMessage({ text: `Đã cập nhật trạng thái báo cáo vi phạm`, type: 'success' });
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'Lỗi khi xử lý báo cáo', type: 'error' });
    }
  }

  async function handleAddCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCategoryName.trim(),
          description: newCategoryDesc.trim(),
          color: newCategoryColor,
          isActive: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Lỗi khi tạo danh mục');
      setCategories((prev) => [...prev, data.category]);
      setNewCategoryName('');
      setNewCategoryDesc('');
      setMessage({ text: 'Đã thêm danh mục mới thành công', type: 'success' });
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'Lỗi tạo danh mục', type: 'error' });
    }
  }

  const nav: [Tab, string, string][] = [
    ['overview', 'Tổng quan', 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z'],
    ['users', 'Quản lý Người dùng', 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z'],
    ['seller_applications', 'Duyệt Seller', 'M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z'],
    ['moderation', 'Kiểm duyệt Tài nguyên', 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4'],
    ['reports', 'Báo cáo Vi phạm', 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'],
    ['categories', 'Danh mục', 'M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z'],
    ['membership', 'Gói VIP & Quota', 'M13 10V3L4 14h7v7l9-11h-7z'],
    ['transactions', 'Giao dịch', 'M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z'],
    ['analytics', 'Phân tích Doanh thu', 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z'],
  ];

  const adminName = user?.name?.trim() || user?.email?.split('@')[0] || 'Quản trị viên';
  const adminInitials = adminName.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('vi')).join('') || 'DV';

  return (
    <main className={styles.page}>
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />

      <div className={styles.container}>
        <p className={styles.breadcrumb}><span>DESIGNVAULT</span><span aria-hidden="true">/</span><span>CONTROL ROOM</span></p>
        <header className={styles.hero}>
          <div className={styles.heroIdentity}>
            <div className={styles.avatar} aria-hidden="true">{adminInitials}</div>
            <div className={styles.heroCopy}>
              <p className={styles.eyebrow}>DESIGNVAULT · CONTROL ROOM</p>
              <h1>Điều hành nền tảng</h1>
              <p>Xin chào, <strong>{adminName}</strong><span className={styles.email}> · {user?.email}</span></p>
            </div>
          </div>
          <aside className={styles.heroMeta}>
            <span className={styles.roleBadge}><span aria-hidden="true" className={styles.statusDot} />QUẢN TRỊ VIÊN</span>
            {!adminDataSource && <span className={styles.metaLabel}>Đang tải dữ liệu…</span>}
            <Link href="/" className={styles.homeLink}>Về trang chủ <span aria-hidden="true">↗</span></Link>
          </aside>
        </header>

        {adminDataSource === 'json-store' && (
          <div role="alert" className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
            Trang quản trị đang dùng JSON cục bộ trong worktree này. Dữ liệu và thao tác chưa được lưu vào Supabase; hãy kiểm tra `.env.local` của đúng worktree rồi khởi động lại ứng dụng.
          </div>
        )}

        {/* Global Notifications */}
        {message && (
          <div
            className={`mt-6 flex items-center justify-between rounded-xl border p-4 text-sm ${
              message.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            <span>{message.text}</span>
            <button
              onClick={() => setMessage(null)}
              className="text-xs uppercase hover:underline"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <nav aria-label="Khu vực quản trị" className={styles.nav}>
          <div className={styles.tabs}>
          {nav.map(([id, label, iconPath]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => {
                setTab(id);
                setQuery('');
              }}
              className={`${styles.tab} ${tab === id ? styles.tabActive : ''}`}
            >
              <svg aria-hidden="true" className={styles.tabIcon} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={iconPath} />
              </svg>
              <span>{label}</span>
            </button>
          ))}
          </div>
        </nav>

        {loading ? (
          <div className="mt-16 text-center text-sm text-[#8E8E93]">Đang tải dữ liệu quản trị...</div>
        ) : adminDataError ? (
          <div className="mt-8 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6">
            <p role="alert" className="text-sm text-rose-300">Không thể xác nhận dữ liệu quản trị từ API: {adminDataError}</p>
            <button
              type="button"
              onClick={() => { setAdminDataError(''); setLoading(true); setAdminDataReloadKey((value) => value + 1); }}
              className="mt-4 rounded-lg border border-rose-400/40 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/10"
            >
              Tải lại dữ liệu
            </button>
          </div>
        ) : (
          <div className={styles.content}>
            {/* 1. OVERVIEW */}
            {tab === 'overview' && (
              <div className="space-y-8">
                <div className={styles.metricGrid} aria-label="Tóm tắt nền tảng">
                  {[
                    ['Tổng người dùng', users.length, 'Người dùng đã đăng ký'],
                    ['Tài nguyên số', catalogProducts === null ? '—' : catalogProducts.length, catalogLoadError ? 'Catalog hiện chưa tải được' : 'Tổng tài nguyên trong Catalog'],
                    ['Đơn hàng hoàn tất', paidOrders.length, 'Giao dịch đã thanh toán'],
                    [
                      'Tổng doanh thu',
                      `${paidOrders.reduce((sum, item) => sum + item.totalVnd, 0).toLocaleString('vi-VN')}₫`,
                      'Doanh thu thuần marketplace',
                    ],
                  ].map(([label, value, desc]) => (
                    <div key={String(label)} className={styles.metric}>
                      <p className={styles.metricLabel}>{label}</p>
                      <p className={styles.metricValue}>{typeof value === 'number' ? value.toLocaleString('vi-VN') : value}</p>
                      <p className={styles.metricDetail}>{desc}</p>
                    </div>
                  ))}
                </div>

                {/* Sub Overview Grid */}
                <div className={styles.overviewGrid}>
                  <section className={styles.overviewPanel}>
                    <div className={styles.panelHeading}><p className={styles.panelEyebrow}>HÀNG ĐỢI</p><h2>Yêu cầu cần xử lý</h2></div>
                    <div className={styles.actionList}>
                      <div className={styles.actionRow}>
                        <div>
                          <p className={styles.actionTitle}>Đơn xin làm Seller đang chờ</p>
                          <p className={styles.actionDetail}>{sellerApps.filter((a) => a.status === 'pending').length} đơn cần xem xét</p>
                        </div>
                        <button
                          onClick={() => setTab('seller_applications')}
                          className={styles.actionLink}
                        >
                          Xem xét
                        </button>
                      </div>
                      <div className={styles.actionRow}>
                        <div>
                          <p className={styles.actionTitle}>Báo cáo vi phạm chưa giải quyết</p>
                          <p className={styles.actionDetail}>{reports.filter((r) => r.status === 'pending').length} báo cáo mới</p>
                        </div>
                        <button
                          onClick={() => setTab('reports')}
                          className={styles.actionLink}
                        >
                          Xử lý
                        </button>
                      </div>
                    </div>
                  </section>

                  <section className={styles.overviewPanel}>
                    <div className={styles.panelHeading}><p className={styles.panelEyebrow}>CATALOG</p><h2>Nhóm tài nguyên</h2></div>
                    <div className={styles.categoryList}>
                      {(['Icon', 'Font & Typography', 'Stock Photos & Backgrounds', 'Mockups'] as const).map((cat) => {
                        const count = catalogProducts?.filter((p) => p.category === cat).length;
                        return (
                          <div key={cat} className={styles.categoryRow}>
                            <p>{cat}</p>
                            <strong>{count === undefined ? '—' : count.toLocaleString('vi-VN')}</strong>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              </div>
            )}

            {/* 2. USER MANAGEMENT */}
            {tab === 'users' && (
              <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232328] pb-6">
                  <div>
                    <h2 className="text-xl font-semibold">Quản lý Tài khoản & Phân quyền</h2>
                    <p className="text-xs text-[#8E8E93]">Tìm kiếm, khóa/mở khóa tài khoản có lý do và thay đổi vai trò người dùng.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      aria-label="Tìm người dùng"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Tìm theo tên hoặc email..."
                      className="field min-w-[240px] text-xs"
                    />
                    <select
                      value={userRoleFilter}
                      onChange={(e) => setUserRoleFilter(e.target.value)}
                      className="field text-xs"
                    >
                      <option value="all">Tất cả vai trò</option>
                      <option value="member">Member</option>
                      <option value="seller">Seller</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>

                <div className="mt-6 overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="border-b border-[#232328] text-xs uppercase text-[#8E8E93]">
                      <tr>
                        <th className="pb-3">Tài khoản</th>
                        <th className="pb-3">Vai trò</th>
                        <th className="pb-3">Trạng thái</th>
                        <th className="pb-3">Lượt tải / Quota</th>
                        <th className="pb-3 text-right">Hành động</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#232328]">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-[#18181D]/40">
                          <td className="py-4">
                            <p className="font-medium text-white">{u.name}</p>
                            <p className="text-xs text-[#8E8E93]">{u.email}</p>
                          </td>
                          <td className="py-4">
                            <select
                              value={u.role}
                              onChange={(e) => void handleChangeUserRole(u.id, e.target.value as User['role'])}
                              className="rounded-lg border border-[#393940] bg-[#18181D] px-2.5 py-1 text-xs text-white"
                            >
                              <option value="member">Member</option>
                              <option value="seller">Seller</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="py-4">
                            {u.isLocked ? (
                              <div>
                                <span className="inline-flex rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
                                  Đã khóa
                                </span>
                                {u.lockReason && (
                                  <p className="mt-1 text-[11px] text-[#8E8E93]" title={u.lockReason}>
                                    Lý do: {u.lockReason.slice(0, 30)}...
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                                Hoạt động
                              </span>
                            )}
                          </td>
                          <td className="py-4 text-xs text-[#8E8E93]">
                            {u.downloadsUsed} / {u.downloadQuota} lượt
                          </td>
                          <td className="py-4 text-right">
                            {u.isLocked ? (
                              <button
                                onClick={() => void handleUnlockUser(u.id)}
                                className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                              >
                                Mở khóa
                              </button>
                            ) : (
                              <button
                                onClick={() => setLockModalUser(u)}
                                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                              >
                                Khóa tài khoản
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!filteredUsers.length && (
                    <p className="py-8 text-center text-sm text-[#8E8E93]">Không tìm thấy người dùng phù hợp.</p>
                  )}
                </div>
              </div>
            )}

            {/* 3. SELLER APPLICATIONS */}
            {tab === 'seller_applications' && (
              <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
                <h2 className="text-xl font-semibold">Duyệt Đơn Đăng Ký Seller (Nhà Sáng Tạo)</h2>
                <p className="mt-1 text-xs text-[#8E8E93]">
                  Xem xét hồ sơ chuyên môn và duyệt quyền đăng tải tài nguyên cho cộng tác viên.
                </p>

                <div className="mt-6 space-y-4">
                  {sellerApps.map((app) => (
                    <div
                      key={app.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#232328] bg-[#18181D] p-5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <p className="font-semibold text-white">{app.userName}</p>
                          <span className="text-xs text-[#8E8E93]">({app.userEmail})</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              app.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : app.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400'
                                : 'bg-amber-400/20 text-amber-300'
                            }`}
                          >
                            {app.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#A5B4FC]">
                          Chuyên môn: <strong>{app.specialty}</strong>
                        </p>
                        {app.portfolioUrl && (
                          <p className="text-xs text-[#8E8E93]">
                            Portfolio: <a href={app.portfolioUrl} target="_blank" rel="noreferrer" className="text-indigo-400 underline">{app.portfolioUrl}</a>
                          </p>
                        )}
                        {app.bio && <p className="text-xs text-[#8E8E93]">Giới thiệu: {app.bio}</p>}
                        {app.fullName ? <div className="mt-3 rounded-xl border border-white/10 bg-black/10 p-4 text-xs leading-6">
                          <p className="font-semibold text-white">Thông tin xét duyệt</p>
                          <p>Họ tên: {app.fullName}</p>
                          <p>CCCD: {revealedSellerId === app.id ? app.nationalId : `•••• •••• ${app.nationalId?.slice(-4) ?? ''}`}</p>
                          <p>Ngân hàng: {app.bankName}</p>
                          <p>Số tài khoản: {revealedSellerId === app.id ? app.bankAccountNumber : `•••• ${app.bankAccountNumber?.slice(-4) ?? ''}`}</p>
                          <p>Chủ tài khoản: {app.bankAccountHolder}</p>
                          <p className="text-[#8E8E93]">Đồng ý điều khoản: {app.termsAcceptedAt ? new Date(app.termsAcceptedAt).toLocaleString('vi-VN') : 'Chưa ghi nhận'}</p>
                          <button type="button" onClick={() => setRevealedSellerId(revealedSellerId === app.id ? null : app.id)} className="mt-2 min-h-9 text-[#A5B4FC] underline underline-offset-4">{revealedSellerId === app.id ? 'Ẩn thông tin' : 'Xem số đầy đủ'}</button>
                        </div> : <p className="mt-3 text-xs text-amber-300">Hồ sơ cũ chưa có thông tin định danh và nhận tiền. Cần yêu cầu người bán cập nhật trước khi duyệt.</p>}
                        {app.rejectionReason && (
                          <p className="text-xs text-rose-300">Lý do từ chối: {app.rejectionReason}</p>
                        )}
                      </div>

                      {app.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => void handleReviewSellerApp(app.id, 'approved')}
                            disabled={!app.termsAcceptedAt}
                            className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Duyệt trở thành Seller
                          </button>
                          <button
                            onClick={() =>
                              setRejectModalItem({
                                type: 'seller',
                                id: app.id,
                                title: `Đơn của ${app.userName}`,
                              })
                            }
                            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                          >
                            Từ chối
                          </button>
                        </div>
                      )}
                    </div>
                  ))}

                  {!sellerApps.length && (
                    <p className="py-8 text-center text-sm text-[#8E8E93]">Chưa có đơn đăng ký Seller nào.</p>
                  )}
                </div>
              </div>
            )}

            {/* 4. MODERATION */}
            {tab === 'moderation' && (
              <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#232328] pb-6">
                  <div>
                    <h2 className="text-xl font-semibold">Kiểm duyệt Tài nguyên & Sản phẩm</h2>
                    <p className="text-xs text-[#8E8E93]">
                      Phê duyệt hoặc từ chối các ấn phẩm thiết kế từ seller trước khi xuất bản rộng rãi.
                    </p>
                  </div>
                  <input
                    aria-label="Tìm sản phẩm kiểm duyệt"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm tài nguyên..."
                    className="field min-w-[240px] text-xs"
                  />
                </div>

                <div className="mt-6 space-y-4">
                  {filteredProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#232328] bg-[#18181D] p-5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-white">{p.title}</p>
                          <span className="rounded bg-[#232328] px-2 py-0.5 text-[10px] text-[#A5B4FC]">
                            {p.category}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              p.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400'
                                : p.status === 'pending'
                                ? 'bg-amber-400/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-400'
                            }`}
                          >
                            {p.status ?? 'published'}
                          </span>
                        </div>
                        <p className="text-xs text-[#8E8E93]">
                          Tác giả: <strong>{p.creator.name}</strong> · Giá: {p.isFree ? 'Miễn phí' : p.price.vnd}
                        </p>
                        {p.rejectionReason && (
                          <p className="text-xs text-rose-300">Lý do từ chối: {p.rejectionReason}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {p.status === 'rejected' || p.status === 'pending' ? (
                          <button
                            onClick={() => void handleModerateProduct(p.id, 'published')}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                          >
                            Duyệt xuất bản
                          </button>
                        ) : null}
                        {p.status !== 'rejected' && (
                          <button
                            onClick={() =>
                              setRejectModalItem({
                                type: 'product',
                                id: p.id,
                                title: p.title,
                              })
                            }
                            className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                          >
                            Gỡ / Từ chối
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. REPORTS */}
            {tab === 'reports' && (
              <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
                <h2 className="text-xl font-semibold">Báo cáo Vi phạm Nền tảng</h2>
                <p className="mt-1 text-xs text-[#8E8E93]">
                  Xử lý khiếu nại bản quyền, nội dung xúc phạm hoặc hành vi gian lận.
                </p>

                <div className="mt-6 space-y-4">
                  {reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#232328] bg-[#18181D] p-5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                            {rep.targetType}
                          </span>
                          <p className="font-semibold text-white">Mục tiêu: {rep.targetTitle || rep.targetId}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] uppercase ${
                              rep.status === 'resolved'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : rep.status === 'dismissed'
                                ? 'bg-gray-500/20 text-gray-400'
                                : 'bg-amber-400/20 text-amber-300'
                            }`}
                          >
                            {rep.status}
                          </span>
                        </div>
                        <p className="text-xs text-white">Lý do: {rep.reason}</p>
                        {rep.details && <p className="text-xs text-[#8E8E93]">Chi tiết: {rep.details}</p>}
                        <p className="text-[11px] text-[#8E8E93]">Người báo cáo: {rep.reporterEmail}</p>
                      </div>

                      {rep.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => void handleResolveReport(rep.id, 'resolved')}
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                          >
                            Giải quyết
                          </button>
                          <button
                            onClick={() => void handleResolveReport(rep.id, 'dismissed')}
                            className="rounded-lg border border-[#393940] px-3 py-1.5 text-xs font-semibold text-[#8E8E93] hover:text-white"
                          >
                            Bỏ qua
                          </button>
                        </div>
                      )}
                    </div>
                  ))}

                  {!reports.length && (
                    <p className="py-8 text-center text-sm text-[#8E8E93]">Chưa có báo cáo vi phạm nào.</p>
                  )}
                </div>
              </div>
            )}

            {/* 6. CATEGORIES */}
            {tab === 'categories' && (
              <div className="space-y-8">
                <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
                  <h2 className="text-xl font-semibold">Thêm Danh Mục Mới</h2>
                  <form onSubmit={handleAddCategory} className="mt-4 grid gap-4 sm:grid-cols-3">
                    <input
                      required
                      placeholder="Tên danh mục..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      className="field text-xs"
                    />
                    <input
                      placeholder="Mô tả danh mục..."
                      value={newCategoryDesc}
                      onChange={(e) => setNewCategoryDesc(e.target.value)}
                      className="field text-xs"
                    />
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={newCategoryColor}
                        onChange={(e) => setNewCategoryColor(e.target.value)}
                        className="h-10 w-12 cursor-pointer rounded border border-[#232328] bg-transparent"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                      >
                        Thêm danh mục
                      </button>
                    </div>
                  </form>
                </div>

                <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
                  <h2 className="text-xl font-semibold">Danh Sách Danh Mục Hiện Tại</h2>
                  <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((c) => (
                      <div key={c.id} className="rounded-xl border border-[#232328] bg-[#18181D] p-5">
                        <div className="flex items-center justify-between">
                          <span
                            className="inline-block h-3 w-3 rounded-full"
                            style={{ backgroundColor: c.color || '#6366F1' }}
                          ></span>
                          <span className="text-[10px] uppercase text-[#8E8E93]">{c.slug}</span>
                        </div>
                        <p className="mt-3 font-semibold text-white">{c.name}</p>
                        <p className="mt-1 text-xs text-[#8E8E93]">{c.description || 'Không có mô tả'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 7. MEMBERSHIP PLANS */}
            {tab === 'membership' && (
              <section className={styles.membershipPanel}>
                <header className={styles.membershipHeader}>
                  <div>
                    <p className={styles.membershipEyebrow}>MEMBERSHIP</p>
                    <h2 className={styles.membershipTitle}>Gói thành viên</h2>
                    <p className={styles.membershipSubtitle}>Giá và hạn mức tải theo cấu hình hiện tại.</p>
                  </div>
                  <span className={styles.membershipBadge}>Danh sách gói</span>
                </header>

                {plans.length ? (
                  <div className={styles.planGrid}>
                    {plans.map((p) => (
                      <article key={p.id} className={`${styles.planCard} ${p.priceVnd === 0 ? styles.planFree : styles.planPaid}`}>
                        <div className={styles.planTop}>
                          <span className={styles.planMark} aria-hidden="true">{p.name.slice(0, 1).toUpperCase()}</span>
                          <span className={styles.planLimit}>{p.downloadLimit.toLocaleString('vi-VN')} lượt / tháng</span>
                        </div>
                        <h3 className={styles.planName}>{p.name}</h3>
                        <p className={styles.planPrice}>{p.priceVnd === 0 ? 'Miễn phí' : `${p.priceVnd.toLocaleString('vi-VN')}₫`}</p>
                        <p className={styles.planDescription}>{p.description || 'Chưa có mô tả cho gói này.'}</p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className={styles.planEmpty}>Chưa có gói thành viên nào được cấu hình.</p>
                )}
              </section>
            )}

            {/* 8. TRANSACTIONS */}
            {tab === 'transactions' && (
              <div className="overflow-x-auto rounded-2xl border border-[#232328] bg-[#121215] p-6">
                <h2 className="text-xl font-semibold">Nhật ký Giao dịch Toàn sàn</h2>
                <table className="mt-5 w-full min-w-[700px] text-left text-sm">
                  <thead className="border-b border-[#232328] text-xs uppercase text-[#8E8E93]">
                    <tr>
                      <th className="pb-3">Mã đơn</th>
                      <th className="pb-3">Người mua</th>
                      <th className="pb-3">Payment / mã giao dịch</th>
                      <th className="pb-3">Trạng thái</th>
                      <th className="pb-3">Ngày tạo</th>
                      <th className="pb-3 text-right">Tổng tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232328]">
                    {orders.map((o) => (
                      <tr key={o.id} className="hover:bg-[#18181D]/40">
                        <td className="py-4 font-mono text-xs">{o.id}</td>
                        <td className="py-4">
                          <p className="font-medium text-white">{o.userName}</p>
                          <p className="text-xs text-[#8E8E93]">{o.userEmail}</p>
                        </td>
                        <td className="py-4 text-xs text-[#A5B4FC]">
                          <p className="uppercase">{o.payments?.[0]?.provider ?? o.paymentMethod}</p>
                          <p className="mt-1 text-[#8E8E93]">{o.payments?.[0]?.status ?? 'Chưa có payment record'}</p>
                        </td>
                        <td className="py-4">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${o.paymentStatus==='paid'||(!o.paymentStatus&&o.status==='completed')?'bg-emerald-500/20 text-emerald-400':o.status==='pending'?'bg-amber-400/20 text-amber-300':'bg-gray-500/20 text-gray-300'}`}>
                            {o.paymentStatus==='paid'||(!o.paymentStatus&&o.status==='completed')?'Đã thanh toán':o.status==='pending'?'Chờ thanh toán':o.status==='cancelled'?'Đã hủy':'Thất bại'}
                          </span>
                        </td>
                        <td className="py-4 text-xs text-[#8E8E93]">
                          {new Date(o.createdAt).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="py-4 text-right font-bold text-white">
                          {o.totalVnd.toLocaleString('vi-VN')}₫
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!orders.length && <p className="py-8 text-center text-[#8E8E93]">Chưa có giao dịch.</p>}
              </div>
            )}

            {/* 9. ANALYTICS */}
            {tab === 'analytics' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
                  <h2 className="text-xl font-semibold">Báo Cáo Phân Tích & Hiệu Suất Nền Tảng</h2>
                  <div className="mt-6 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-[#232328] bg-[#18181D] p-5">
                      <p className="text-xs text-[#8E8E93]">Giá trị đơn hàng trung bình (AOV)</p>
                      <p className="mt-2 text-2xl font-bold text-white">
                        {paidOrders.length
                          ? `${Math.round(
                              paidOrders.reduce((sum, o) => sum + o.totalVnd, 0) / paidOrders.length
                            ).toLocaleString('vi-VN')}₫`
                          : '0₫'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#232328] bg-[#18181D] p-5">
                      <p className="text-xs text-[#8E8E93]">Tỷ lệ Seller / Tổng thành viên</p>
                      <p className="mt-2 text-2xl font-bold text-emerald-400">
                        {users.length
                          ? `${Math.round(
                              (users.filter((u) => u.role === 'seller').length / users.length) * 100
                            )}%`
                          : '0%'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#232328] bg-[#18181D] p-5">
                      <p className="text-xs text-[#8E8E93]">Tài nguyên miễn phí (Free Tier)</p>
                      <p className="mt-2 text-2xl font-bold text-indigo-400">
                        {products.filter((p) => p.isFree).length} / {products.length}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL: KHÓA TÀI KHOẢN KÈM LÝ DO */}
      {lockModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#121215] p-6 text-white shadow-2xl">
            <h3 className="text-lg font-bold text-rose-400">Xác nhận khóa tài khoản</h3>
            <p className="mt-2 text-xs text-[#8E8E93]">
              Bạn đang khóa tài khoản <strong>{lockModalUser.email}</strong>. Người dùng sẽ bị chấm dứt phiên đăng nhập và không thể đăng nhập lại cho đến khi được mở khóa.
            </p>

            <div className="mt-4">
              <label htmlFor="lock-reason" className="block text-xs font-medium text-white">
                Lý do khóa tài khoản <span className="text-rose-400">*</span>
              </label>
              <textarea
                id="lock-reason"
                rows={3}
                required
                value={lockReasonInput}
                onChange={(e) => setLockReasonInput(e.target.value)}
                placeholder="Ví dụ: Gian lận thanh toán, sao chép tài nguyên trái phép..."
                className="field mt-1.5 w-full text-xs"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setLockModalUser(null);
                  setLockReasonInput('');
                }}
                className="rounded-xl border border-[#393940] px-4 py-2 text-xs font-semibold text-[#8E8E93] hover:text-white"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => void handleLockUser()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Xác nhận khóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: TỪ CHỐI / GỠ (SẢN PHẨM HOẶC ĐƠN SELLER) */}
      {rejectModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#121215] p-6 text-white shadow-2xl">
            <h3 className="text-lg font-bold text-rose-400">Từ chối / Gỡ: {rejectModalItem.title}</h3>
            <p className="mt-2 text-xs text-[#8E8E93]">
              Vui lòng nêu rõ lý do để thông báo đến người dùng hoặc tác giả.
            </p>

            <div className="mt-4">
              <label htmlFor="reject-reason" className="block text-xs font-medium text-white">
                Lý do từ chối
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                value={rejectReasonInput}
                onChange={(e) => setRejectReasonInput(e.target.value)}
                placeholder="Ví dụ: Chất lượng thiết kế chưa đạt yêu cầu, thiếu file mẫu..."
                className="field mt-1.5 w-full text-xs"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setRejectModalItem(null);
                  setRejectReasonInput('');
                }}
                className="rounded-xl border border-[#393940] px-4 py-2 text-xs font-semibold text-[#8E8E93] hover:text-white"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => {
                  if (rejectModalItem.type === 'seller') {
                    void handleReviewSellerApp(rejectModalItem.id, 'rejected', rejectReasonInput);
                  } else {
                    void handleModerateProduct(rejectModalItem.id, 'rejected', rejectReasonInput);
                  }
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Xác nhận từ chối
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
