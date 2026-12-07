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
      <p className="text-xs uppercase tracking-[0.2em] text-[#06B6D4]">SELLER STUDIO</p>
      <h1 className="mt-3 font-serif text-4xl font-bold">Tài khoản đã có quyền seller</h1>
      <p className="mt-4 text-[#A1A1AA]">Không cần gửi yêu cầu thêm. Bạn có thể vào trang quản lý sản phẩm.</p>
      <Link href={user.role === 'admin' ? '/admin' : '/seller'} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-black">{user.role === 'admin' ? 'Mở trang quản trị' : 'Mở Seller Studio'}</Link>
    </section></SiteLayout>;
  }

  return <SiteLayout><section className="site-container">
    <p className="text-xs uppercase tracking-[0.2em] text-[#06B6D4]">SELLER PROGRAM</p>
    <h1 className="mt-3 max-w-3xl font-serif text-4xl font-bold sm:text-5xl">Đăng ký trở thành seller</h1>
    <p className="mt-4 max-w-2xl text-[#A1A1AA]">Tài khoản thành viên vẫn dùng email hiện tại. Khi admin duyệt, tài khoản đó được thêm quyền seller và mở Seller Studio; bạn không cần tạo tài khoản thứ hai.</p>
    <SellerApplicationPanel />
  </section></SiteLayout>;
}
