'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

interface MobileNavProps {
  cartCount?: number;
}

export default function MobileNav({ cartCount = 0 }: MobileNavProps) {
  const pathname = usePathname();
  const { user } = useAuth();
  const activeTab = pathname === '/cart' ? 'cart' : pathname.startsWith('/categories') ? 'category' : pathname === '/search' ? 'search' : pathname.startsWith('/account') || pathname.startsWith('/login') ? 'account' : null;

  return (
    <nav aria-label="Điều hướng nhanh" className="dv-mobile-nav md:hidden fixed bottom-0 left-0 right-0 z-[150] bg-black/80 backdrop-blur-xl border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
      <div className="flex flex-row justify-around py-2">
        <Link
          href="/search"
          aria-current={activeTab === 'search' ? 'page' : undefined}
          className={`flex min-h-12 min-w-16 flex-1 touch-manipulation flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'search' ? 'text-[#A5B4FC]' : 'text-[#8E8E93] hover:text-white'}`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <span className="text-[10px] uppercase tracking-wider font-medium">Tìm Kiếm</span>
        </Link>

        <Link
          href="/categories"
          aria-current={activeTab === 'category' ? 'page' : undefined}
          className={`flex min-h-12 min-w-16 flex-1 touch-manipulation flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'category' ? 'text-[#A5B4FC]' : 'text-[#8E8E93] hover:text-white'}`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7"></rect>
            <rect x="14" y="3" width="7" height="7"></rect>
            <rect x="14" y="14" width="7" height="7"></rect>
            <rect x="3" y="14" width="7" height="7"></rect>
          </svg>
          <span className="text-[10px] uppercase tracking-wider font-medium">Danh Mục</span>
        </Link>

        <Link
          href="/cart"
          aria-current={activeTab === 'cart' ? 'page' : undefined}
          aria-label={`Giỏ hàng${cartCount > 0 ? `, ${cartCount} sản phẩm` : ''}`}
          className={`relative flex min-h-12 min-w-16 flex-1 touch-manipulation flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'cart' ? 'text-[#A5B4FC]' : 'text-[#8E8E93] hover:text-white'}`}
        >
          <div className="relative">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-2 bg-[#6366F1] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </div>
          <span aria-hidden="true" className="text-[10px] uppercase tracking-wider font-medium">Giỏ Hàng</span>
        </Link>

        <Link
          href={user ? '/account' : '/login'}
          aria-current={activeTab === 'account' ? 'page' : undefined}
          aria-label={user ? 'Tài khoản' : 'Đăng nhập'}
          className={`flex min-h-12 min-w-16 flex-1 touch-manipulation flex-col items-center justify-center gap-1 transition-colors ${activeTab === 'account' ? 'text-[#A5B4FC]' : 'text-[#8E8E93] hover:text-white'}`}
        >
          <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-1.5a7 7 0 0 1 14 0V21" /></svg>
          <span className="text-[10px] uppercase tracking-wider font-medium">{user ? 'Tài khoản' : 'Đăng nhập'}</span>
        </Link>
      </div>
    </nav>
  );
}
