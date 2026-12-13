'use client';

import Header from '@/components/Header';
import styles from './AuthPageShell.module.css';

export default function AuthPageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className={`${styles.page} min-h-screen bg-[#08080A] text-white`}>
      <Header variant="auth" />
      <section className="relative mx-auto max-w-md px-4 pb-12 pt-24 sm:px-6 sm:pb-16 sm:pt-28">
        <div className={`${styles.card} rounded-2xl border border-[#232328] bg-[#121215] p-5 sm:p-8`}>
          <p className="text-xs uppercase tracking-[0.2em] text-[#06B6D4]">DESIGNVAULT ACCOUNT</p>
          <h1 className="mt-3 font-serif text-4xl font-bold">{title}</h1>
          <div className="mt-6">{children}</div>
        </div>
      </section>
    </main>
  );
}
