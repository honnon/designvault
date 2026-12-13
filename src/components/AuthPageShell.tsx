'use client';

import Header from '@/components/Header';
import { isDevelopmentMockAuthEnabled } from '@/services/developmentMockAuthAdapter';

export default function AuthPageShell({
  title,
  children,
  showDevelopmentNotice = true,
}: {
  title: string;
  children: React.ReactNode;
  showDevelopmentNotice?: boolean;
}) {
  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header variant="auth" />
      <section className="mx-auto max-w-md px-4 pb-12 pt-24 sm:px-6 sm:pb-16 sm:pt-28">
        <div className="rounded-2xl border border-[#232328] bg-[#121215] p-5 sm:p-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[#06B6D4]">DESIGNVAULT ACCOUNT</p>
          <h1 className="mt-3 font-serif text-4xl font-bold">{title}</h1>
          {isDevelopmentMockAuthEnabled && showDevelopmentNotice && (
            <p className="mt-3 text-xs uppercase tracking-wider text-amber-300">
              DEVELOPMENT ONLY · MOCK AUTH · PHIÊN MÔ PHỎNG TRÊN TRÌNH DUYỆT
            </p>
          )}
          <div className="mt-6">{children}</div>
        </div>
      </section>
    </main>
  );
}
