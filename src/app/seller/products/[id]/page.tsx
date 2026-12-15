'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import RequireSeller from '@/components/RequireSeller';
import SellerStudioShell from '@/components/SellerStudioShell';
import type { Category, Product } from '@/types';

type ProductResponse = { product?: Product; hasDownloadFile?: boolean; error?: string; message?: string; reviewRequired?: boolean };

export default function SellerProductPage() { return <RequireSeller><SellerProductForm /></RequireSeller>; }

function splitList(value: string) { return value.split(',').map((item) => item.trim()).filter(Boolean); }

function SellerProductForm() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [tags, setTags] = useState('');
  const [formats, setFormats] = useState('');
  const [software, setSoftware] = useState('');
  const [license, setLicense] = useState('');
  const [isFree, setIsFree] = useState(true);
  const [priceVnd, setPriceVnd] = useState('0');
  const [priceUsd, setPriceUsd] = useState('0');
  const [previewFile, setPreviewFile] = useState<File>();
  const [assetFile, setAssetFile] = useState<File>();
  const [hasDownloadFile, setHasDownloadFile] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<'preview' | 'product' | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/seller/products/${encodeURIComponent(id)}`, { cache: 'no-store' }).then(async (response) => {
        const data = await response.json().catch(() => ({})) as ProductResponse;
        if (!response.ok) throw new Error(data.error ?? 'Không tìm thấy sản phẩm.');
        return data;
      }),
      fetch('/api/categories', { cache: 'no-store' }).then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? 'Không thể tải danh mục.');
        return (data.categories ?? []) as Category[];
      }),
    ]).then(([result, activeCategories]) => {
      if (!active || !result.product) return;
      const value = result.product;
      setProduct(value);
      setCategories(activeCategories.filter((category) => category.isActive));
      setCategoryId(value.categoryId ?? activeCategories.find((category) => category.name === value.category)?.id ?? '');
      setTitle(value.title);
      setDescription(value.description);
      setSubcategory(value.subcategory ?? '');
      setTags(value.tags.join(', '));
      setFormats(value.formats.join(', '));
      setSoftware(value.software.join(', '));
      setLicense(value.license);
      setIsFree(value.isFree);
      setPriceVnd(String(value.price.rawVnd ?? 0));
      setPriceUsd(String(value.price.rawUsd ?? 0));
      setHasDownloadFile(Boolean(result.hasDownloadFile));
    }).catch((reason: unknown) => setMessage(reason instanceof Error ? reason.message : 'Không tìm thấy sản phẩm.'))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  async function saveChanges(): Promise<boolean> {
    setSaving(true);
    setMessage('');
    try {
      const selectedCategory = categories.find((category) => category.id === categoryId);
      const response = await fetch(`/api/seller/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          category_id: categoryId || undefined,
          category_tag: selectedCategory?.name,
          subcategory,
          tags: splitList(tags),
          formats: splitList(formats),
          software: splitList(software),
          license,
          is_free: isFree,
          price_vnd: isFree ? 0 : Number(priceVnd),
          price_usd: isFree ? 0 : Number(priceUsd),
          price_model: isFree ? 'free' : 'pro',
        }),
      });
      const data = await response.json().catch(() => ({})) as ProductResponse;
      if (!response.ok) throw new Error(data.error ?? 'Không thể lưu sản phẩm.');
      if (data.product) setProduct(data.product);
      setMessage(data.reviewRequired ? 'Đã lưu. Sản phẩm đang chờ Admin duyệt lại trước khi cập nhật công khai.' : 'Đã lưu thay đổi.');
      return true;
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Không thể lưu sản phẩm.');
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function submitForReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!(await saveChanges())) return;
    setSaving(true);
    try {
      const response = await fetch(`/api/seller/products/${encodeURIComponent(id)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'submit_review' }),
      });
      const data = await response.json().catch(() => ({})) as ProductResponse;
      if (!response.ok) throw new Error(data.error ?? 'Không thể gửi duyệt.');
      setProduct((current) => current ? { ...current, status: 'pending' } : current);
      setMessage(data.message ?? 'Đã gửi sản phẩm cho Admin duyệt.');
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Không thể gửi duyệt.');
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
        if (typeof data.file?.url === 'string') setProduct((current) => current ? { ...current, thumbnail: data.file.url, gallery: [...new Set([...(current.gallery ?? []), data.file.url])] } : current);
        setPreviewFile(undefined);
      } else {
        setAssetFile(undefined);
        setHasDownloadFile(true);
      }
      setMessage(kind === 'preview' ? 'Đã tải preview lên Storage công khai.' : 'Đã tải tệp nguồn lên Storage riêng tư.');
    } catch (reason) {
      setMessage(reason instanceof Error ? reason.message : 'Không thể tải tệp lên.');
    } finally {
      setUploading(null);
    }
  }

  async function archiveProduct() {
    const response = await fetch(`/api/seller/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { setMessage(data.error ?? 'Không thể lưu trữ sản phẩm.'); return; }
    router.push('/seller/products');
  }

  if (loading) return <SellerStudioShell title="Đang tải sản phẩm…"><p className="text-sm text-[#8E8E93]">Đang lấy dữ liệu sản phẩm.</p></SellerStudioShell>;
  if (!product) return <SellerStudioShell title="Không tải được sản phẩm"><p role="alert" className="text-sm text-rose-300">{message || 'Không tìm thấy sản phẩm.'}</p><Link href="/seller/products" className="mt-4 inline-flex text-sm text-cyan-300">Quay lại danh sách sản phẩm</Link></SellerStudioShell>;

  const statusLabel: Record<string, string> = { draft: 'Bản nháp', pending: 'Đang chờ Admin duyệt', published: 'Đã xuất bản', rejected: 'Admin yêu cầu chỉnh sửa', archived: 'Đã lưu trữ' };

  return <SellerStudioShell title="Chỉnh sửa sản phẩm" description="Cập nhật nội dung, tệp và trạng thái duyệt.">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#121215] p-4">
      <div><p className="text-xs text-[#8E8E93]">TRẠNG THÁI</p><p className="mt-1 text-sm font-semibold">{statusLabel[product.status ?? 'draft'] ?? 'Bản nháp'}</p></div>
      <Link href="/seller/products" className="text-sm text-cyan-300">← Danh sách sản phẩm</Link>
    </div>
    {product.status === 'rejected' && <div className="rounded-xl border border-rose-300/20 bg-rose-300/5 p-3 text-sm leading-5 text-rose-100">Hãy cập nhật theo góp ý rồi gửi duyệt lại.</div>}
    <form onSubmit={submitForReview} className="space-y-4 sm:space-y-5">
      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#121215] p-4 sm:space-y-5 sm:p-6">
        <div className="border-b border-white/10 pb-4"><p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#55cfc2]">NỘI DUNG SẢN PHẨM</p><h2 className="mt-1 font-serif text-xl sm:text-2xl">Thông tin sản phẩm</h2><p className="mt-1 text-xs leading-5 text-[#8E8E93]">Các trường phụ được thu gọn để bạn tập trung vào nội dung chính.</p></div>
        <label className="block text-sm">Tên sản phẩm<input required minLength={2} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className="field mt-2" /></label>
        <label className="block text-sm">Mô tả<textarea required minLength={5} maxLength={20000} value={description} onChange={(event) => setDescription(event.target.value)} className="field mt-2 min-h-36" /></label>
        <label className="block max-w-xl text-sm">Danh mục<select required value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="field mt-2"><option value="">Chọn danh mục</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <details className="group border-t border-white/10 pt-3">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
            <span><span className="block">Thông tin nâng cao</span><span className="mt-1 block text-xs font-normal text-[#8E8E93]">Danh mục con, thẻ, định dạng, phần mềm và giấy phép</span></span>
            <span aria-hidden="true" className="shrink-0 text-[#55cfc2] transition-transform group-open:rotate-180">⌄</span>
          </summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">Danh mục con<input value={subcategory} onChange={(event) => setSubcategory(event.target.value)} maxLength={100} className="field mt-2" /></label>
            <label className="block text-sm">Thẻ, cách nhau bằng dấu phẩy<input value={tags} onChange={(event) => setTags(event.target.value)} className="field mt-2" /></label>
            <label className="block text-sm">Định dạng tệp<input value={formats} onChange={(event) => setFormats(event.target.value)} className="field mt-2" /></label>
            <label className="block text-sm">Phần mềm tương thích<input value={software} onChange={(event) => setSoftware(event.target.value)} className="field mt-2" /></label>
            <label className="block text-sm sm:col-span-2">Giấy phép<input value={license} onChange={(event) => setLicense(event.target.value)} maxLength={100} className="field mt-2" /></label>
          </div>
        </details>
        <div className="border-t border-white/10 pt-4">
          <p className="text-sm font-semibold">Giá & quyền truy cập</p>
          <label className="mt-3 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={isFree} onChange={(event) => setIsFree(event.target.checked)} /> Sản phẩm miễn phí</label>
          {!isFree && <div className="mt-3 grid gap-4 sm:grid-cols-2"><label className="block text-sm">Giá VND<input type="number" min="0" step="1000" value={priceVnd} onChange={(event) => setPriceVnd(event.target.value)} className="field mt-2" /></label><label className="block text-sm">Giá USD<input type="number" min="0" step="0.01" value={priceUsd} onChange={(event) => setPriceUsd(event.target.value)} className="field mt-2" /><p className="mt-2 text-xs text-amber-200">Checkout hiện chỉ tạo đơn demo; chưa thu tiền thật.</p></label></div>}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
          <button type="button" disabled={saving} onClick={() => void saveChanges()} className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/20 px-5 text-sm disabled:opacity-50">{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
          {product.status !== 'published' && product.status !== 'pending' && <button disabled={saving || !hasDownloadFile} className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-5 text-sm font-semibold text-black disabled:opacity-45">{saving ? 'Đang gửi…' : 'Gửi duyệt'}</button>}
          <button type="button" disabled={saving} onClick={() => void archiveProduct()} className="inline-flex min-h-11 items-center justify-center rounded-full border border-rose-300/30 px-5 text-sm text-rose-200 disabled:opacity-50">Lưu trữ</button>
        </div>
        {product.status === 'pending' && <p className="text-sm text-amber-200">Sản phẩm đang chờ Admin kiểm duyệt.</p>}
        {!hasDownloadFile && <p className="text-xs text-amber-200">Muốn gửi duyệt, cần tải ít nhất một tệp nguồn riêng tư lên phần bên dưới.</p>}
      </section>

      <section className="space-y-4 rounded-2xl border border-white/10 bg-[#121215] p-4 sm:space-y-5 sm:p-6">
        <div><h2 className="font-serif text-xl sm:text-2xl">Ảnh và tệp</h2><p className="mt-1 text-sm leading-5 text-[#A1A1AA]">Ảnh xem trước công khai; tệp tải xuống được giữ riêng tư.</p></div>
        {product.thumbnail && <a href={product.thumbnail} target="_blank" rel="noreferrer" className="inline-block text-sm text-cyan-300 underline">Mở preview hiện tại</a>}
        <label className="block text-sm">Ảnh hoặc video preview<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(event) => setPreviewFile(event.target.files?.[0])} className="mt-2 block min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-base text-[#A1A1AA] file:mr-3 file:min-h-8 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:text-sm file:font-medium file:text-white" /></label>
        <button type="button" disabled={!previewFile || uploading !== null} onClick={() => void upload('preview', previewFile)} className="min-h-11 w-full rounded-full border border-[#06B6D4]/50 px-4 text-sm text-cyan-300 transition-colors hover:bg-cyan-300/[0.06] disabled:opacity-50 sm:w-auto">{uploading === 'preview' ? 'Đang tải…' : 'Tải preview lên'}</button>
        <label className="block text-sm">Tệp tải xuống (.zip, PSD, font…) <input type="file" accept=".zip,.mp3,.mp4,.jpg,.jpeg,.png,.webp,.svg,.otf,.ttf,.woff,.woff2,.psd,.fig" onChange={(event) => setAssetFile(event.target.files?.[0])} className="mt-2 block min-h-12 w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-base text-[#A1A1AA] file:mr-3 file:min-h-8 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:text-sm file:font-medium file:text-white" /></label>
        <button type="button" disabled={!assetFile || uploading !== null} onClick={() => void upload('product', assetFile)} className="min-h-11 w-full rounded-full border border-[#06B6D4]/50 px-4 text-sm text-cyan-300 transition-colors hover:bg-cyan-300/[0.06] disabled:opacity-50 sm:w-auto">{uploading === 'product' ? 'Đang tải…' : hasDownloadFile ? 'Thay tệp nguồn' : 'Tải tệp nguồn riêng tư lên'}</button>
      </section>
    </form>
    {message && <p role="status" className="mt-5 rounded-xl border border-white/10 bg-[#121215] p-4 text-sm text-[#C4D7FF]">{message}</p>}
  </SellerStudioShell>;
}
