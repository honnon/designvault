'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './SellerStudioNav.module.css';

const links = [
  { href: '/seller', label: 'Tổng quan', exact: true },
  { href: '/seller/products', label: 'Sản phẩm' },
  { href: '/seller/sales', label: 'Đơn bán' },
  { href: '/seller/profile', label: 'Hồ sơ' },
  { href: '/seller/payouts', label: 'Chi trả' },
];

export default function SellerStudioNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Seller Studio" className={styles.nav}>
      <div className={styles.track}>
        {links.map((link) => {
          const active = link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link key={link.href} href={link.href} aria-current={active ? 'page' : undefined} className={`${styles.link} ${active ? styles.active : ''}`}>
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
