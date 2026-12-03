'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import SiteLayout from '@/components/SiteLayout';
import AssetCard from '@/components/AssetCard';
import type { Category, Product } from '@/types';

type SortOption = 'featured' | 'popular' | 'rating' | 'newest' | 'price-low' | 'price-high';
type PriceModel = 'all' | 'free' | 'pro' | 'premium';

export default function ExplorePage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><ExploreRoute /></Suspense>;
}

function ExploreRoute() {
  const params = useSearchParams();
  const initialQuery = params.get('q') ?? params.get('query') ?? '';
  const initialCategory = params.get('category') ?? 'Tất cả';
  const rawSort = params.get('sort');
  const initialSort: SortOption = rawSort === 'trending'
    ? 'popular'
    : rawSort && ['featured', 'popular', 'rating', 'newest', 'price-low', 'price-high'].includes(rawSort)
      ? rawSort as SortOption
      : 'featured';
  return <ExploreContent key={`${initialQuery}:${initialCategory}:${initialSort}`} initialQuery={initialQuery} initialCategory={initialCategory} initialSort={initialSort} />;
}

function ExploreContent({ initialQuery, initialCategory, initialSort }: { initialQuery: string; initialCategory: string; initialSort: SortOption }) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [software, setSoftware] = useState('Tất cả');
  const [priceModel, setPriceModel] = useState<PriceModel>('all');
  const [sort, setSort] = useState<SortOption>(initialSort);
  const [categories, setCategories] = useState<string[]>(['Tất cả']);
  const [softwareOptions, setSoftwareOptions] = useState<string[]>(['Tất cả']);
  const [retry, setRetry] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/categories').then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải danh mục.');
        return response.json();
      }),
      fetch('/api/products').then(async (response) => {
        if (!response.ok) throw new Error('Không thể tải bộ lọc phần mềm.');
        return response.json();
      }),
    ]).then(([categoryData]) => {
      const canonicalSet = new Set(['Icon', 'Font & Typography', 'Stock Photos & Backgrounds', 'Mockups']);
      const names = (categoryData.categories ?? [])
        .filter((item: Category) => item.isActive && canonicalSet.has(item.name))
        .map((item: Category) => item.name);
      setCategories(['Tất cả', ...Array.from(new Set<string>(names.length ? names : ['Icon', 'Font & Typography', 'Stock Photos & Backgrounds', 'Mockups']))]);
      const selectedCategory = (categoryData.categories ?? []).find((item: Category) => item.slug === initialCategory || item.name === initialCategory);
      if (selectedCategory) setCategory(selectedCategory.name);
      setSoftwareOptions(['Tất cả', 'Figma', 'Adobe Photoshop', 'Adobe Illustrator', 'Web Standard']);
    }).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Không thể tải bộ lọc.');
    });
  }, [initialCategory]);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      await Promise.resolve();
      if (!isMounted) return;
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (query.trim()) params.set('query', query.trim());
      if (category !== 'Tất cả') params.set('category', category);
      if (software !== 'Tất cả') params.set('software', software);
      if (priceModel !== 'all') params.set('priceModel', priceModel);
      if (sort) params.set('sort', sort);
      try {
        const response = await fetch(`/api/products?${params.toString()}`);
        if (!response.ok) throw new Error('Không thể tải danh sách tài nguyên.');
        const data = await response.json();
        if (isMounted) setProducts(data.products ?? []);
      } catch (err) {
        if (isMounted) setError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    void load();

    return () => {
      isMounted = false;
    };
  }, [category, priceModel, query, retry, software, sort]);

  function clearFilters() {
    setQuery('');
    setCategory('Tất cả');
    setSoftware('Tất cả');
    setPriceModel('all');
    setSort('featured');
  }

  return (
    <SiteLayout>
      <section className="site-container">
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-[#06B6D4]">DESIGNVAULT MARKETPLACE</p>
            <h1 className="font-serif text-5xl font-bold md:text-7xl">Khám phá tài nguyên</h1>
            <p className="mt-4 max-w-2xl text-lg text-[#8E8E93]">Bộ sưu tập tài nguyên số được tuyển chọn cho những dự án sáng tạo đòi hỏi chất lượng cao.</p>
          </div>
          <Link href="/" className="text-sm uppercase tracking-widest text-[#8E8E93] hover:text-white">Về trang chủ →</Link>
        </div>

        <div className="mb-10 space-y-4 rounded-2xl border border-[#232328] bg-[#121215]/70 p-4 md:p-6">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <label className="sr-only" htmlFor="explore-search">Tìm tài nguyên</label>
          <input id="explore-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm icon, font chữ, ảnh stock, mockups..." className="rounded-xl border border-[#232328] bg-[#08080A] px-5 py-3 text-white outline-none focus:border-[#6366F1]" />
          <label className="sr-only" htmlFor="explore-category">Danh mục</label>
          <select id="explore-category" value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-xl border border-[#232328] bg-[#08080A] px-4 py-3 text-white outline-none">
            {categories.map((item) => <option key={item}>{item}</option>)}
          </select>
          <label className="sr-only" htmlFor="explore-software">Phần mềm</label>
          <select id="explore-software" value={software} onChange={(event) => setSoftware(event.target.value)} className="rounded-xl border border-[#232328] bg-[#08080A] px-4 py-3 text-white outline-none">
            {softwareOptions.map((item) => <option key={item}>{item}</option>)}
          </select>
          <label className="sr-only" htmlFor="explore-price-model">Loại gói</label>
          <select id="explore-price-model" value={priceModel} onChange={(event) => setPriceModel(event.target.value as PriceModel)} className="rounded-xl border border-[#232328] bg-[#08080A] px-4 py-3 text-white outline-none">
            <option value="all">Tất cả</option>
            <option value="free">Miễn phí</option>
            <option value="pro">Gói Pro / VIP</option>
            <option value="premium">Cao cấp</option>
          </select>
          <label className="sr-only" htmlFor="explore-sort">Sắp xếp</label>
          <select id="explore-sort" value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="rounded-xl border border-[#232328] bg-[#08080A] px-4 py-3 text-white outline-none">
            <option value="featured">Nổi bật</option>
            <option value="popular">Xu hướng</option>
            <option value="rating">Đánh giá cao</option>
            <option value="newest">Mới nhất</option>
            <option value="price-low">Giá thấp đến cao</option>
            <option value="price-high">Giá cao đến thấp</option>
          </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#232328] pt-4">
            <p className="text-sm text-[#8E8E93]" aria-live="polite">{loading ? 'Đang cập nhật kết quả...' : `${products.length} tài nguyên`}</p>
            <button type="button" onClick={clearFilters} className="text-sm text-[#A5B4FC] underline">Xóa bộ lọc</button>
          </div>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#232328] bg-[#121215]/60 py-24 text-center">
            <p className="text-[#8E8E93]">Đang tải tài nguyên...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/20 bg-[#121215]/60 py-24 text-center">
            <p className="text-rose-400">{error}</p>
            <button onClick={() => setRetry((value) => value + 1)} className="mt-4 text-sm text-[#A5B4FC] underline">Thử lại</button>
          </div>
        ) : products.length > 0 ? (
          <div className="resource-grid">
            {products.map((product: Product) => <AssetCard key={product.id} asset={product} gridSpan="normal" />)}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#232328] bg-[#121215]/60 py-24 text-center">
            <p className="text-4xl">⌕</p>
            <h2 className="mt-4 text-2xl font-semibold">Không tìm thấy tài nguyên</h2>
            <p className="mt-2 text-[#8E8E93]">Thử từ khóa hoặc danh mục khác.</p>
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
