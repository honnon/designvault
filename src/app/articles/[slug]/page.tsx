'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getEditorialStory } from '@/data/articleEditorial';
import type { Article } from '@/types';
import styles from './ArticleDetail.module.css';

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

  const editorial = getEditorialStory(article);

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <article className={styles.article}>
        <Link href="/articles" className={styles.backLink}>
          ← Tất cả bài viết
        </Link>
        <p className={styles.category}>{article.category}</p>
        <h1 className={styles.title}>{article.title}</h1>
        <p className={styles.meta}>
          {article.date} · {article.readTime}
        </p>
        <figure className={styles.hero}>
          <img src={article.image} alt={article.title} />
        </figure>
        <p className={styles.excerpt}>{article.excerpt}</p>
        {editorial ? (
          <div className={styles.body}>
            <p className={styles.lead}>{editorial.lead}</p>
            {editorial.sections.map((section) => (
              <section className={styles.section} key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                {section.image && (
                  <figure className={styles.inlineFigure}>
                    <img src={section.image.src} alt={section.image.alt} loading="lazy" />
                    <figcaption>{section.image.caption}</figcaption>
                  </figure>
                )}
              </section>
            ))}
            <aside className={styles.takeaway}>{editorial.takeaway}</aside>
          </div>
        ) : (
          <div className={styles.body}>
            {(article.content ?? '').split(/\n\s*\n/).filter(Boolean).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        )}
        <Link href="/articles" className={styles.bottomLink}>← Xem thêm bài viết</Link>
      </article>
      <Footer />
    </main>
  );
}
