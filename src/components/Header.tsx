'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import FullMenu from './FullMenu';
import DesktopCategoryDropdown from './DesktopCategoryDropdown';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useCurrency } from '@/context/CurrencyContext';

interface HeaderProps {
  onMenuOpen?: () => void;
  variant?: 'default' | 'auth';
  currency?: 'vnd' | 'usd';
  onCurrencyToggle?: () => void;
  showCurrencyToggle?: boolean;
}

export default function Header({ onMenuOpen, variant = 'default', currency: currencyOverride, onCurrencyToggle, showCurrencyToggle = true }: HeaderProps) {
  const { itemCount } = useCart();
  const { user } = useAuth();
  const { currency: contextCurrency, toggleCurrency } = useCurrency();
  const currency = currencyOverride ?? contextCurrency;
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');
  const isAuthHeader = variant === 'auth';
  const closeMenu = useCallback(() => setMobileMenuOpen(false), []);

  const toggleMenu = () => {
    setMobileMenuOpen((open) => !open);
    onMenuOpen?.();
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 80);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`${mobileMenuOpen ? 'z-[250]' : 'z-[100]'} w-full transition-all duration-500 ${
        scrolled
          ? 'fixed top-3 left-0 right-0 mx-auto max-w-6xl rounded-2xl border border-white/10 bg-[#121215]/90 px-4 py-2.5 backdrop-blur-xl sm:px-6'
          : 'absolute top-0 left-0 w-full px-4 py-4 sm:px-8 sm:py-5'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <Link href="/" aria-label="DESIGNVAULT — Trang chủ" className={`shrink-0 font-serif font-bold tracking-wider text-white transition-all duration-500 ${scrolled ? 'text-[14px] min-[360px]:text-lg sm:text-xl' : 'text-[15px] min-[360px]:text-xl sm:text-2xl'}`}>
          DESIGNVAULT
        </Link>

        {!isAuthHeader && (
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-1 xl:flex">
            <Link href="/explore" className="group relative whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium tracking-wider text-[#C4C4CC] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]">
              KHÁM PHÁ
              <span className="absolute bottom-1 left-3 h-px w-0 bg-white transition-all duration-300 group-hover:w-[calc(100%-1.5rem)]" />
            </Link>
            <DesktopCategoryDropdown />
            <Link href="/explore?sort=trending" className="group relative whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium tracking-wider text-[#C4C4CC] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]">
              BỘ SƯU TẬP
              <span className="absolute bottom-1 left-3 h-px w-0 bg-white transition-all duration-300 group-hover:w-[calc(100%-1.5rem)]" />
            </Link>
            <Link href="/articles" className="group relative whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium tracking-wider text-[#C4C4CC] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]">
              BÀI VIẾT
              <span className="absolute bottom-1 left-3 h-px w-0 bg-white transition-all duration-300 group-hover:w-[calc(100%-1.5rem)]" />
            </Link>
          </nav>
        )}

        {!isAuthHeader && (
          <div className="hidden items-center gap-1 xl:flex">
            {showCurrencyToggle && <button
              type="button"
              onClick={onCurrencyToggle ?? toggleCurrency}
              aria-label={`Đổi đơn vị tiền tệ, hiện tại ${currency.toUpperCase()}`}
              className="inline-flex min-h-10 items-center rounded-full border border-white/15 px-2.5 text-[10px] font-mono uppercase text-white transition-colors hover:border-white/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]"
            >
              {currency}
            </button>}
            <Link href="/search" aria-label="Tìm kiếm" title="Tìm kiếm" className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-[#C4C4CC] hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
            </Link>
            <Link href={user ? '/account/wishlist' : '/login?returnTo=%2Faccount%2Fwishlist'} aria-label="Yêu thích" title="Yêu thích" className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-[#C4C4CC] hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>
            </Link>
            <Link href={user ? '/account' : '/login'} aria-label={user ? 'Tài khoản' : 'Đăng nhập'} title={user ? 'Tài khoản' : 'Đăng nhập'} className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-[#C4C4CC] hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-1.5a7 7 0 0 1 14 0V21" /></svg>
            </Link>
            <Link href="/cart" aria-label={`Giỏ hàng${itemCount > 0 ? `, ${itemCount} sản phẩm` : ''}`} title="Giỏ hàng" className="relative inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-[#C4C4CC] hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
              <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 8H6" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>
              {itemCount > 0 && <span className="absolute right-0 top-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#6366F1] px-1 text-[9px] text-white">{itemCount}</span>}
            </Link>
            <Link href="/pricing" className="inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-full bg-white px-3 text-[10px] font-semibold tracking-wide text-black transition-colors hover:bg-[#C7D2FE] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white xl:px-4 xl:text-xs">
              NÂNG CẤP PRO
            </Link>
          </div>
        )}

        {!isAuthHeader && (
          <div className="flex items-center gap-1 xl:hidden">
            <Link href={user ? '/account' : '/login'} aria-label={user ? 'Tài khoản' : 'Đăng nhập'} title={user ? 'Tài khoản' : 'Đăng nhập'} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[#C4C4CC] transition-colors hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
              {user?.avatar && failedAvatarUrl !== user.avatar ? <Image src={user.avatar} alt="" width={30} height={30} onError={() => setFailedAvatarUrl(user.avatar ?? '')} className="h-[30px] w-[30px] rounded-full object-cover" /> : <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-1.5a7 7 0 0 1 14 0V21" /></svg>}
            </Link>
            <Link href="/search" aria-label="Tìm kiếm" className="hidden min-h-11 min-w-11 items-center justify-center rounded-lg text-sm text-[#8E8E93] hover:text-white md:inline-flex">
              <span aria-hidden="true">⌕</span>
            </Link>
            <Link href="/cart" aria-label={`Giỏ hàng${itemCount > 0 ? `, ${itemCount} sản phẩm` : ''}`} title="Giỏ hàng" className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[#C4C4CC] hover:bg-white/5 hover:text-white">
              <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 8H6" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>
              {itemCount > 0 && <span className="absolute right-0 top-0 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#6366F1] px-1 text-[10px] text-white">{itemCount}</span>}
            </Link>
            <button
              type="button"
              data-site-menu-trigger
              aria-label={mobileMenuOpen ? 'Đóng danh mục' : 'Mở danh mục'}
              aria-expanded={mobileMenuOpen}
              aria-controls="site-navigation-menu"
              className="relative min-h-11 min-w-11 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6366F1]"
              onClick={toggleMenu}
            >
              <span className={`absolute block h-0.5 w-6 transform bg-white transition duration-300 ease-in-out ${mobileMenuOpen ? 'translate-y-1.5 rotate-45' : '-translate-y-1'}`} />
              <span className={`absolute block h-0.5 w-6 bg-white transition duration-300 ease-in-out ${mobileMenuOpen ? 'opacity-0' : 'opacity-100'}`} />
              <span className={`absolute block h-0.5 w-6 transform bg-white transition duration-300 ease-in-out ${mobileMenuOpen ? '-translate-y-1.5 -rotate-45' : 'translate-y-1'}`} />
            </button>
          </div>
        )}
      </div>
      {!isAuthHeader && <FullMenu isOpen={mobileMenuOpen} onClose={closeMenu} />}
    </header>
  );
}
