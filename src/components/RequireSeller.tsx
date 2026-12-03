'use client';

import Link from 'next/link';
import RequireAuth from '@/components/RequireAuth';
import SiteLayout from '@/components/SiteLayout';
import { useAuth } from '@/context/AuthContext';

export default function RequireSeller({ children }: { children: React.ReactNode }) {
  return (
    <RequireAuth>
      <SellerGate>{children}</SellerGate>
    </RequireAuth>
  );
}

function SellerGate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!['seller', 'admin'].includes(user?.role ?? '')) {
    return (
      <SiteLayout>
        <section className="site-container">
          <p className="text-xs uppercase tracking-[0.2em] text-[#06B6D4]">SELLER STUDIO</p>
          <h1 className="mt-3 font-serif text-4xl font-bold">Cần quyền publisher</h1>
          <p className="mt-4 max-w-xl text-[#A1A1AA]">
            Tài khoản hiện tại chưa có quyền seller. Form xuất bản không được mở cho đến khi quản trị viên cấp quyền.
          </p>
          <Link href="/account" className="mt-6 inline-flex min-h-11 items-center text-sm text-[#A5B4FC] underline underline-offset-4">
            Về trang tài khoản
          </Link>
        </section>
      </SiteLayout>
    );
  }
  return <>{children}</>;
}
