'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import type { Product } from '@/types';
import { UI_STRINGS } from '@/constants/ui-strings';

export default function SellerProductPage() { return <RequireAuth><SellerProductForm /></RequireAuth>; }
function SellerProductForm() {
  const { id } = useParams<{ id: string }>(); const router = useRouter();
  const [product, setProduct] = useState<Product>(); const [title, setTitle] = useState(''); const [description, setDescription] = useState(''); const [message, setMessage] = useState('');
  useEffect(() => { fetch(`/api/products/${id}`).then((r) => r.ok ? r.json() : Promise.reject()).then((data) => { setProduct(data.product); setTitle(data.product.title); setDescription(data.product.description); }).catch(() => setMessage('Không tìm thấy sản phẩm.')); }, [id]);
  async function save() { const response = await fetch(`/api/seller/products/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, description }) }); setMessage(response.ok ? 'Đã lưu thay đổi.' : 'Bạn không có quyền sửa sản phẩm này.'); }
  async function remove() { const response = await fetch(`/api/seller/products/${id}`, { method: 'DELETE' }); if (response.ok) router.push('/seller'); else setMessage('Không thể xóa sản phẩm.'); }
  return <main className="min-h-screen bg-[#08080A] text-white"><Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} /><section className="mx-auto max-w-2xl px-6 pb-24 pt-36"><p className="text-xs uppercase tracking-widest text-[#06B6D4]">SELLER STUDIO</p><h1 className="mt-3 font-serif text-5xl font-bold">Chỉnh sửa sản phẩm</h1>{!product && !message ? <p className="mt-8 text-[#8E8E93]">Đang tải...</p> : <div className="mt-8 rounded-2xl border border-[#232328] bg-[#121215] p-6"><label className="block text-sm">Tên sản phẩm<input value={title} onChange={(e) => setTitle(e.target.value)} className="field mt-2" /></label><label className="mt-5 block text-sm">Mô tả<textarea value={description} onChange={(e) => setDescription(e.target.value)} className="field mt-2 min-h-32" /></label>{message && <p className="mt-4 text-sm text-[#A5B4FC]">{message}</p>}<div className="mt-6 flex gap-3"><button onClick={save} className="primary">Lưu</button><button onClick={remove} className="rounded-full border border-rose-400/40 px-5 py-3 text-sm text-rose-300">Xóa</button></div>  <p className="mt-6 text-xs text-amber-300">DEVELOPMENT STORAGE ONLY · {UI_STRINGS.payoutNotImplemented}</p></div>}</section></main>;
}
