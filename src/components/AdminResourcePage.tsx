'use client';

import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import Header from './Header';
import RequireAuth from './RequireAuth';
import { useAuth } from '@/context/AuthContext';

type Resource = Record<string, unknown>;
const config = {
  products: { title: 'Sản phẩm', endpoint: '/api/admin/products', key: 'products' },
  categories: { title: 'Danh mục', endpoint: '/api/admin/categories', key: 'categories' },
  orders: { title: 'Đơn hàng', endpoint: '/api/admin/orders', key: 'orders' },
  users: { title: 'Người dùng', endpoint: '/api/admin/users', key: 'users' },
  reviews: { title: 'Đánh giá', endpoint: '/api/admin/reviews', key: 'reviews' },
  coupons: { title: 'Mã giảm giá', endpoint: '/api/admin/coupons', key: 'coupons' },
  membership: { title: 'Gói thành viên', endpoint: '/api/admin/membership', key: 'plans' },
  articles: { title: 'Bài viết', endpoint: '/api/articles', key: 'articles' },
} as const;

function text(value: unknown, fallback = ''): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : fallback;
}

function valueOf(item: Resource, ...keys: string[]): unknown {
  for (const key of keys) if (item[key] !== undefined) return item[key];
  return undefined;
}

export default function AdminResourcePage({ resource }: { resource: keyof typeof config }) {
  return <RequireAuth><AdminResourceContent resource={resource} /></RequireAuth>;
}

function AdminResourceContent({ resource }: { resource: keyof typeof config }) {
  const { user } = useAuth();
  const current = config[resource];
  const [items, setItems] = useState<Resource[]>([]);
  const [dataSource, setDataSource] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(Boolean(current.endpoint));
  const [busyId, setBusyId] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [articleWritesAvailable, setArticleWritesAvailable] = useState(false);
  const [article, setArticle] = useState({ title: '', category: 'Editorial', image: '', excerpt: '', content: '' });
  const [coupon, setCoupon] = useState({ code: '', type: 'percent', value: '', description: '' });

  useEffect(() => {
    if (user?.role !== 'admin' || !current.endpoint) return;
    let active = true;
    fetch(current.endpoint)
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? 'Không thể tải dữ liệu quản trị.');
        if (!active) return;
        setItems(Array.isArray(data[current.key]) ? data[current.key] : []);
        setDataSource(typeof data.source === 'string' ? data.source : '');
        if (resource === 'articles') setArticleWritesAvailable(data.source === 'supabase');
      })
      .catch((error: unknown) => {
        if (active) setMessage(error instanceof Error ? error.message : 'Không thể tải dữ liệu quản trị.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [current.endpoint, current.key, reloadKey, resource, user?.role]);

  async function send(endpoint: string, method: string, body?: unknown) {
    const response = await fetch(endpoint, {
      method,
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'Không thể lưu thay đổi.');
    return data as { article?: Resource; coupon?: Resource; product?: Resource };
  }

  async function moderate(id: string, status: string) {
    setBusyId(id); setMessage('');
    try {
      const endpoint = resource === 'reviews' ? '/api/admin/reviews' : '/api/admin/products';
      const body = resource === 'reviews' ? { id, status } : { id, action: 'moderate', status };
      await send(endpoint, 'PATCH', body);
      setItems((currentItems) => currentItems.map((item) => String(item.id) === id ? { ...item, status } : item));
      setMessage(resource === 'reviews' ? 'Đã cập nhật trạng thái đánh giá.' : 'Đã cập nhật trạng thái sản phẩm.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể cập nhật dữ liệu.');
    } finally { setBusyId(''); }
  }

  async function archiveProduct(id: string) {
    setBusyId(id); setMessage('');
    try {
      await send('/api/admin/products', 'DELETE', { id });
      setItems((currentItems) => currentItems.map((item) => String(item.id) === id ? { ...item, status: 'archived' } : item));
      setMessage('Đã lưu trữ sản phẩm.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể lưu trữ sản phẩm.');
    } finally { setBusyId(''); }
  }

  async function toggleCoupon(item: Resource) {
    const id = String(item.id ?? '');
    const active = Boolean(valueOf(item, 'is_active', 'active'));
    setBusyId(id); setMessage('');
    try {
      await send('/api/admin/coupons', 'PATCH', { id, updates: { active: !active } });
      setItems((currentItems) => currentItems.map((entry) => String(entry.id) === id ? { ...entry, ...(entry.is_active !== undefined ? { is_active: !active } : { active: !active }) } : entry));
      setMessage(active ? 'Đã tắt mã giảm giá.' : 'Đã bật mã giảm giá.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể cập nhật mã giảm giá.');
    } finally { setBusyId(''); }
  }

  async function changeArticleStatus(item: Resource) {
    const id = String(item.id ?? '');
    const status = item.status === 'published' ? 'draft' : 'published';
    setBusyId(id); setMessage('');
    try {
      await send('/api/articles', 'PATCH', { id, updates: { status } });
      setItems((currentItems) => currentItems.map((entry) => String(entry.id) === id ? { ...entry, status } : entry));
      setMessage(status === 'published' ? 'Đã xuất bản bài viết.' : 'Đã chuyển bài viết về bản nháp.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể cập nhật bài viết.');
    } finally { setBusyId(''); }
  }

  async function archiveArticle(item: Resource) {
    const id = String(item.id ?? '');
    setBusyId(id); setMessage('');
    try {
      await send('/api/articles', 'DELETE', { id });
      setItems((currentItems) => currentItems.map((entry) => String(entry.id) === id ? { ...entry, status: 'archived' } : entry));
      setMessage('Đã lưu trữ bài viết.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể lưu trữ bài viết.');
    } finally { setBusyId(''); }
  }

  async function createArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('');
    try {
      await send('/api/articles', 'POST', { ...article, status: 'draft' });
      setArticle({ title: '', category: 'Editorial', image: '', excerpt: '', content: '' });
      setMessage('Đã tạo bài viết ở trạng thái bản nháp.'); setReloadKey((value) => value + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể tạo bài viết.');
    }
  }

  async function createCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage('');
    try {
      await send('/api/admin/coupons', 'POST', { ...coupon, value: Number(coupon.value) });
      setCoupon({ code: '', type: 'percent', value: '', description: '' });
      setMessage('Đã tạo mã giảm giá.'); setReloadKey((value) => value + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể tạo mã giảm giá.');
    }
  }

  if (user?.role !== 'admin') return <main className="min-h-screen bg-[#08080A] p-20 text-white"><h1 className="font-serif text-4xl font-bold">Không có quyền truy cập</h1></main>;

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-36">
        <p className="text-xs uppercase tracking-widest text-[#06B6D4]">ADMIN CONTROL</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">{current.title}</h1>
        {dataSource && <p className={`mt-3 text-xs ${dataSource === 'supabase' ? 'text-emerald-300' : 'text-amber-300'}`}>
          Nguồn dữ liệu: {dataSource === 'supabase' ? 'Supabase PostgreSQL' : 'dữ liệu cục bộ / JSON'}
        </p>}
        {dataSource && dataSource !== 'supabase' && <p role="alert" className="mt-2 text-sm text-amber-200">
          Trang này đang đọc dữ liệu dự phòng trong worktree; thao tác ở đây chưa đồng bộ lên Supabase.
        </p>}
        {message && <p role="status" className="mt-5 text-sm text-[#A5B4FC]">{message}</p>}

        {resource === 'articles' && articleWritesAvailable && <form onSubmit={createArticle} className="mt-8 grid gap-4 rounded-2xl border border-[#232328] bg-[#121215] p-6 md:grid-cols-2">
          <h2 className="text-lg font-semibold md:col-span-2">Tạo bài viết bản nháp</h2>
          <label className="text-sm">Tiêu đề<input required maxLength={200} value={article.title} onChange={(e) => setArticle({ ...article, title: e.target.value })} className="field mt-2" /></label>
          <label className="text-sm">Chuyên mục<input value={article.category} onChange={(e) => setArticle({ ...article, category: e.target.value })} className="field mt-2" /></label>
          <label className="text-sm md:col-span-2">Ảnh bìa URL<input type="url" value={article.image} onChange={(e) => setArticle({ ...article, image: e.target.value })} className="field mt-2" /></label>
          <label className="text-sm md:col-span-2">Tóm tắt<textarea required value={article.excerpt} onChange={(e) => setArticle({ ...article, excerpt: e.target.value })} className="field mt-2 min-h-20" /></label>
          <label className="text-sm md:col-span-2">Nội dung<textarea required value={article.content} onChange={(e) => setArticle({ ...article, content: e.target.value })} className="field mt-2 min-h-40" /></label>
          <button className="primary justify-self-start">Tạo bản nháp</button>
        </form>}
        {resource === 'articles' && !articleWritesAvailable && !loading && <p className="mt-6 text-sm text-amber-300">CMS chỉ ghi được khi Supabase được cấu hình và tài khoản quản trị đã đăng nhập.</p>}

        {resource === 'coupons' && <form onSubmit={createCoupon} className="mt-8 grid gap-4 rounded-2xl border border-[#232328] bg-[#121215] p-6 md:grid-cols-2">
          <h2 className="text-lg font-semibold md:col-span-2">Tạo mã giảm giá</h2>
          <label className="text-sm">Mã<input required maxLength={80} value={coupon.code} onChange={(e) => setCoupon({ ...coupon, code: e.target.value.toUpperCase() })} className="field mt-2" /></label>
          <label className="text-sm">Kiểu giảm<select value={coupon.type} onChange={(e) => setCoupon({ ...coupon, type: e.target.value })} className="field mt-2"><option value="percent">Phần trăm</option><option value="fixed">Số tiền VND</option></select></label>
          <label className="text-sm">Giá trị<input required type="number" min="0.01" step={coupon.type === 'percent' ? '0.01' : '1000'} value={coupon.value} onChange={(e) => setCoupon({ ...coupon, value: e.target.value })} className="field mt-2" /></label>
          <label className="text-sm">Mô tả<input value={coupon.description} onChange={(e) => setCoupon({ ...coupon, description: e.target.value })} className="field mt-2" /></label>
          <button className="primary justify-self-start">Tạo mã</button>
        </form>}

        {loading ? <p className="mt-10 text-[#8E8E93]">Đang tải...</p> : !items.length ? <p className="mt-10 rounded-2xl border border-[#232328] p-10 text-[#8E8E93]">Chưa có dữ liệu.</p> : <div className="mt-10 divide-y divide-[#232328] rounded-2xl border border-[#232328] bg-[#121215] px-6">
          {items.map((item, index) => {
            const id = String(item.id ?? index);
            const title = text(valueOf(item, 'title', 'name', 'code'), id);
            const status = text(valueOf(item, 'status', 'role', 'category'), Boolean(valueOf(item, 'is_active', 'active')) ? 'Đang bật' : '');
            const isBusy = busyId === id;
            return <div key={id} className="flex flex-wrap items-center justify-between gap-4 py-5">
              <div><p className="font-medium">{title}</p><p className="text-sm text-[#8E8E93]">{status}</p></div>
              <div className="flex flex-wrap gap-2">
                {resource === 'reviews' && <><button disabled={isBusy} onClick={() => void moderate(id, 'approved')} className="rounded-full border border-emerald-400/40 px-3 py-1 text-xs text-emerald-300 disabled:opacity-50">Duyệt</button><button disabled={isBusy} onClick={() => void moderate(id, 'rejected')} className="rounded-full border border-rose-400/40 px-3 py-1 text-xs text-rose-300 disabled:opacity-50">Từ chối</button></>}
                {resource === 'products' && item.status !== 'archived' && <>{item.status !== 'published' && <><button disabled={isBusy} onClick={() => void moderate(id, 'published')} className="rounded-full border border-emerald-400/40 px-3 py-1 text-xs text-emerald-300 disabled:opacity-50">Xuất bản</button><button disabled={isBusy} onClick={() => void moderate(id, 'rejected')} className="rounded-full border border-rose-400/40 px-3 py-1 text-xs text-rose-300 disabled:opacity-50">Từ chối</button></>}<button disabled={isBusy} onClick={() => void archiveProduct(id)} className="rounded-full border border-[#45454D] px-3 py-1 text-xs text-[#C7C7CC] disabled:opacity-50">Lưu trữ</button></>}
                {resource === 'articles' && articleWritesAvailable && item.status !== 'archived' && <><button disabled={isBusy} onClick={() => void changeArticleStatus(item)} className="rounded-full border border-emerald-400/40 px-3 py-1 text-xs text-emerald-300 disabled:opacity-50">{item.status === 'published' ? 'Chuyển về nháp' : 'Xuất bản'}</button><button disabled={isBusy} onClick={() => void archiveArticle(item)} className="rounded-full border border-[#45454D] px-3 py-1 text-xs text-[#C7C7CC] disabled:opacity-50">Lưu trữ</button></>}
                {resource === 'coupons' && <button disabled={isBusy} onClick={() => void toggleCoupon(item)} className="rounded-full border border-[#06B6D4]/40 px-3 py-1 text-xs text-cyan-300 disabled:opacity-50">{Boolean(valueOf(item, 'is_active', 'active')) ? 'Tắt mã' : 'Bật mã'}</button>}
              </div>
            </div>;
          })}
        </div>}
      </section>
    </main>
  );
}
