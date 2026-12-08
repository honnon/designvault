'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import SiteLayout from '@/components/SiteLayout';
import type { Category } from '@/types';

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => {
        if (!r.ok) throw new Error('Không thể tải danh sách danh mục.');
        return r.json();
      })
      .then((data) => setCategories(data.categories ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <SiteLayout footer={false} flush currency="vnd" showCurrencyToggle={false}>
      <main className="min-h-screen bg-[#08080A] text-white">
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-36">
        <p className="text-xs uppercase tracking-widest text-[#06B6D4]">CATEGORIES</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Khám phá theo danh mục</h1>
        {loading ? (
          <p className="mt-12 text-[#8E8E93]">Đang tải danh mục...</p>
        ) : error ? (
          <div className="mt-12 rounded-2xl border border-rose-500/20 bg-[#121215] p-8 text-center text-rose-400">
            <p>{error}</p>
          </div>
        ) : !categories.length ? (
          <p className="mt-12 text-[#8E8E93]">Chưa có danh mục đang hoạt động.</p>
        ) : (
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories
              .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
              .map((category) => (
                <Link
                  key={category.id}
                  href={`/categories/${category.slug}`}
                  className="rounded-2xl border border-[#232328] bg-[#121215] p-8 text-2xl font-semibold hover:border-[#6366F1]"
                >
                  {category.name}
                  <span className="mt-3 block text-sm font-normal text-[#8E8E93]">{category.description} →</span>
                </Link>
              ))}
          </div>
        )}
      </section>
      </main>
    </SiteLayout>
  );
}

