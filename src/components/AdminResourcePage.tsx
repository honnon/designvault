'use client';

import { useEffect, useState } from 'react';
import Header from './Header';
import RequireAuth from './RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { UI_STRINGS } from '@/constants/ui-strings';

type Resource = Record<string, unknown>;
const config = {
  products: { title: 'Sản phẩm', endpoint: '/api/admin/products', key: 'products' },
  categories: { title: 'Danh mục', endpoint: '/api/categories', key: 'categories' },
  orders: { title: 'Đơn hàng', endpoint: '/api/admin/orders', key: 'orders' },
  users: { title: 'Người dùng', endpoint: '/api/admin/users', key: 'users' },
  reviews: { title: 'Đánh giá', endpoint: '/api/admin/reviews', key: 'reviews' },
  coupons: { title: 'Coupons', endpoint: '/api/admin/coupons', key: 'coupons' },
  membership: { title: 'Membership Plans', endpoint: '/api/admin/membership', key: 'plans' },
  articles: { title: 'Articles', endpoint: '', key: 'articles' }
} as const;

export default function AdminResourcePage({ resource }: { resource: keyof typeof config }) {
  return <RequireAuth><AdminResourceContent resource={resource} /></RequireAuth>;
}

function AdminResourceContent({ resource }: { resource: keyof typeof config }) {
  const { user } = useAuth();
  const current = config[resource];
  const [items, setItems] = useState<Resource[]>([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(Boolean(current.endpoint));
  useEffect(() => {
    if (user?.role !== 'admin' || !current.endpoint) return;
    fetch(current.endpoint).then((response) => response.ok ? response.json() : Promise.reject()).then((data) => setItems(data[current.key] ?? [])).catch(() => setMessage('Không thể tải dữ liệu quản trị.')).finally(() => setLoading(false));
  }, [current.endpoint, current.key, user?.role]);

  async function moderate(id: string, status: string) {
    const response = await fetch('/api/admin/reviews', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) });
    setMessage(response.ok ? 'Đã cập nhật trạng thái đánh giá.' : 'Không thể cập nhật đánh giá.');
    if (response.ok) setItems((value) => value.map((item) => item.id === id ? { ...item, status } : item));
  }

  if (user?.role !== 'admin') return <main className="min-h-screen bg-[#08080A] p-20 text-white"><h1 className="font-serif text-4xl font-bold">Không có quyền truy cập</h1></main>;
  return <main className="min-h-screen bg-[#08080A] text-white"><Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} /><section className="mx-auto max-w-6xl px-6 pb-24 pt-36"><p className="text-xs uppercase tracking-widest text-[#06B6D4]">ADMIN CONTROL</p><h1 className="mt-3 font-serif text-5xl font-bold">{current.title}</h1><p className="mt-4 text-amber-300">{resource === 'articles' ? `${UI_STRINGS.notImplemented} — API đọc có sẵn, nhưng CMS chưa có lưu trữ bài viết.` : resource === 'products' ? 'Media upload và publish workflow chưa có API đầy đủ.' : ''}</p>{message && <p className="mt-5 text-[#A5B4FC]">{message}</p>}{loading ? <p className="mt-10 text-[#8E8E93]">Đang tải...</p> : !items.length ? <p className="mt-10 rounded-2xl border border-[#232328] p-10 text-[#8E8E93]">Chưa có dữ liệu.</p> : <div className="mt-10 divide-y divide-[#232328] rounded-2xl border border-[#232328] bg-[#121215] px-6">{items.map((item, index) => <div key={String(item.id ?? index)} className="flex flex-wrap items-center justify-between gap-4 py-5"><div><p className="font-medium">{String(item.title ?? item.name ?? item.code ?? item.id ?? 'Item')}</p><p className="text-sm text-[#8E8E93]">{String(item.status ?? item.role ?? item.category ?? '')}</p></div>{resource === 'reviews' && <div className="flex gap-2"><button onClick={() => moderate(String(item.id), 'approved')} className="rounded-full border border-emerald-400/40 px-3 py-1 text-xs text-emerald-300">Duyệt</button><button onClick={() => moderate(String(item.id), 'rejected')} className="rounded-full border border-rose-400/40 px-3 py-1 text-xs text-rose-300">Từ chối</button></div>}</div>)}</div>}</section></main>;
}
