'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RequireSeller from '@/components/RequireSeller';
import SellerStudioShell from '@/components/SellerStudioShell';
import type { Category } from '@/types';

export default function NewSellerProductPage() { return <RequireSeller><NewProduct /></RequireSeller>; }

function NewProduct() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [tags, setTags] = useState('');
  const [formats, setFormats] = useState('ZIP');
  const [software, setSoftware] = useState('');
  const [license, setLicense] = useState('Commercial Use');
  const [isFree, setIsFree] = useState(true);
  const [priceVnd, setPriceVnd] = useState('');
  const [priceUsd, setPriceUsd] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);

  useEffect(() => {
    fetch('/api/categories', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error ?? 'Không thể tải danh mục.');
        const active = (data.categories ?? []).filter((item: Category) => item.isActive);
        setCategories(active);
        setCategoryId(active[0]?.id ?? '');
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Không thể tải danh mục.'))
      .finally(() => setLoadingCategories(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/seller/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, description, categoryId, subcategory, tags, formats, software, license, isFree,
          priceVnd: Number(priceVnd || 0), priceUsd: Number(priceUsd || 0),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || typeof data.product?.id !== 'string') throw new Error(data.error ?? 'Không thể tạo sản phẩm.');
      router.push(`/seller/products/${encodeURIComponent(data.product.id)}/edit`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể kết nối để tạo sản phẩm.');
    } finally {
      setSaving(false);
    }
  }

  return <SellerStudioShell title="Sản phẩm mới" description="Bản nháp cần ảnh xem trước và tệp nguồn trước khi gửi duyệt.">
    {categories.length === 0 && !loadingCategories && <p role="alert" className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm text-amber-100">Chưa có danh mục hoạt động. Hãy nhờ Admin tạo hoặc bật danh mục trước.</p>}
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-white/10 bg-[#121215] p-4 sm:space-y-5 sm:p-6">
      <div className="mb-2 border-b border-white/10 pb-4">
        <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#55cfc2]">BƯỚC 1 · NỘI DUNG</p>
        <p className="mt-1 text-xs leading-5 text-[#8E8E93]">Bắt đầu bằng tên, mô tả và danh mục. Bạn có thể bổ sung thông tin chi tiết sau.</p>
      </div>
      <label className="block text-sm">Tên sản phẩm<input required minLength={2} maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className="field mt-2" /></label>
      <label className="block text-sm">Mô tả<textarea required minLength={5} maxLength={20000} value={description} onChange={(event) => setDescription(event.target.value)} className="field mt-2 min-h-36" /></label>
      <label className="block max-w-xl text-sm">Danh mục<select required disabled={loadingCategories || categories.length === 0} value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="field mt-2"><option value="">Chọn danh mục</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>

      <details className="group border-t border-white/10 pt-3">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
          <span><span className="block">Thông tin nâng cao</span><span className="mt-1 block text-xs font-normal text-[#8E8E93]">Danh mục con, thẻ, định dạng, phần mềm và giấy phép</span></span>
          <span aria-hidden="true" className="shrink-0 text-[#55cfc2] transition-transform group-open:rotate-180">⌄</span>
        </summary>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">Danh mục con<input maxLength={100} value={subcategory} onChange={(event) => setSubcategory(event.target.value)} placeholder="Ví dụ: SVG Icons" className="field mt-2" /></label>
          <label className="block text-sm">Thẻ<input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="minimal, editorial, icon" className="field mt-2" /><span className="mt-1 block text-xs text-[#8E8E93]">Phân cách bằng dấu phẩy.</span></label>
          <label className="block text-sm">Định dạng tệp<input value={formats} onChange={(event) => setFormats(event.target.value)} placeholder="ZIP, SVG, PNG" className="field mt-2" /></label>
          <label className="block text-sm">Phần mềm tương thích<input value={software} onChange={(event) => setSoftware(event.target.value)} placeholder="Figma, Photoshop" className="field mt-2" /></label>
          <label className="block text-sm sm:col-span-2">Giấy phép sử dụng<input maxLength={100} value={license} onChange={(event) => setLicense(event.target.value)} className="field mt-2" /></label>
        </div>
      </details>

      <div className="border-t border-white/10 pt-4">
        <p className="text-sm font-semibold">Giá & quyền truy cập</p>
        <p className="mt-1 text-xs leading-5 text-[#8E8E93]">Bạn có thể cập nhật giá trước khi gửi sản phẩm cho Admin duyệt.</p>
        <label className="mt-3 flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={isFree} onChange={(event) => setIsFree(event.target.checked)} /> Sản phẩm miễn phí</label>
        {!isFree && <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm">Giá VND<input required type="number" min="0" step="1000" value={priceVnd} onChange={(event) => setPriceVnd(event.target.value)} className="field mt-2" /></label>
          <label className="block text-sm">Giá USD<input required type="number" min="0" step="0.01" value={priceUsd} onChange={(event) => setPriceUsd(event.target.value)} className="field mt-2" /></label>
          <p className="text-xs leading-5 text-amber-100 sm:col-span-2">Checkout hiện chỉ tạo đơn demo; chưa thu tiền thật.</p>
        </div>}
      </div>
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <button disabled={saving || loadingCategories || categories.length === 0} className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-6 text-sm font-semibold text-black disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Đang lưu…' : 'Lưu bản nháp và thêm tệp'}</button>
    </form>
  </SellerStudioShell>;
}
