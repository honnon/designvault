'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import SiteLayout from '@/components/SiteLayout';
import type { Category, Product } from '@/types';

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const [category, setCategory] = useState<Category | null>(null);
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      await Promise.resolve();
      if (!isMounted) return;
      setLoading(true);
      setError('');
      try {
        const response = await fetch('/api/categories');
        if (!response.ok) throw new Error('Không thể tải thông tin danh mục.');
        const data = await response.json();
        const aliasTarget = { 'ui-kits': 'icon', 'ui-ux-design': 'icon', '3d-assets': 'stock-photos-backgrounds', 'typography': 'font-typography', 'motion-graphics': 'icon', 'templates': 'mockups' }[slug];
        const found = (data.categories ?? []).find((item: Category) => item.slug === slug) ?? (aliasTarget ? (data.categories ?? []).find((item: Category) => item.slug === aliasTarget) : null);
        if (!isMounted) return;
        if (!found) {
          setCategory(null);
          setLoading(false);
          return;
        }
        setCategory(found);
        const productResponse = await fetch(`/api/products?category=${encodeURIComponent(found.name)}`);
        if (!productResponse.ok) throw new Error('Không thể tải tài nguyên của danh mục.');
        const productData = await productResponse.json();
        if (isMounted) setItems(productData.products ?? []);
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
  }, [slug]);

  return (
    <SiteLayout footer={false} flush currency="vnd" showCurrencyToggle={false}>
      <main className="min-h-screen bg-[#08080A] text-white">
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-36">
        <Link href="/categories" className="text-xs uppercase tracking-widest text-[#8E8E93] hover:text-white">
          ← Tất cả danh mục
        </Link>
        <p className="mt-6 text-xs uppercase tracking-widest text-[#06B6D4]">CATEGORY</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">{category?.name ?? (loading ? 'Đang tải...' : 'Danh mục')}</h1>

        {loading ? (
          <p className="mt-10 text-[#8E8E93]">Đang tải tài nguyên danh mục...</p>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-rose-500/20 bg-[#121215] p-8 text-center text-rose-400">
            <p>{error}</p>
          </div>
        ) : !category ? (
          <div className="mt-10 rounded-2xl border border-[#232328] bg-[#121215] p-12 text-center">
            <h2 className="text-2xl font-semibold">Danh mục không tồn tại</h2>
            <p className="mt-3 text-[#8E8E93]">Danh mục bạn tìm kiếm không có hoặc đã bị ẩn.</p>
            <Link href="/categories" className="mt-6 inline-block text-sm text-[#A5B4FC] underline">
              Xem tất cả danh mục
            </Link>
          </div>
        ) : !items.length ? (
          <div className="mt-10 rounded-2xl border border-[#232328] bg-[#121215] p-12 text-center text-[#8E8E93]">
            Danh mục hiện chưa có tài nguyên nào.
          </div>
        ) : (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <Link href={`/products/${item.id}`} key={item.id} className="rounded-2xl border border-[#232328] bg-[#121215] p-4 transition hover:border-[#6366F1]">
                <img src={item.thumbnail} alt="" className="aspect-video w-full rounded-xl object-cover" />
                <h2 className="mt-4 font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm text-[#8E8E93]">{item.price.vnd}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
      </main>
    </SiteLayout>
  );
}
