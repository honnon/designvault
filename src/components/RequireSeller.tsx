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
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#06B6D4]">SELLER STUDIO</p>
          <h1 className="mt-3 font-serif text-3xl font-bold leading-tight sm:text-4xl">Cần quyền Seller</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#A1A1AA]">Gửi yêu cầu bằng tài khoản hiện tại. Admin sẽ duyệt trước khi bạn đăng sản phẩm.</p>
          <Link href="/seller/apply" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">
            Đăng ký hoặc xem trạng thái
          </Link>
        </section>
      </SiteLayout>
    );
  }
  return <>{children}</>;
}
