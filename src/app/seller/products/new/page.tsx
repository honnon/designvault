'use client';
import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import RequireSeller from '@/components/RequireSeller';
export default function NewSellerProductPage() { return <RequireSeller><NewProduct /></RequireSeller>; }
function NewProduct() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [priceVnd, setPriceVnd] = useState('');
  const [priceUsd, setPriceUsd] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/seller/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, isFree, priceVnd: Number(priceVnd || 0), priceUsd: Number(priceUsd || 0) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.product?.id !== 'string') {
        setError(typeof data.error === 'string' ? data.error : 'Không thể tạo sản phẩm.');
        return;
      }
      router.push(`/seller/products/${encodeURIComponent(data.product.id)}/edit`);
    } catch {
      setError('Không thể kết nối máy chủ để tạo sản phẩm.');
    } finally {
      setSaving(false);
    }
  }

  return <main className="min-h-screen bg-[#08080A] text-white"><Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} /><section className="mx-auto max-w-2xl px-6 pb-24 pt-36"><h1 className="font-serif text-5xl font-bold">Tạo sản phẩm</h1><p className="mt-3 text-sm text-[#A1A1AA]">Bản nháp sẽ được lưu vào Supabase. Sau khi tạo, bạn có thể tải ảnh preview và tệp sản phẩm lên.</p><form onSubmit={submit} className="mt-8 rounded-2xl border border-[#232328] bg-[#121215] p-6"><label className="block text-sm">Tên sản phẩm<input required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} className="field mt-2" /></label><label className="mt-5 block text-sm">Mô tả<textarea required value={description} onChange={(e) => setDescription(e.target.value)} className="field mt-2 min-h-32" /></label><label className="mt-5 flex items-center gap-3 text-sm"><input type="checkbox" checked={isFree} onChange={(e) => setIsFree(e.target.checked)} /> Sản phẩm miễn phí</label>{!isFree && <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="block text-sm">Giá VND<input type="number" min="0" step="1000" value={priceVnd} onChange={(e) => setPriceVnd(e.target.value)} className="field mt-2" /></label><label className="block text-sm">Giá USD<input type="number" min="0" step="0.01" value={priceUsd} onChange={(e) => setPriceUsd(e.target.value)} className="field mt-2" /></label><p className="text-xs text-amber-300 sm:col-span-2">Thanh toán chưa được cấu hình; sản phẩm trả phí sẽ ở trạng thái nháp và chưa thể bán.</p></div>}{error && <p role="alert" className="mt-4 text-rose-300">{error}</p>}<button disabled={saving} className="primary mt-6 disabled:cursor-wait disabled:opacity-60">{saving ? 'Đang lưu…' : 'Lưu bản nháp'}</button></form></section></main>;
}
