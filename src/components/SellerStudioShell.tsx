'use client';

import type { ReactNode } from 'react';
import Header from '@/components/Header';
import SellerStudioNav from '@/components/SellerStudioNav';

export default function SellerStudioShell({ title, description, children, eyebrow = 'SELLER STUDIO' }: {
  title: string;
  description?: string;
  children: ReactNode;
  eyebrow?: string;
}) {
  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-32 sm:px-6 sm:pt-36">
        <p className="text-xs uppercase tracking-[0.2em] text-[#06B6D4]">{eyebrow}</p>
        <h1 className="mt-3 max-w-4xl font-serif text-3xl font-bold leading-tight sm:text-5xl">{title}</h1>
        {description && <p className="mt-3 max-w-3xl text-sm leading-6 text-[#A1A1AA]">{description}</p>}
        <SellerStudioNav />
        <div className="mt-8">{children}</div>
      </section>
    </main>
  );
}
