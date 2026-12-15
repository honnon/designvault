'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import SiteLayout from '@/components/SiteLayout';
import AssetCard from '@/components/AssetCard';
import CatalogPagination from '@/components/CatalogPagination';
import type { Category, Product } from '@/types';

type SortOption = 'featured' | 'popular' | 'rating' | 'newest' | 'price-low' | 'price-high';
type PriceModel = 'all' | 'free' | 'pro' | 'premium';
const PAGE_SIZE = 12;

export default function ExplorePage() {
  return <Suspense fallback={<main className="min-h-screen bg-[#08080A]" />}><ExploreRoute /></Suspense>;
}

function ExploreRoute() {
  const params = useSearchParams();
  const initialQuery = params.get('q') ?? params.get('query') ?? '';
  const initialCategory = params.get('category') ?? 'Tất cả';
  const initialSubcategory = params.get('sub') ?? '';
  const rawPriceModel = params.get('priceModel');
  const initialPriceModel: PriceModel = params.get('filter') === 'free' || params.get('free') === 'true'
    ? 'free'
    : rawPriceModel && ['all', 'free', 'pro', 'premium'].includes(rawPriceModel)
      ? rawPriceModel as PriceModel
      : 'all';
  const rawSort = params.get('sort');
  const initialSort: SortOption = rawSort === 'trending'
    ? 'popular'
    : rawSort && ['featured', 'popular', 'rating', 'newest', 'price-low', 'price-high'].includes(rawSort)
      ? rawSort as SortOption
      : 'featured';
  return <ExploreContent key={`${initialQuery}:${initialCategory}:${initialSubcategory}:${initialPriceModel}:${initialSort}`} initialQuery={initialQuery} initialCategory={initialCategory} initialSubcategory={initialSubcategory} initialPriceModel={initialPriceModel} initialSort={initialSort} />;
}

function ExploreContent({ initialQuery, initialCategory, initialSubcategory, initialPriceModel, initialSort }: { initialQuery: string; initialCategory: string; initialSubcategory: string; initialPriceModel: PriceModel; initialSort: SortOption }) {
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [subcategory, setSubcategory] = useState(initialSubcategory);
  const [software, setSoftware] = useState('Tất cả');
  const [priceModel, setPriceModel] = useState<PriceModel>(initialPriceModel);
  const [sort, setSort] = useState<SortOption>(initialSort);
  const [categories, setCategories] = useState<string[]>(['Tất cả']);
  const [categoryRecords, setCategoryRecords] = useState<Category[]>([]);
  const [softwareOptions, setSoftwareOptions] = useState<string[]>(['Tất cả']);
  const [retry, setRetry] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query), 250);
    return () => window.clearTimeout(timeout);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/categories', { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw new Error('Không thể tải danh mục.');
      return response.json();
    }).then((categoryData) => {
      if (controller.signal.aborted) return;
      const canonicalSet = new Set(['Icon', 'Font & Typography', 'Stock Photos & Backgrounds', 'Mockups']);
      const names = (categoryData.categories ?? [])
        .filter((item: Category) => item.isActive && canonicalSet.has(item.name))
        .map((item: Category) => item.name);
      setCategoryRecords((categoryData.categories ?? []).filter((item: Category) => item.isActive));
      setCategories(['Tất cả', ...Array.from(new Set<string>(names))]);
      const selectedCategory = (categoryData.categories ?? []).find((item: Category) => item.slug === initialCategory || item.name === initialCategory);
      if (selectedCategory) setCategory(selectedCategory.name);
      setSoftwareOptions(['Tất cả', 'Figma', 'Adobe Photoshop', 'Adobe Illustrator', 'Web Standard']);
    }).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      setCategories(['Tất cả']);
      setError(err instanceof Error ? err.message : 'Không thể tải bộ lọc.');
    });
    return () => controller.abort();
  }, [initialCategory]);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoading(true);
      setCurrentPage(1);
      setError('');
      const params = new URLSearchParams();
      if (debouncedQuery.trim()) params.set('query', debouncedQuery.trim());
      if (category !== 'Tất cả') params.set('category', category);
      if (subcategory) params.set('sub', subcategory);
      if (software !== 'Tất cả') params.set('software', software);
      if (priceModel === 'free') params.set('free', 'true');
      else if (priceModel !== 'all') params.set('priceModel', priceModel);
      if (sort) params.set('sort', sort);

      try {
        const response = await fetch(`/api/products?${params.toString()}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Không thể tải danh sách tài nguyên.');
        const data = await response.json();
        if (!controller.signal.aborted) setProducts(Array.isArray(data.products) ? data.products : []);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void load();

    return () => {
      controller.abort();
    };
  }, [category, debouncedQuery, priceModel, retry, software, sort, subcategory]);

  function clearFilters() {
    setQuery('');
    setCategory('Tất cả');
    setSubcategory('');
    setSoftware('Tất cả');
    setPriceModel('all');
    setSort('featured');
  }

  function changePage(page: number) {
    setCurrentPage(page);
    document.getElementById('explore-results')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }

  const hasActiveFilters = Boolean(query.trim()) || category !== 'Tất cả' || Boolean(subcategory) || software !== 'Tất cả' || priceModel !== 'all' || sort !== 'featured';
  const totalPages = Math.ceil(products.length / PAGE_SIZE);
  const safePage = Math.min(currentPage, Math.max(1, totalPages));
  const visibleProducts = products.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const selectedCategoryName = categoryRecords.find((item) => item.name === category || item.slug === category)?.name;
  const selectedSubcategoryLabel = products.find((item) => slugify(item.subcategory ?? item.categoryTag ?? '') === subcategory)?.subcategory
    ?? (subcategory ? subcategory.split('-').map((part) => part.charAt(0).toLocaleUpperCase('vi') + part.slice(1)).join(' ') : '');
  const breadcrumb = query.trim()
    ? ['TÌM KIẾM', query.trim()]
    : priceModel === 'free'
      ? ['TÀI NGUYÊN MIỄN PHÍ']
      : [selectedCategoryName ?? (category !== 'Tất cả' ? category : 'KHÁM PHÁ'), ...(selectedSubcategoryLabel ? [selectedSubcategoryLabel] : [])];

  return (
    <SiteLayout>
      <section className="site-container pt-6 sm:pt-8">
        <div className="mb-8 flex flex-col justify-between gap-7 border-b border-white/[0.08] pb-8 md:mb-12 md:flex-row md:items-end md:gap-12 md:pb-12">
          <div>
            <p className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.16em] leading-5 text-[#67D9E8]" aria-label="Đường dẫn trang">
              <span>DESIGNVAULT MARKETPLACE</span>{breadcrumb.map((part) => <span key={part} className="inline-flex items-center gap-2"><span className="text-white/20">/</span><span>{part}</span></span>)}
            </p>
            <h1 className="max-w-[900px] font-display text-balance text-3xl font-semibold leading-[1.08] tracking-[-0.045em] text-white sm:text-5xl md:text-6xl">Tìm đúng tài nguyên.<br className="hidden sm:block" /> Tạo nên điều khác biệt.</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#A1A1AA] sm:mt-6 sm:text-lg sm:leading-8">Khám phá những bộ tài nguyên được tuyển chọn cho quy trình sáng tạo của bạn.</p>
          </div>
          <Link href="/" className="inline-flex min-h-11 items-center self-start rounded-full border border-white/10 px-4 text-sm text-[#C4C4CC] transition-colors hover:border-white/30 hover:text-white md:self-auto">Về trang chủ <span className="ml-2" aria-hidden="true">→</span></Link>
        </div>

        <div className="mb-6 space-y-4 rounded-2xl border border-white/[0.09] bg-[#111115] p-4 shadow-[0_18px_70px_-44px_rgba(99,102,241,0.55)] sm:p-5 md:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-sm text-[#A5B4FC]" aria-hidden="true">⌕</span>
            <div><p className="text-sm font-semibold text-white">Lọc kho tài nguyên</p><p className="mt-0.5 text-xs text-[#858590]">Thu hẹp kết quả theo nhu cầu của bạn</p></div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <label className="sr-only" htmlFor="explore-search">Tìm tài nguyên</label>
            <input id="explore-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm icon, font chữ, ảnh stock, mockups..." className="min-h-12 rounded-xl border border-white/10 bg-[#09090B] px-4 text-base text-white placeholder:text-white/45 outline-none transition-colors focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/20 md:text-sm" />
            <label className="sr-only" htmlFor="explore-category">Danh mục</label>
            <select id="explore-category" value={category} onChange={(event) => { setCategory(event.target.value); setSubcategory(''); }} className="hidden min-h-12 rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/20 md:block">
              {categories.map((item) => <option key={item}>{item}</option>)}
            </select>
            <label className="sr-only" htmlFor="explore-software">Phần mềm</label>
            <select id="explore-software" value={software} onChange={(event) => setSoftware(event.target.value)} className="hidden min-h-12 rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/20 md:block">
              {softwareOptions.map((item) => <option key={item}>{item}</option>)}
            </select>
            <label className="sr-only" htmlFor="explore-price-model">Loại gói</label>
            <select id="explore-price-model" value={priceModel} onChange={(event) => setPriceModel(event.target.value as PriceModel)} className="hidden min-h-12 rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/20 md:block">
              <option value="all">Tất cả</option>
              <option value="free">Miễn phí</option>
              <option value="pro">Gói Pro / VIP</option>
              <option value="premium">Cao cấp</option>
            </select>
            <label className="sr-only" htmlFor="explore-sort">Sắp xếp</label>
            <select id="explore-sort" value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="hidden min-h-12 rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/20 md:block">
              <option value="featured">Nổi bật</option>
              <option value="popular">Xu hướng</option>
              <option value="rating">Đánh giá cao</option>
              <option value="newest">Mới nhất</option>
              <option value="price-low">Giá thấp đến cao</option>
              <option value="price-high">Giá cao đến thấp</option>
            </select>
          </div>
          <nav aria-label="Lọc nhanh theo danh mục" className="md:hidden">
            <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((item) => {
                const label = item === 'Font & Typography' ? 'Font' : item === 'Stock Photos & Backgrounds' ? 'Ảnh & nền' : item;
                return <button key={item} type="button" aria-pressed={category === item} onClick={() => { setCategory(item); setSubcategory(''); }} className={`min-h-11 shrink-0 snap-start touch-manipulation rounded-full border px-4 text-sm transition-colors ${category === item ? 'border-[#A5B4FC] bg-[#818CF8]/15 text-white' : 'border-white/10 bg-[#09090B] text-[#A1A1AA] hover:border-white/25 hover:text-white'}`}>{label}</button>;
              })}
            </div>
          </nav>
          <details className="group md:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl border border-white/10 bg-[#09090B] px-4 text-sm text-[#C4C4CC] [&::-webkit-details-marker]:hidden">
              <span>Bộ lọc khác</span><span aria-hidden="true" className="text-[#A5B4FC] transition-transform group-open:rotate-180">⌄</span>
            </summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="sr-only" htmlFor="explore-software-mobile">Phần mềm</label>
              <select id="explore-software-mobile" value={software} onChange={(event) => setSoftware(event.target.value)} className="min-h-12 rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-base text-white outline-none focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/20">
                {softwareOptions.map((item) => <option key={item}>{item}</option>)}
              </select>
              <label className="sr-only" htmlFor="explore-price-model-mobile">Loại tài nguyên</label>
              <select id="explore-price-model-mobile" value={priceModel} onChange={(event) => setPriceModel(event.target.value as PriceModel)} className="min-h-12 rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-base text-white outline-none focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/20">
                <option value="all">Mọi mức giá</option><option value="free">Miễn phí</option><option value="pro">Gói Pro / VIP</option><option value="premium">Cao cấp</option>
              </select>
              <label className="sr-only" htmlFor="explore-sort-mobile">Sắp xếp</label>
              <select id="explore-sort-mobile" value={sort} onChange={(event) => setSort(event.target.value as SortOption)} className="min-h-12 rounded-xl border border-white/10 bg-[#09090B] px-4 py-3 text-base text-white outline-none focus:border-[#818CF8] focus:ring-2 focus:ring-[#818CF8]/20 sm:col-span-2">
                <option value="featured">Nổi bật</option><option value="popular">Xu hướng</option><option value="rating">Đánh giá cao</option><option value="newest">Mới nhất</option><option value="price-low">Giá thấp đến cao</option><option value="price-high">Giá cao đến thấp</option>
              </select>
            </div>
          </details>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <p className="text-sm text-[#A1A1AA]" aria-live="polite">{loading ? 'Đang cập nhật kết quả...' : <><strong className="font-semibold text-white">{products.length}</strong> tài nguyên</>}</p>
            {hasActiveFilters && <button type="button" onClick={clearFilters} className="min-h-10 rounded-lg px-3 text-sm text-[#C7D2FE] transition-colors hover:bg-white/[0.06]">Xóa tất cả bộ lọc</button>}
          </div>
        </div>

        <div id="explore-results" className="mb-5 flex scroll-mt-32 items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-[#C4C4CC]">{priceModel === 'free' ? 'Tài nguyên miễn phí' : selectedSubcategoryLabel || (category === 'Tất cả' ? 'Tất cả tài nguyên' : selectedCategoryName ?? category)}</h2>
          <span className="text-xs text-[#71717A]">Cập nhật theo bộ lọc</span>
        </div>

        {loading ? (
          <div role="status" aria-label="Đang tải tài nguyên" className="resource-grid">
            {[0, 1, 2, 3].map((item) => <div key={item} className="surface-card overflow-hidden rounded-2xl"><div className="aspect-[4/3] animate-pulse bg-white/[0.04]" /><div className="space-y-3 p-5"><div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" /><div className="h-5 w-4/5 animate-pulse rounded bg-white/[0.06]" /><div className="h-10 w-1/2 animate-pulse rounded-full bg-white/[0.06]" /></div></div>)}
            <span className="sr-only">Đang tải tài nguyên...</span>
          </div>
        ) : error ? (
          <div role="alert" className="rounded-2xl border border-rose-400/20 bg-rose-400/[0.04] px-6 py-16 text-center">
            <p className="font-semibold text-white">Không tải được kho tài nguyên</p><p className="mt-2 text-sm text-rose-200">{error}</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)} className="mt-5 min-h-11 rounded-full border border-white/15 px-5 text-sm text-white transition-colors hover:bg-white/[0.06]">Thử tải lại</button>
          </div>
        ) : products.length > 0 ? (
          <div className="resource-grid">
            {visibleProducts.map((product: Product) => <AssetCard key={product.id} asset={product} gridSpan="normal" />)}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#232328] bg-[#121215]/60 py-24 text-center">
            <p className="text-4xl">⌕</p>
            <h2 className="mt-4 text-2xl font-semibold">Không tìm thấy tài nguyên</h2>
            <p className="mt-2 text-[#8E8E93]">Thử từ khóa hoặc danh mục khác.</p>
            {hasActiveFilters && <button type="button" onClick={clearFilters} className="mt-6 min-h-11 rounded-full border border-white/15 px-5 text-sm text-[#C7D2FE] transition-colors hover:bg-white/[0.06]">Xóa bộ lọc và xem toàn bộ</button>}
          </div>
        )}
        {!loading && !error && <CatalogPagination page={safePage} totalPages={totalPages} onPageChange={changePage} />}
      </section>
    </SiteLayout>
  );
}

function slugify(value: string) {
  return value.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
