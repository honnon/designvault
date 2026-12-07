'use client';

import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import MobileNav from '@/components/MobileNav';
import { useCart } from '@/context/CartContext';

interface SiteLayoutProps {
  children: React.ReactNode;
  footer?: boolean;
  mobileNav?: boolean;
  flush?: boolean;
  headerVariant?: 'default' | 'auth';
  currency?: 'vnd' | 'usd';
  showCurrencyToggle?: boolean;
}

export default function SiteLayout({
  children,
  footer = true,
  mobileNav = true,
  flush = false,
  headerVariant = 'default',
  currency,
  showCurrencyToggle = true,
}: SiteLayoutProps) {
  const router = useRouter();
  const { itemCount } = useCart();

  return (
    <div className="relative min-h-screen bg-[var(--dv-background)] text-[#FAFAFA]">
      <Header variant={headerVariant} currency={currency} showCurrencyToggle={showCurrencyToggle} />
      <div className={flush ? '' : 'site-page'}>{children}</div>
      {footer && <Footer />}
      {mobileNav && headerVariant !== 'auth' && (
        <MobileNav
          onSearchClick={() => router.push('/search')}
          onCategoryClick={() => document.querySelector<HTMLButtonElement>('[data-site-menu-trigger]')?.click()}
          cartCount={itemCount}
        />
      )}
    </div>
  );
}
