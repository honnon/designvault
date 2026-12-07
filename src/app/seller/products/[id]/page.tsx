'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import RequireSeller from '@/components/RequireSeller';
import type { Product } from '@/types';

export default function SellerProductPage() { return <RequireSeller><SellerProductForm /></RequireSeller>; }
function SellerProductForm() {
  const { id } = useParams<{ id: string }>(); const router = useRouter();
  const [product, setProduct] = useState<Product>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [priceVnd, setPriceVnd] = useState('0');
  const [priceUsd, setPriceUsd] = useState('0');
  const [previewFile, setPreviewFile] = useState<File>();
  const [assetFile, setAssetFile] = useState<File>();
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'preview' | 'product' | null>(null);

  useEffect(() => {
    fetch(`/api/seller/products/${encodeURIComponent(id)}`)
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? 'Không tìm thấy sản phẩm.');
        return data.product as Product;
      })
      .then((value) => {
        setProduct(value);
        setTitle(value.title);
        setDescription(value.description);
        setIsFree(value.isFree);
        setPriceVnd(String(value.price.rawVnd ?? 0));
        setPriceUsd(String(value.price.rawUsd ?? 0));
      })
      .catch((error: unknown) => setMessage(error instanceof Error ? error.message : 'Không tìm thấy sản phẩm.'))
      .finally(() => setLoading(false));
  }, [id]);

  async function save() {
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch(`/api/seller/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          is_free: isFree,
          price_vnd: isFree ? 0 : Number(priceVnd),
          price_usd: isFree ? 0 : Number(priceUsd),
          price_model: isFree ? 'free' : 'pro',
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? 'Không thể lưu sản phẩm.');
      setProduct((current) => current ? { ...current, title, description, isFree, price: { ...current.price, rawVnd: isFree ? 0 : Number(priceVnd), rawUsd: isFree ? 0 : Number(priceUsd) } } : current);
      setMessage('Đã lưu thay đổi.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể lưu sản phẩm.');
    } finally {
      setSaving(false);
    }
  }

  async function upload(kind: 'preview' | 'product', file?: File) {
    if (!file) return;
    setUploading(kind);
    setMessage('');
    const form = new FormData();
    form.set('productId', id);
    form.set('kind', kind);
    form.set('file', file);
    try {
      const response = await fetch('/api/seller/uploads', { method: 'POST', body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? 'Không thể tải tệp lên.');
      if (kind === 'preview') {
        if (typeof data.file?.url === 'string') {
          setProduct((current) => current ? { ...current, thumbnail: data.file.url, gallery: [...new Set([...(current.gallery ?? []), data.file.url])] } : current);
        }
        setPreviewFile(undefined);
      } else {
        setAssetFile(undefined);
      }
      setMessage(kind === 'preview' ? 'Đã tải preview lên Storage.' : 'Đã tải tệp riêng tư lên Storage.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không thể tải tệp lên.');
    } finally {
      setUploading(null);
    }
  }

  async function remove() {
    const response = await fetch(`/api/seller/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (response.ok) router.push('/seller');
    else setMessage('Không thể lưu trạng thái lưu trữ sản phẩm.');
  }

  return <main className="min-h-screen bg-[#08080A] text-white"><Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} /><section className="mx-auto max-w-2xl px-6 pb-24 pt-36"><p className="text-xs uppercase tracking-widest text-[#06B6D4]">SELLER STUDIO</p><h1 className="mt-3 font-serif text-5xl font-bold">Chỉnh sửa sản phẩm</h1>{loading ? <p className="mt-8 text-[#8E8E93]">Đang tải...</p> : !product ? <p role="alert" className="mt-8 text-rose-300">{message || 'Không tìm thấy sản phẩm.'}</p> : <div className="mt-8 space-y-6 rounded-2xl border border-[#232328] bg-[#121215] p-6"><div><label className="block text-sm">Tên sản phẩm<input maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} className="field mt-2" /></label><label className="mt-5 block text-sm">Mô tả<textarea value={description} onChange={(e) => setDescription(e.target.value)} className="field mt-2 min-h-32" /></label><label className="mt-5 flex items-center gap-3 text-sm"><input type="checkbox" checked={isFree} onChange={(e) => setIsFree(e.target.checked)} /> Sản phẩm miễn phí</label>{!isFree && <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="block text-sm">Giá VND<input type="number" min="0" step="1000" value={priceVnd} onChange={(e) => setPriceVnd(e.target.value)} className="field mt-2" /></label><label className="block text-sm">Giá USD<input type="number" min="0" step="0.01" value={priceUsd} onChange={(e) => setPriceUsd(e.target.value)} className="field mt-2" /></label><p className="text-xs text-amber-300 sm:col-span-2">Thanh toán chưa được cấu hình; sản phẩm trả phí chưa thể bán.</p></div>}<div className="mt-6 flex flex-wrap gap-3"><button disabled={saving} onClick={() => void save()} className="primary disabled:opacity-60">{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</button><button onClick={() => void remove()} className="rounded-full border border-rose-400/40 px-5 py-3 text-sm text-rose-300">Lưu trữ sản phẩm</button></div></div><section className="rounded-2xl border border-[#232328] p-6"><h2 className="font-semibold">Tệp sản phẩm</h2><p className="mt-2 text-sm text-[#A1A1AA]">Preview được công khai; tệp gốc được giữ riêng tư và chỉ cấp qua quyền tải.</p>{product.thumbnail && <a href={product.thumbnail} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm text-cyan-300 underline">Mở preview hiện tại</a>}<label className="mt-5 block text-sm">Ảnh hoặc video preview<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(e) => setPreviewFile(e.target.files?.[0])} className="mt-2 block w-full text-sm text-[#A1A1AA]" /></label><button disabled={!previewFile || uploading !== null} onClick={() => void upload('preview', previewFile)} className="mt-3 rounded-full border border-[#06B6D4]/50 px-4 py-2 text-sm text-cyan-300 disabled:opacity-50">{uploading === 'preview' ? 'Đang tải…' : 'Tải preview lên'}</button><label className="mt-6 block text-sm">Tệp tải xuống<input type="file" accept=".zip,.mp3,.mp4,.jpg,.jpeg,.png,.webp,.svg,.otf,.ttf,.woff,.woff2,.psd,.fig" onChange={(e) => setAssetFile(e.target.files?.[0])} className="mt-2 block w-full text-sm text-[#A1A1AA]" /></label><button disabled={!assetFile || uploading !== null} onClick={() => void upload('product', assetFile)} className="mt-3 rounded-full border border-[#06B6D4]/50 px-4 py-2 text-sm text-cyan-300 disabled:opacity-50">{uploading === 'product' ? 'Đang tải…' : 'Tải tệp riêng tư lên'}</button></section>{message && <p role="status" className="text-sm text-[#A5B4FC]">{message}</p>}</div>}</section></main>;
}
