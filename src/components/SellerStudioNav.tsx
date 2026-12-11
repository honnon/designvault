'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/seller', label: 'Tổng quan', exact: true },
  { href: '/seller/products', label: 'Sản phẩm' },
  { href: '/seller/sales', label: 'Đơn bán & doanh thu' },
  { href: '/seller/profile', label: 'Hồ sơ cửa hàng' },
  { href: '/seller/payouts', label: 'Chi trả' },
];

export default function SellerStudioNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Điều hướng Seller Studio" className="mt-7 border-b border-white/10 pb-3 sm:mt-8 sm:overflow-x-auto sm:pb-0 sm:[scrollbar-width:none] sm:[&::-webkit-scrollbar]:hidden">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:min-w-max sm:snap-x sm:gap-1">
        {links.map((link) => {
          const active = link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 min-w-0 items-center justify-center rounded-xl border px-2 py-2 text-center text-xs font-medium leading-4 transition-colors sm:min-h-12 sm:shrink-0 sm:snap-start sm:whitespace-nowrap sm:rounded-none sm:border-x-0 sm:border-t-0 sm:border-b-2 sm:px-4 sm:py-3 sm:text-sm ${active ? 'border-[#D4A373]/45 bg-[#D4A373]/10 text-white sm:border-[#D4A373] sm:bg-transparent' : 'border-white/10 text-[#A1A1AA] hover:border-white/20 hover:text-white sm:border-transparent'}`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
