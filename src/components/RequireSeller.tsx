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
          <h1 className="mt-3 font-serif text-4xl font-bold">Cần quyền seller</h1>
          <p className="mt-4 max-w-xl text-[#A1A1AA]">
            Tài khoản thành viên chưa có quyền đăng sản phẩm. Gửi yêu cầu seller bằng tài khoản hiện tại; admin sẽ duyệt trước khi mở công cụ xuất bản.
          </p>
          <Link href="/seller/apply" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">
            Đăng ký hoặc xem trạng thái
          </Link>
        </section>
      </SiteLayout>
    );
  }
  return <>{children}</>;
}
