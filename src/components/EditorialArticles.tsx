'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { Article } from '@/types';

export default function EditorialArticles() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/articles')
      .then((res) => {
        if (!res.ok) throw new Error('Không thể tải bài viết.');
        return res.json();
      })
      .then((data) => {
        if (active) setItems(Array.isArray(data.articles) ? data.articles : []);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Không thể tải bài viết.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const defaultArticles = items;

  useEffect(() => {

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('opacity-100', 'translate-y-0');
            entry.target.classList.remove('opacity-0', 'translate-y-10');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    const cards = document.querySelectorAll('.article-card');
    cards.forEach((card, i) => {
      // Small delay for stagger
      (card as HTMLElement).style.transitionDelay = `${i * 150}ms`;
      observer.observe(card);
    });

    return () => observer.disconnect();
  }, [items]);

  return (
    <section className="py-24 bg-obsidian text-ivory px-4 md:px-8">
      <div className="max-w-7xl mx-auto" ref={containerRef}>
        <div className="mb-16">
          <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">BÀI VIẾT & GÓC SÁNG TẠO</h2>
          <p className="text-titanium text-lg">Cập nhật xu hướng và kiến thức thiết kế mới nhất</p>
        </div>

        {loading ? (
          <p className="text-titanium">Đang tải bài viết...</p>
        ) : error ? (
          <p role="alert" className="text-rose-400">{error}</p>
        ) : !defaultArticles.length ? (
          <p className="text-titanium">Chưa có bài viết nào.</p>
        ) : <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-fr">
          {defaultArticles.map((article, idx: number) => {
            const isFeatured = idx === 0;
            return (
              <Link
                href={`/articles/${article.id}`}
                key={article.id}
                className={`article-card opacity-0 translate-y-10 transition-all duration-700 ease-out group cursor-pointer block ${
                  isFeatured ? 'lg:col-span-2 lg:row-span-2' : ''
                }`}
                data-cursor="ĐỌC"
              >
                <div className="relative rounded-xl overflow-hidden aspect-[16/10] mb-4">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105 group-hover:object-left"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="inline-block px-3 py-1 text-xs font-semibold bg-indigo/20 text-indigo border border-indigo/30 rounded-full group-hover:shadow-[0_0_10px_rgba(99,102,241,0.5)] transition-shadow">
                      {article.category}
                    </span>
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </div>

                <h3 className={`${isFeatured ? 'text-2xl md:text-3xl' : 'text-xl'} font-semibold text-ivory mb-3 group-hover:text-indigo transition-colors`}>
                  {article.title}
                </h3>

                <div className="flex items-center justify-between text-sm text-titanium">
                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                      {article.readTime}
                    </span>
                    <span>{article.date}</span>
                  </div>

                  <div className="flex items-center text-indigo font-bold overflow-hidden">
                    <span className="translate-x-full opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all duration-300 flex items-center">
                      <span className="underline decoration-2 underline-offset-4 mr-2">ĐỌC TIẾP</span>
                      →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>}
      </div>
    </section>
  );
}
