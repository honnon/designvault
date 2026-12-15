'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import type { Article } from '@/types';

export default function ArticlesPage() {
  const [articlesList, setArticlesList] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/articles')
      .then((r) => {
        if (!r.ok) throw new Error('Không thể tải danh sách bài viết.');
        return r.json();
      })
      .then((data) => setArticlesList(data.articles ?? []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-6xl px-6 pb-24 pt-36">
        <p className="text-xs uppercase tracking-widest text-[#06B6D4]">GÓC SÁNG TẠO</p>
        <h1 className="mt-3 font-serif text-5xl font-bold">Câu chuyện dành cho nhà sáng tạo</h1>

        {loading ? (
          <p className="mt-12 text-[#8E8E93]">Đang tải danh sách bài viết...</p>
        ) : error ? (
          <div className="mt-12 rounded-2xl border border-rose-500/20 bg-[#121215] p-8 text-center text-rose-400">
            <p>{error}</p>
          </div>
        ) : !articlesList.length ? (
          <p className="mt-12 text-[#8E8E93]">Chưa có bài viết nào.</p>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {articlesList.map((article) => (
              <Link
                href={`/articles/${article.id}`}
                key={article.id}
                className="rounded-2xl border border-[#232328] bg-[#121215] p-6 transition hover:border-[#6366F1]"
              >
                <p className="text-xs uppercase tracking-widest text-[#8E8E93]">{article.category}</p>
                <h2 className="mt-3 text-2xl font-semibold">{article.title}</h2>
                <p className="mt-3 text-[#8E8E93]">{article.excerpt}</p>
                <p className="mt-6 text-xs uppercase tracking-widest text-[#A5B4FC]">ĐỌC TIẾP →</p>
              </Link>
            ))}
          </div>
        )}
      </section>
      <Footer />
    </main>
  );
}

