'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useCurrency } from '@/context/CurrencyContext';
import type { CatalogNavigationCategory, CatalogNavigationResponse } from '@/types/catalog-navigation';
import styles from './Header.module.css';

interface HeaderProps {
  onMenuOpen?: () => void;
  variant?: 'default' | 'auth';
  currency?: 'vnd' | 'usd';
  onCurrencyToggle?: () => void;
  showCurrencyToggle?: boolean;
}

const MORE_LINKS = [
  { label: 'Khám phá xu hướng', href: '/explore?sort=trending' },
  { label: 'Bộ sưu tập tuyển chọn', href: '/collections' },
  { label: 'Bài viết & Hướng dẫn', href: '/articles' },
];

export default function Header(props: HeaderProps) {
  return <Suspense fallback={<HeaderFallback variant={props.variant ?? 'default'} />}><InteractiveHeader {...props} /></Suspense>;
}

function HeaderFallback({ variant }: { variant: 'default' | 'auth' }) {
  return (
    <header className={`${styles.header} ${variant === 'auth' ? styles.authHeader : ''}`}>
      <div className={styles.brandRow}>
        <Link href="/" aria-label="DESIGNVAULT — Trang chủ" className={styles.logo}>DESIGNVAULT</Link>
      </div>
      {variant !== 'auth' && <div className={styles.categoryRow} />}
    </header>
  );
}

function InteractiveHeader({ onMenuOpen, variant = 'default', currency: currencyOverride, onCurrencyToggle, showCurrencyToggle = true }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { itemCount } = useCart();
  const { user } = useAuth();
  const { currency: contextCurrency, toggleCurrency: toggleContextCurrency } = useCurrency();
  const currency = currencyOverride ?? contextCurrency;
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [searchDraft, setSearchDraft] = useState({ query: '', value: '' });
  const [categories, setCategories] = useState<CatalogNavigationCategory[]>([]);
  const [freeProductCount, setFreeProductCount] = useState(0);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');
  const menuRootRef = useRef<HTMLElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const isAuthHeader = variant === 'auth';

  const query = searchParams.get('q') ?? searchParams.get('query') ?? '';
  const search = searchDraft.query === query ? searchDraft.value : query;
  const selectedCategory = searchParams.get('category') ?? '';
  const selectedSubcategory = searchParams.get('sub') ?? '';
  const isFreeSelected = searchParams.get('filter') === 'free' || searchParams.get('free') === 'true';
  const routeCategory = pathname.startsWith('/categories/') ? pathname.split('/')[2] : '';

  const activeCategorySlug = selectedCategory || routeCategory;
  const activeCategory = useMemo(
    () => categories.find((category) => category.slug === activeCategorySlug || category.label === activeCategorySlug),
    [activeCategorySlug, categories],
  );
  const activeSubcategory = activeCategory?.subcategories.find((item) => item.slug === selectedSubcategory);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
    setMobileAccordion(null);
  }, []);

  useEffect(() => {
    if (isAuthHeader) return;
    const controller = new AbortController();
    fetch('/api/catalog/navigation', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error('Catalog navigation unavailable');
        return response.json() as Promise<CatalogNavigationResponse>;
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setCategories(Array.isArray(data.categories) ? data.categories : []);
        setFreeProductCount(Number(data.freeProductCount) || 0);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setCategories([]);
          setFreeProductCount(0);
        }
      });
    return () => controller.abort();
  }, [isAuthHeader]);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 80);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!openMenu && !mobileMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (openMenu && !menuRootRef.current?.contains(event.target)) setOpenMenu(null);
      if (mobileMenuOpen && !drawerRef.current?.contains(event.target) && !mobileTriggerRef.current?.contains(event.target)) closeMobileMenu();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpenMenu(null);
      if (mobileMenuOpen) {
        closeMobileMenu();
        mobileTriggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [closeMobileMenu, mobileMenuOpen, openMenu]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [mobileMenuOpen]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = search.trim();
    closeMobileMenu();
    router.push(term ? `/explore?q=${encodeURIComponent(term)}` : '/explore');
  }

  function toggleMobileMenu() {
    setMobileMenuOpen((open) => !open);
    onMenuOpen?.();
  }

  function toggleCurrency() {
    (onCurrencyToggle ?? toggleContextCurrency)();
  }

  if (isAuthHeader) {
    return (
      <header className={`${styles.header} ${styles.authHeader}`}>
        <div className={styles.brandRow}>
          <Link href="/" aria-label="DESIGNVAULT — Trang chủ" className={styles.logo}>DESIGNVAULT</Link>
        </div>
      </header>
    );
  }

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ''} ${mobileMenuOpen ? styles.menuOpen : ''}`}>
      <div className={styles.brandRow}>
        <button
          ref={mobileTriggerRef}
          type="button"
          className={styles.mobileMenuButton}
          aria-label={mobileMenuOpen ? 'Đóng danh mục' : 'Mở danh mục'}
          aria-expanded={mobileMenuOpen}
          aria-controls="site-navigation-menu"
          onClick={toggleMobileMenu}
        >
          <MenuIcon open={mobileMenuOpen} />
        </button>

        <Link href="/" aria-label="DESIGNVAULT — Trang chủ" className={styles.logo}>DESIGNVAULT</Link>

        <form className={styles.desktopSearch} role="search" onSubmit={submitSearch}>
          <SearchIcon />
          <input aria-label="Tìm kiếm tài nguyên" value={search} onChange={(event) => setSearchDraft({ query, value: event.target.value })} placeholder="Tìm kiếm icon, vector, font, mockup..." />
        </form>

        <div className={styles.utilities}>
          {showCurrencyToggle && <button type="button" onClick={toggleCurrency} aria-label={`Đổi đơn vị tiền tệ, hiện tại ${currency.toUpperCase()}`} className={styles.currencyButton}>{currency.toUpperCase()}<span aria-hidden="true">⌄</span></button>}
          <Link href={user ? '/account/wishlist' : '/login?returnTo=%2Faccount%2Fwishlist'} aria-label="Yêu thích" title="Yêu thích" className={styles.iconButton}><HeartIcon /></Link>
          <Link href="/cart" aria-label={`Giỏ hàng${itemCount > 0 ? `, ${itemCount} sản phẩm` : ''}`} title="Giỏ hàng" className={`${styles.iconButton} ${styles.cartButton}`}><CartIcon />{itemCount > 0 && <span className={styles.cartBadge}>{itemCount}</span>}</Link>
          <Link href={user ? '/account' : '/login'} aria-label={user ? 'Tài khoản' : 'Đăng nhập'} title={user ? 'Tài khoản' : 'Đăng nhập'} className={`${styles.iconButton} ${styles.accountButton}`}>
            {user?.avatar && failedAvatarUrl !== user.avatar ? <Image src={user.avatar} alt="" width={28} height={28} onError={() => setFailedAvatarUrl(user.avatar ?? '')} className={styles.avatar} /> : <UserIcon />}
          </Link>
          <Link href="/pricing" className={styles.proButton}>NÂNG CẤP PRO <span aria-hidden="true">↗</span></Link>
        </div>
      </div>

      <nav className={styles.categoryRow} aria-label="Danh mục tài nguyên" ref={menuRootRef}>
        <div className={styles.categoryContainer}>
          {categories.length === 0 && <Link href="/categories" className={styles.fallbackCategory}>Tất cả danh mục <span aria-hidden="true">↗</span></Link>}
          {categories.map((category, index) => {
            const hasChildren = category.subcategories.length > 0;
            const isOpen = openMenu === category.id;
            const isActive = activeCategory?.id === category.id;
            return (
              <div
                key={category.id}
                className={styles.categoryItem}
                onMouseEnter={() => hasChildren && setOpenMenu(category.id)}
                onMouseLeave={() => setOpenMenu((current) => current === category.id ? null : current)}
                onFocus={() => hasChildren && setOpenMenu(category.id)}
              >
                <div className={`${styles.categoryAction} ${isActive ? styles.categoryActive : ''}`}>
                  <Link href={category.href} onClick={() => setOpenMenu(null)} className={styles.categoryLink} aria-current={isActive && !activeSubcategory ? 'page' : undefined}>
                    <span>{category.label}</span>
                  </Link>
                  {hasChildren && <button type="button" className={styles.chevronButton} aria-label={`${isOpen ? 'Thu gọn' : 'Mở'} ${category.label}`} aria-expanded={isOpen} aria-controls={`site-category-${category.id}`} onClick={() => setOpenMenu((current) => current === category.id ? null : category.id)}><ChevronIcon open={isOpen} /></button>}
                </div>
                {hasChildren && isOpen && (
                  <div className={`${styles.dropdownWrap} ${index >= categories.length - 1 ? styles.dropdownRight : ''}`}>
                    <div id={`site-category-${category.id}`} className={styles.dropdown} role="menu" aria-label={`${category.label} — danh mục con`}>
                      <Link role="menuitem" href={category.href} onClick={() => setOpenMenu(null)} className={`${styles.dropdownItem} ${styles.viewAllItem}`}>Tất cả {category.label}</Link>
                      {category.subcategories.map((subcategory) => <Link key={subcategory.slug} role="menuitem" href={subcategory.href} onClick={() => setOpenMenu(null)} className={styles.dropdownItem} aria-current={activeSubcategory?.slug === subcategory.slug ? 'page' : undefined}>{subcategory.label}</Link>)}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {freeProductCount > 0 && <Link href="/explore?filter=free" className={`${styles.categoryAction} ${styles.freeCategory} ${isFreeSelected ? styles.categoryActive : ''}`} aria-current={isFreeSelected ? 'page' : undefined}><span className={styles.freeDot} />Tài nguyên miễn phí</Link>}

          {user && user.role !== 'admin' && <Link href={user.role === 'seller' ? '/seller' : '/seller/apply'} className={`${styles.categoryAction} ${styles.sellerNavLink}`}>
            {user.role === 'seller' ? 'Seller Studio' : 'Bán cùng DesignVault'}<span aria-hidden="true">↗</span>
          </Link>}

          <div className={`${styles.categoryItem} ${styles.moreItem}`} onMouseEnter={() => setOpenMenu('more')} onMouseLeave={() => setOpenMenu((current) => current === 'more' ? null : current)} onFocus={() => setOpenMenu('more')}>
            <button type="button" className={styles.moreButton} aria-expanded={openMenu === 'more'} aria-haspopup="menu" aria-controls="site-more-menu" onClick={() => setOpenMenu((current) => current === 'more' ? null : 'more')}>
              Mở rộng<ChevronIcon open={openMenu === 'more'} />
            </button>
            {openMenu === 'more' && <div className={`${styles.dropdownWrap} ${styles.dropdownRight}`}><div id="site-more-menu" className={styles.dropdown} role="menu" aria-label="Các trang khác">{MORE_LINKS.map((item) => <Link role="menuitem" key={item.href} href={item.href} onClick={() => setOpenMenu(null)} className={styles.dropdownItem}>{item.label}<span aria-hidden="true">↗</span></Link>)}</div></div>}
          </div>
        </div>
      </nav>

      {mobileMenuOpen && <button type="button" className={styles.drawerBackdrop} aria-label="Đóng menu danh mục" onClick={closeMobileMenu} />}
      <aside ref={drawerRef} id="site-navigation-menu" className={`${styles.mobileDrawer} ${mobileMenuOpen ? styles.mobileDrawerOpen : ''}`} aria-hidden={!mobileMenuOpen}>
        <div className={styles.drawerHeader}>
          <span className={styles.drawerLogo}>DESIGNVAULT</span>
          <button type="button" className={styles.drawerClose} onClick={closeMobileMenu} aria-label="Đóng menu"><MenuIcon open /></button>
        </div>
        <form className={styles.mobileSearch} role="search" onSubmit={submitSearch}>
          <SearchIcon />
          <input aria-label="Tìm kiếm tài nguyên" value={search} onChange={(event) => setSearchDraft({ query, value: event.target.value })} placeholder="Tìm kiếm tài nguyên..." />
        </form>
        <p className={styles.drawerEyebrow}>DANH MỤC TÀI NGUYÊN</p>
        <div className={styles.mobileCategories}>
          {categories.length === 0 ? <Link href="/categories" onClick={closeMobileMenu} className={styles.mobileCategoryLink}>Tất cả danh mục <span>↗</span></Link> : categories.map((category) => {
            const expanded = mobileAccordion === category.id;
            const hasChildren = category.subcategories.length > 0;
            const isActive = activeCategory?.id === category.id;
            return (
              <div key={category.id} className={styles.mobileCategory}>
                <div className={styles.mobileCategoryRow}>
                  <Link href={category.href} onClick={closeMobileMenu} className={`${styles.mobileCategoryLink} ${isActive ? styles.mobileCategoryActive : ''}`}>{category.label}</Link>
                  {hasChildren && <button type="button" className={styles.accordionToggle} aria-label={`${expanded ? 'Thu gọn' : 'Mở rộng'} ${category.label}`} aria-expanded={expanded} aria-controls={`mobile-category-${category.id}`} onClick={() => setMobileAccordion((current) => current === category.id ? null : category.id)}><ChevronIcon open={expanded} /></button>}
                </div>
                {hasChildren && expanded && <div id={`mobile-category-${category.id}`} className={styles.mobileSubcategories}><Link href={category.href} onClick={closeMobileMenu}>Tất cả {category.label}</Link>{category.subcategories.map((subcategory) => <Link key={subcategory.slug} href={subcategory.href} onClick={closeMobileMenu}>{subcategory.label}</Link>)}</div>}
              </div>
            );
          })}
          {freeProductCount > 0 && <Link href="/explore?filter=free" onClick={closeMobileMenu} className={`${styles.mobileFree} ${isFreeSelected ? styles.mobileCategoryActive : ''}`}><span className={styles.freeDot} />Tài nguyên miễn phí</Link>}
          {user && user.role !== 'admin' && <Link href={user.role === 'seller' ? '/seller' : '/seller/apply'} onClick={closeMobileMenu} className={styles.mobileSellerLink}>{user.role === 'seller' ? 'Mở Seller Studio' : 'Đăng ký bán tài nguyên'}<span aria-hidden="true">↗</span></Link>}
        </div>
        <div className={styles.drawerFooter}>
          <div className={styles.drawerUtilities}>
            {showCurrencyToggle && <button type="button" onClick={toggleCurrency} className={styles.drawerCurrency}>{currency.toUpperCase()}<span aria-hidden="true">⌄</span></button>}
            <Link href="/pricing" onClick={closeMobileMenu} className={styles.drawerPro}>NÂNG CẤP PRO <span aria-hidden="true">↗</span></Link>
          </div>
          {MORE_LINKS.map((item) => <Link key={item.href} href={item.href} onClick={closeMobileMenu}>{item.label}<span aria-hidden="true">↗</span></Link>)}
        </div>
      </aside>
    </header>
  );
}

function SearchIcon() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>;
}

function ChevronIcon({ open }: { open: boolean }) {
  return <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`}><path d="m6 9 6 6 6-6" /></svg>;
}

function MenuIcon({ open }: { open: boolean }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{open ? <path d="m6 6 12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>;
}

function HeartIcon() {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>;
}

function CartIcon() {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 8H6" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>;
}

function UserIcon() {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-1.5a7 7 0 0 1 14 0V21" /></svg>;
}
