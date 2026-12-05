'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import type { CreatorProfile, Product } from '@/types';

export default function CreatorPage() {
  const { slug } = useParams<{ slug: string }>();
  const [creator, setCreator] = useState<CreatorProfile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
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
        const response = await fetch(`/api/creators/${slug}`);
        if (!response.ok && response.status !== 404) throw new Error('Không thể tải thông tin nhà sáng tạo.');
        const data = response.ok ? await response.json() : null;
        if (!isMounted) return;
        setCreator(data?.creator ?? null);
        setProducts(data?.products ?? []);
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
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-36">
        <Link href="/explore" className="text-xs uppercase tracking-widest text-[#8E8E93] hover:text-white">
          ← Khám phá
        </Link>
        {loading ? (
          <p className="mt-10 text-[#8E8E93]">Đang tải hồ sơ nhà sáng tạo...</p>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-rose-500/20 bg-[#121215] p-8 text-center text-rose-400">
            <p>{error}</p>
          </div>
        ) : !creator ? (
          <div className="mt-10 rounded-2xl border border-[#232328] bg-[#121215] p-12 text-center">
            <h1 className="font-serif text-3xl font-bold">Không tìm thấy nhà sáng tạo</h1>
            <p className="mt-3 text-[#8E8E93]">Hồ sơ nhà sáng tạo không tồn tại hoặc đã đổi đường dẫn.</p>
            <Link href="/explore" className="mt-6 inline-block text-sm text-[#A5B4FC] underline">
              Khám phá các sản phẩm khác
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 flex items-center gap-5">
              <img src={creator.avatar} alt={creator.name} className="h-20 w-20 rounded-full object-cover border border-[#232328]" />
              <div>
                <p className="text-xs uppercase tracking-widest text-[#06B6D4]">NHÀ SÁNG TẠO</p>
                <h1 className="mt-2 font-serif text-5xl font-bold">{creator.name}</h1>
                <p className="mt-2 text-[#8E8E93]">{creator.bio}</p>
              </div>
            </div>
            <h2 className="mt-16 font-serif text-3xl font-bold">Tài nguyên đã xuất bản</h2>
            {!products.length ? (
              <div className="mt-8 rounded-2xl border border-[#232328] bg-[#121215] p-12 text-center text-[#8E8E93]">
                Nhà sáng tạo này chưa xuất bản tài nguyên nào.
              </div>
            ) : (
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((item) => (
                  <Link href={`/products/${item.id}`} key={item.id} className="rounded-2xl border border-[#232328] bg-[#121215] p-4 transition hover:border-[#6366F1]">
                    <img src={item.thumbnail} alt={item.title} className="aspect-video w-full rounded-xl object-cover" />
                    <h3 className="mt-4 font-semibold">{item.title}</h3>
                    <p className="mt-2 text-sm text-[#8E8E93]">{item.price.vnd}</p>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
