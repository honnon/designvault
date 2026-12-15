'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const isAccountArea = pathname === '/account' || pathname.startsWith('/account/');
  const adminInAccountArea = !isLoading && user?.role === 'admin' && isAccountArea;

  useEffect(() => {
    if (!isLoading && !user) router.replace(`/login?returnTo=${encodeURIComponent(pathname)}`);
    else if (adminInAccountArea) router.replace('/admin');
  }, [adminInAccountArea, isLoading, pathname, router, user]);

  if (isLoading || !user || adminInAccountArea) {
    return <main className="flex min-h-screen items-center justify-center bg-[#08080A] text-[#8E8E93]">{adminInAccountArea ? 'Đang chuyển đến khu vực quản trị...' : 'Đang kiểm tra phiên đăng nhập...'}</main>;
  }
  return <>{children}</>;
}
