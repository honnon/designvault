'use client';

import Link from 'next/link';
import RequireAuth from '@/components/RequireAuth';
import SellerApplicationPanel from '@/components/SellerApplicationPanel';
import SiteLayout from '@/components/SiteLayout';
import { useAuth } from '@/context/AuthContext';

export default function SellerApplyPage() {
  return <RequireAuth><SellerApplyContent /></RequireAuth>;
}

function SellerApplyContent() {
  const { user } = useAuth();
  if (user?.role === 'seller' || user?.role === 'admin') {
    return <SiteLayout><section className="site-container">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#06B6D4]">SELLER STUDIO</p>
      <h1 className="mt-3 font-serif text-3xl font-bold leading-tight sm:text-4xl">Tài khoản đã có quyền Seller</h1>
      <p className="mt-3 text-sm leading-6 text-[#A1A1AA]">Bạn có thể mở trang quản lý sản phẩm.</p>
      <Link href={user.role === 'admin' ? '/admin' : '/seller'} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">{user.role === 'admin' ? 'Mở trang quản trị' : 'Mở Seller Studio'}</Link>
    </section></SiteLayout>;
  }

  return <SiteLayout><section className="site-container pt-6 sm:pt-8">
    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#06B6D4]">SELLER PROGRAM</p>
    <h1 className="mt-3 max-w-3xl font-sans text-3xl font-bold leading-tight tracking-tight sm:text-5xl">Đăng ký Seller</h1>
    <p className="mt-3 max-w-2xl text-sm leading-6 text-[#A1A1AA]">Hoàn thiện hồ sơ cá nhân, thông tin nhận tiền và giới thiệu thương hiệu để quản trị viên xét duyệt.</p>
    <SellerApplicationPanel />
  </section></SiteLayout>;
}
