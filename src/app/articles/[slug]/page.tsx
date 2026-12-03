'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import type { Article } from '@/types';

export default function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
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
        const response = await fetch(`/api/articles/${slug}`);
        if (!response.ok && response.status !== 404) throw new Error('Không thể tải nội dung bài viết.');
        const data = response.ok ? await response.json() : null;
        if (isMounted) setArticle(data?.article ?? null);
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

  if (loading) {
    return (
      <main className="min-h-screen bg-[#08080A] text-white">
        <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
        <section className="mx-auto max-w-4xl px-6 pb-24 pt-36">
          <p className="text-[#8E8E93]">Đang tải bài viết...</p>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#08080A] text-white">
        <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
        <section className="mx-auto max-w-4xl px-6 pb-24 pt-36 text-center">
          <p className="text-rose-400">{error}</p>
          <Link href="/articles" className="mt-6 inline-block text-[#A5B4FC] underline">
            ← Quay lại danh sách bài viết
          </Link>
        </section>
      </main>
    );
  }

  if (!article) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#08080A] text-white">
        <div className="text-center">
          <h1 className="font-serif text-4xl font-bold">Bài viết không tồn tại</h1>
          <Link href="/articles" className="mt-6 inline-block text-[#A5B4FC]">
            ← Quay lại bài viết
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <article className="mx-auto max-w-4xl px-6 pb-24 pt-36">
        <Link href="/articles" className="text-xs uppercase tracking-widest text-[#8E8E93] hover:text-white">
          ← Tất cả bài viết
        </Link>
        <p className="mt-10 text-xs uppercase tracking-widest text-[#06B6D4]">{article.category}</p>
        <h1 className="mt-4 font-serif text-4xl font-bold md:text-6xl">{article.title}</h1>
        <p className="mt-5 text-sm text-[#8E8E93]">
          {article.date} · {article.readTime}
        </p>
        <img src={article.image} alt={article.title} className="mt-10 aspect-[2/1] w-full rounded-2xl object-cover" />
        <p className="mt-10 text-xl leading-9 text-[#C5C5CC]">{article.excerpt}</p>
        <p className="mt-6 leading-8 text-[#8E8E93]">{article.content}</p>
      </article>
      <Footer />
    </main>
  );
}
