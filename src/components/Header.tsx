'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import ThemeToggle from '@/components/ThemeToggle';
import CommandSearchButton from '@/components/CommandSearchButton';
import type { CatalogNavigationCategory, CatalogNavigationResponse } from '@/types/catalog-navigation';
import type { Product } from '@/types';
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

type SearchSuggestion = Pick<Product, 'id' | 'title' | 'category'> & { creatorName: string };

export default function Header(props: HeaderProps) {
  return <Suspense fallback={<HeaderFallback variant={props.variant ?? 'default'} />}><InteractiveHeader {...props} /></Suspense>;
}

function HeaderFallback({ variant }: { variant: 'default' | 'auth' }) {
  return (
    <header className={`${styles.header} ${variant === 'auth' ? styles.authHeader : ''}`}>
      <div className={styles.brandRow}>
        <Link href="/" aria-label="DESIGNVAULT — Trang chủ" className={styles.logo}>DESIGNVAULT</Link>
        {variant === 'auth' && <ThemeToggle className={styles.authTheme} />}
      </div>
      {variant !== 'auth' && <div className={styles.categoryRow} />}
    </header>
  );
}

function InteractiveHeader({ onMenuOpen, variant = 'default' }: HeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { itemCount } = useCart();
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileAccordion, setMobileAccordion] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [searchDraft, setSearchDraft] = useState({ query: '', value: '' });
  const [searchSuggestions, setSearchSuggestions] = useState<SearchSuggestion[]>([]);
  const [searchSuggestionsLoading, setSearchSuggestionsLoading] = useState(false);
  const [searchSuggestionsUnavailable, setSearchSuggestionsUnavailable] = useState(false);
  const [activeSearchSuggestion, setActiveSearchSuggestion] = useState(0);
  const [searchSuggestionDismissed, setSearchSuggestionDismissed] = useState(false);
  const [categories, setCategories] = useState<CatalogNavigationCategory[]>([]);
  const [categoriesLoaded, setCategoriesLoaded] = useState(false);
  const [freeProductCount, setFreeProductCount] = useState(0);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [loggingOut, setLoggingOut] = useState(false);
  const menuRootRef = useRef<HTMLElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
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
  const openSearch = useCallback(() => {
    closeMobileMenu();
    setOpenMenu(null);
    setSearchOpen(true);
  }, [closeMobileMenu]);

  useEffect(() => {
    if (!searchOpen) return;
    searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen || search.trim().length < 2 || searchSuggestionDismissed) return;

    const controller = new AbortController();
    const term = search.trim();
    const timer = window.setTimeout(() => {
      setSearchSuggestionsLoading(true);
      fetch(`/api/products?q=${encodeURIComponent(term)}&limit=4`, { signal: controller.signal })
        .then(async (response) => {
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error('Search suggestions are unavailable.');
          const products = Array.isArray(data.products) ? data.products as Product[] : [];
          setSearchSuggestions(products.slice(0, 4).map((product) => ({
            id: product.id,
            title: product.title,
            category: product.category,
            creatorName: product.creator?.name ?? 'DesignVault',
          })));
        })
        .catch((error: unknown) => {
          if (error instanceof Error && error.name === 'AbortError') return;
          if (!controller.signal.aborted) {
            setSearchSuggestions([]);
            setSearchSuggestionsUnavailable(true);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearchSuggestionsLoading(false);
        });
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search, searchOpen, searchSuggestionDismissed]);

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
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoaded(true);
      });
    return () => controller.abort();
  }, [isAuthHeader]);

  // Lucian UX/UI Prompt #212 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#212
  useEffect(() => {
    if (isAuthHeader) return;
    let last = window.scrollY;
    let accumulated = 0;
    const handleScroll = () => {
      const position = window.scrollY;
      const delta = position - last;
      last = position;
      accumulated = (delta > 0) === (accumulated > 0) ? accumulated + delta : delta;
      setScrolled(position > 20);
      if (position < 60 || mobileMenuOpen || openMenu || searchOpen) setHeaderHidden(false);
      else if (accumulated > 8) setHeaderHidden(true);
      else if (accumulated < -6) setHeaderHidden(false);
      const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      progressRef.current?.style.setProperty('--read-progress', String(Math.min(1, Math.max(0, position / scrollable))));
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isAuthHeader, mobileMenuOpen, openMenu, searchOpen]);

  useEffect(() => {
    if (!openMenu && !mobileMenuOpen && !searchOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (openMenu && openMenu !== 'account' && !menuRootRef.current?.contains(event.target)) setOpenMenu(null);
      if (openMenu === 'account' && !accountMenuRef.current?.contains(event.target)) setOpenMenu(null);
      if (mobileMenuOpen && !drawerRef.current?.contains(event.target) && !mobileTriggerRef.current?.contains(event.target)) closeMobileMenu();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpenMenu(null);
      setSearchOpen(false);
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
  }, [closeMobileMenu, mobileMenuOpen, openMenu, searchOpen]);

  useEffect(() => {
    if (!mobileMenuOpen && !searchOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, [mobileMenuOpen, searchOpen]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = search.trim();
    closeMobileMenu();
    setSearchOpen(false);
    router.push(term ? `/explore?q=${encodeURIComponent(term)}` : '/explore');
  }

  function chooseSearchSuggestion(suggestion: SearchSuggestion) {
    setSearchDraft({ query, value: suggestion.title });
    setSearchSuggestions([]);
    setActiveSearchSuggestion(0);
    setSearchSuggestionDismissed(true);
    searchInputRef.current?.focus();
  }

  function handleSearchKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    const hasSuggestions = searchSuggestions.length > 0;
    if (event.key === 'ArrowDown' && hasSuggestions) {
      event.preventDefault();
      setActiveSearchSuggestion((index) => (index + 1) % searchSuggestions.length);
    } else if (event.key === 'ArrowUp' && hasSuggestions) {
      event.preventDefault();
      setActiveSearchSuggestion((index) => (index - 1 + searchSuggestions.length) % searchSuggestions.length);
    } else if (event.key === 'Enter' && hasSuggestions) {
      event.preventDefault();
      chooseSearchSuggestion(searchSuggestions[activeSearchSuggestion] ?? searchSuggestions[0]);
    } else if (event.key === 'Escape' && hasSuggestions) {
      event.preventDefault();
      event.stopPropagation();
      setSearchSuggestions([]);
      setSearchSuggestionDismissed(true);
    }
  }

  function highlightSearchMatch(value: string) {
    const term = search.trim();
    if (!term) return value;
    const start = value.toLocaleLowerCase('vi').indexOf(term.toLocaleLowerCase('vi'));
    if (start < 0) return value;
    return <>{value.slice(0, start)}<mark>{value.slice(start, start + term.length)}</mark>{value.slice(start + term.length)}</>;
  }

  function focusAccountMenuItem(index: number) {
    window.requestAnimationFrame(() => {
      const items = accountMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]');
      if (!items?.length) return;
      const boundedIndex = Math.max(0, Math.min(index, items.length - 1));
      items[boundedIndex]?.focus({ preventScroll: true });
    });
  }

  function handleAccountTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpenMenu('account');
      focusAccountMenuItem(event.key === 'ArrowDown' ? 0 : Number.MAX_SAFE_INTEGER);
    } else if (event.key === 'Escape' && openMenu === 'account') {
      event.preventDefault();
      setOpenMenu(null);
    }
  }

  function handleAccountMenuKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setOpenMenu(null);
      accountTriggerRef.current?.focus({ preventScroll: true });
      return;
    }
    if (event.key === 'Tab') {
      setOpenMenu(null);
      return;
    }
    const items = Array.from(accountMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    if (!items.length) return;
    const current = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const next = event.key === 'Home' ? 0
        : event.key === 'End' ? items.length - 1
          : (current + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next]?.focus({ preventScroll: true });
    }
  }

  function toggleMobileMenu() {
    setMobileMenuOpen((open) => !open);
    onMenuOpen?.();
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError('');
    try {
      await logout();
      setOpenMenu(null);
      closeMobileMenu();
      router.replace('/login');
      router.refresh();
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Không thể đăng xuất. Vui lòng thử lại.');
    } finally {
      setLoggingOut(false);
    }
  }

  if (isAuthHeader) {
    return (
      <header className={`${styles.header} ${styles.authHeader}`}>
        <div className={styles.brandRow}>
          <Link href="/" aria-label="DESIGNVAULT — Trang chủ" className={styles.logo}>DESIGNVAULT</Link>
          <ThemeToggle className={styles.authTheme} />
        </div>
      </header>
    );
  }

  return (
    <header className={`${styles.header} ${scrolled ? styles.scrolled : ''} ${headerHidden && !mobileMenuOpen && !openMenu && !searchOpen ? styles.headerHidden : ''} ${mobileMenuOpen || searchOpen ? styles.menuOpen : ''}`}>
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

        <CommandSearchButton className={styles.desktopSearch} onActivate={openSearch} />

        <div className={styles.utilities}>
          <ThemeToggle className={styles.themeDesktop} />
          <button type="button" aria-label="Tìm kiếm tài nguyên" title="Tìm kiếm" onClick={openSearch} className={`${styles.iconButton} ${styles.mobileSearchTrigger}`}><SearchIcon /></button>
          <Link href={user ? '/account/wishlist' : '/login?returnTo=%2Faccount%2Fwishlist'} aria-label="Yêu thích" title="Yêu thích" className={styles.iconButton}><HeartIcon /></Link>
          <Link href="/cart" aria-label={`Giỏ hàng${itemCount > 0 ? `, ${itemCount} sản phẩm` : ''}`} title="Giỏ hàng" className={`${styles.iconButton} ${styles.cartButton}`}><CartIcon />{itemCount > 0 && <span className={styles.cartBadge}>{itemCount}</span>}</Link>
          {user ? <div ref={accountMenuRef} className={styles.accountMenuRoot}>
            <button ref={accountTriggerRef} type="button" aria-label="Mở menu tài khoản" title="Tài khoản" aria-haspopup="menu" aria-expanded={openMenu === 'account'} aria-controls="site-account-menu" onKeyDown={handleAccountTriggerKeyDown} onClick={() => setOpenMenu((current) => current === 'account' ? null : 'account')} className={`${styles.iconButton} ${styles.accountButton}`}>
              {user.avatar && failedAvatarUrl !== user.avatar ? <Image src={user.avatar} alt="" width={28} height={28} onError={() => setFailedAvatarUrl(user.avatar ?? '')} className={styles.avatar} /> : <UserIcon />}
            </button>
            {openMenu === 'account' && <div id="site-account-menu" role="menu" aria-label="Menu tài khoản" onKeyDown={handleAccountMenuKeyDown} className={styles.accountDropdown}>
              <div role="presentation" className={styles.accountMenuHeading}>
                <span className={styles.accountPresence} aria-hidden="true" />
                <span className={styles.accountName}>{user.name || user.email.split('@')[0]}</span>
                <span className={styles.accountIdentity}>{user.email}</span>
                <span className={styles.accountRole}>{user.role === 'admin' ? 'Quản trị viên' : user.role === 'seller' ? 'Nhà sáng tạo' : 'Thành viên'}</span>
              </div>
              <Link role="menuitem" tabIndex={-1} href="/account" onClick={() => setOpenMenu(null)} className={styles.accountMenuItem}>Hồ sơ của tôi <span aria-hidden="true">↗</span></Link>
              {user.role === 'admin' && <Link role="menuitem" tabIndex={-1} href="/admin" onClick={() => setOpenMenu(null)} className={styles.accountMenuItem}>Trang quản trị <span aria-hidden="true">↗</span></Link>}
              {user.role === 'seller' && <Link role="menuitem" tabIndex={-1} href="/seller" onClick={() => setOpenMenu(null)} className={styles.accountMenuItem}>Seller Studio <span aria-hidden="true">↗</span></Link>}
              {user.role !== 'admin' && user.role !== 'seller' && <Link role="menuitem" tabIndex={-1} href="/seller/apply" onClick={() => setOpenMenu(null)} className={styles.accountMenuItem}>Đăng ký bán cùng DesignVault <span aria-hidden="true">↗</span></Link>}
              <Link role="menuitem" tabIndex={-1} href="/account/orders" onClick={() => setOpenMenu(null)} className={styles.accountMenuItem}>Đơn hàng <span aria-hidden="true">↗</span></Link>
              <Link role="menuitem" tabIndex={-1} href="/account/downloads" onClick={() => setOpenMenu(null)} className={styles.accountMenuItem}>Tài nguyên đã mua <span aria-hidden="true">↗</span></Link>
              <Link role="menuitem" tabIndex={-1} href="/articles" onClick={() => setOpenMenu(null)} className={styles.accountMenuItem}>Hướng dẫn & trợ giúp <span aria-hidden="true">↗</span></Link>
              <button type="button" role="menuitem" tabIndex={-1} onClick={() => void handleLogout()} disabled={loggingOut} className={`${styles.accountMenuItem} ${styles.logoutItem}`}>{loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'} <span aria-hidden="true">→</span></button>
              {logoutError && <p role="alert" className={styles.accountError}>{logoutError}</p>}
            </div>}
          </div> : <Link href="/login" aria-label="Đăng nhập" title="Đăng nhập" className={`${styles.iconButton} ${styles.accountButton}`}><UserIcon /></Link>}
          <Link href="/pricing" className={styles.proButton}>NÂNG CẤP PRO <span aria-hidden="true">↗</span></Link>
        </div>
      </div>

      <nav className={styles.categoryRow} aria-label="Danh mục tài nguyên" aria-busy={!categoriesLoaded} ref={menuRootRef}>
        <div className={`${styles.categoryContainer} ${!categoriesLoaded ? styles.categoryContainerLoading : ''}`}>
          {categoriesLoaded && categories.length === 0 && <Link href="/categories" className={styles.fallbackCategory}>Tất cả danh mục <span aria-hidden="true">↗</span></Link>}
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

          <div className={`${styles.categoryItem} ${styles.moreItem}`} onMouseEnter={() => setOpenMenu('more')} onMouseLeave={() => setOpenMenu((current) => current === 'more' ? null : current)} onFocus={() => setOpenMenu('more')}>
            <button type="button" className={styles.moreButton} aria-expanded={openMenu === 'more'} aria-haspopup="menu" aria-controls="site-more-menu" onClick={() => setOpenMenu((current) => current === 'more' ? null : 'more')}>
              Mở rộng<ChevronIcon open={openMenu === 'more'} />
            </button>
            {openMenu === 'more' && <div className={`${styles.dropdownWrap} ${styles.dropdownRight}`}><div id="site-more-menu" className={styles.dropdown} role="menu" aria-label="Các trang khác">{MORE_LINKS.map((item) => <Link role="menuitem" key={item.href} href={item.href} onClick={() => setOpenMenu(null)} className={styles.dropdownItem}>{item.label}<span aria-hidden="true">↗</span></Link>)}</div></div>}
          </div>
        </div>
      </nav>
      <span ref={progressRef} className={styles.readProgress} aria-hidden="true" />

      {searchOpen && <div className={styles.searchOverlay}>
        <button type="button" className={styles.searchBackdrop} aria-label="Đóng tìm kiếm" onClick={() => setSearchOpen(false)} />
        <section role="dialog" aria-modal="true" aria-label="Tìm kiếm tài nguyên" className={styles.searchPanel}>
          <form role="search" onSubmit={submitSearch} className={styles.searchPanelForm}>
            <SearchIcon />
            <input
              ref={searchInputRef}
              role="combobox"
              aria-label="Từ khóa tìm kiếm"
              aria-autocomplete="list"
              aria-expanded={searchOpen && search.trim().length >= 2 && !searchSuggestionDismissed}
              aria-controls="site-search-suggestion-list"
              aria-activedescendant={searchSuggestions[activeSearchSuggestion] ? `site-search-suggestion-${activeSearchSuggestion}` : undefined}
              autoComplete="off"
              value={search}
              onChange={(event) => { setSearchDraft({ query, value: event.target.value }); setSearchSuggestions([]); setActiveSearchSuggestion(0); setSearchSuggestionsUnavailable(false); setSearchSuggestionsLoading(event.target.value.trim().length >= 2); setSearchSuggestionDismissed(false); }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Tìm icon, vector, font, mockup..."
            />
            <button type="submit">Tìm kiếm <span aria-hidden="true">↗</span></button>
          </form>
          <p className={styles.searchHint}>Nhấn Enter để tìm trong kho tài nguyên · Esc để đóng</p>
          <div className={styles.searchSuggestions}>
            {search.trim().length >= 2 && !searchSuggestionDismissed ? <>
              <p>GỢI Ý TÀI NGUYÊN</p>
              <div id="site-search-suggestion-list" role="listbox" aria-label="Gợi ý sản phẩm" className={styles.searchOptionList}>
                {searchSuggestions.length > 0 && <span className={styles.searchSelection} aria-hidden="true" style={{ transform: `translateY(${activeSearchSuggestion * 46}px)` }} />}
                {searchSuggestions.map((suggestion, index) => <div
                  id={`site-search-suggestion-${index}`}
                  key={suggestion.id}
                  role="option"
                  aria-selected={index === activeSearchSuggestion}
                  className={styles.searchOption}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveSearchSuggestion(index)}
                  onClick={() => chooseSearchSuggestion(suggestion)}
                >
                  <span className={styles.searchOptionIcon} aria-hidden="true"><SearchIcon /></span>
                  <span className={styles.searchOptionText}><strong>{highlightSearchMatch(suggestion.title)}</strong><small>{suggestion.category} · {suggestion.creatorName}</small></span>
                  <span className={styles.searchOptionEnter} aria-hidden="true">↵</span>
                </div>)}
                {searchSuggestionsLoading && <p className={styles.searchOptionMessage} role="status">Đang tìm gợi ý…</p>}
                {!searchSuggestionsLoading && searchSuggestionsUnavailable && <p className={styles.searchOptionMessage} role="status">Gợi ý tạm thời không khả dụng. Bạn vẫn có thể tìm bằng Enter.</p>}
                {!searchSuggestionsLoading && !searchSuggestionsUnavailable && searchSuggestions.length === 0 && <p className={styles.searchOptionMessage} role="status">Không tìm thấy tài nguyên phù hợp.</p>}
              </div>
            </> : <>
              <p>KHÁM PHÁ NHANH</p>
              {(categories.length ? categories.slice(0, 5).map((category) => ({ label: category.label, href: category.href })) : [{ label: 'Tất cả tài nguyên', href: '/explore' }, { label: 'Bài viết & Hướng dẫn', href: '/articles' }]).map((item) => <Link key={item.href} href={item.href} onClick={() => setSearchOpen(false)}>{item.label}<span aria-hidden="true">↗</span></Link>)}
            </>}
          </div>
          <button type="button" className={styles.searchClose} onClick={() => setSearchOpen(false)}>Đóng</button>
        </section>
      </div>}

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
          {categories.length === 0 ? (categoriesLoaded && <Link href="/categories" onClick={closeMobileMenu} className={styles.mobileCategoryLink}>Tất cả danh mục <span>↗</span></Link>) : categories.map((category) => {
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
        </div>
        <div className={styles.drawerFooter}>
          {user && <div className={styles.drawerAccount}>
            <p className={styles.accountIdentity}>{user.email}</p>
            <Link href={user.role === 'admin' ? '/admin' : '/account'} onClick={closeMobileMenu}>{user.role === 'admin' ? 'Trang quản trị' : 'Tài khoản của tôi'}<span aria-hidden="true">↗</span></Link>
            {user.role === 'seller' && <Link href="/seller" onClick={closeMobileMenu}>Seller Studio<span aria-hidden="true">↗</span></Link>}
            {user.role !== 'admin' && user.role !== 'seller' && <Link href="/seller/apply" onClick={closeMobileMenu}>Đăng ký bán cùng DesignVault<span aria-hidden="true">↗</span></Link>}
            <button type="button" onClick={() => void handleLogout()} disabled={loggingOut} className={styles.drawerLogout}>{loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'} <span aria-hidden="true">→</span></button>
            {logoutError && <p role="alert" className={styles.accountError}>{logoutError}</p>}
          </div>}
          <div className={styles.drawerUtilities}>
            <div className={styles.drawerTheme}><span>Giao diện sáng / tối</span><ThemeToggle /></div>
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
