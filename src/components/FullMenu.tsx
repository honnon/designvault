'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, Variants, useReducedMotion } from 'framer-motion';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { CATALOG_CATEGORIES } from '@/constants/catalog-navigation';

interface FullMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function FullMenu({ isOpen, onClose }: FullMenuProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const { user } = useAuth();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const reduceMotion = useReducedMotion();
  const closeMenu = () => {
    setCategoriesOpen(false);
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const dialog = document.getElementById('site-navigation-menu');
      const focusable = dialog?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
      previousFocus?.focus();
    };
  }, [isOpen, onClose]);

  const containerVariants: Variants = {
    hidden: { opacity: 0, x: 24 },
    visible: {
      opacity: 1,
      x: 0,
      transition: { staggerChildren: 0.05, delayChildren: 0.08 },
    },
    exit: { opacity: 0, x: 16, transition: { duration: 0.2 } },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, x: 12 },
    visible: { opacity: 1, x: 0 },
  };

  const accountLinks: [string, string][] = [
    ['Khám phá', '/explore'],
    ['Tất cả danh mục', '/categories'],
    ['Bộ sưu tập', '/explore?sort=trending'],
    ['Bài viết', '/articles'],
    ['Tìm kiếm', '/search'],
    ['Giỏ hàng', '/cart'],
    ['Bảng giá', '/pricing'],
    ...(user ? [['Yêu thích', '/account/wishlist'] as [string, string], ['Tài khoản', '/account'] as [string, string]] : [['Đăng nhập', '/login'] as [string, string], ['Tạo tài khoản', '/register'] as [string, string]]),
    ...(user?.role === 'seller' ? [['Seller Studio', '/seller'] as [string, string]] : []),
    ...(user && user.role !== 'seller' && user.role !== 'admin' ? [['Đăng ký seller', '/seller/apply'] as [string, string]] : []),
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.button
            type="button"
            aria-label="Đóng menu điều hướng"
            className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeMenu}
          />
          <motion.div
            id="site-navigation-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng DesignVault"
            className="fixed inset-y-0 right-0 z-[210] flex w-full max-w-md flex-col overflow-y-auto border-l border-white/10 bg-[#121215] px-5 pb-10 pt-6 shadow-2xl sm:px-7"
            initial={{ x: '100%' }}
            animate={{ x: 0, transition: { duration: 0.28, ease: 'easeOut' } }}
            exit={{ x: '100%', transition: { duration: 0.2 } }}
          >
            <div className="mb-6 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#06B6D4]">Menu</p>
              <button
                ref={closeButtonRef}
                onClick={closeMenu}
                aria-label="Đóng menu điều hướng"
                className="inline-flex min-h-11 items-center rounded-lg border border-white/15 px-4 text-sm tracking-wider text-white transition-colors hover:border-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]"
              >
                ĐÓNG <span aria-hidden="true" className="ml-2">[X]</span>
              </button>
            </div>

            <motion.div variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="flex flex-col gap-6">
              <motion.div variants={itemVariants} className="grid grid-cols-2 gap-2">
                {accountLinks.map(([label, href]) => (
                  <Link key={label} href={href} onClick={closeMenu} className="inline-flex min-h-11 items-center rounded-xl border border-white/10 px-3 text-sm text-[#D4D4D8] transition-colors hover:border-white/30 hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                    {label}
                  </Link>
                ))}
              </motion.div>

              <motion.section variants={itemVariants} className="border-t border-white/10 pt-4">
                <button
                  type="button"
                  aria-expanded={categoriesOpen}
                  aria-controls="mobile-category-submenu"
                  onClick={() => setCategoriesOpen((open) => !open)}
                  className="flex min-h-12 w-full touch-manipulation items-center justify-between rounded-xl px-3 text-left text-sm font-semibold text-white transition-colors hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]"
                >
                  <span>Danh mục sản phẩm</span>
                  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`text-[#A5B4FC] transition-transform duration-200 ${categoriesOpen ? 'rotate-180' : ''}`}>
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </button>
                <AnimatePresence initial={false}>
                  {categoriesOpen && (
                    <motion.div
                      id="mobile-category-submenu"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="grid gap-2 px-1 pb-2 pt-1 sm:grid-cols-2">
                        {CATALOG_CATEGORIES.map((category) => (
                          <Link key={category.id} href={category.href} onClick={closeMenu} className="group flex min-h-14 touch-manipulation items-center justify-between gap-3 rounded-xl border border-white/10 px-3 py-2 transition-colors hover:border-white/25 hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-[#F4F4F5]">{category.label}</span>
                              <span className="mt-0.5 block text-xs leading-5 text-[#858590]">{category.description}</span>
                            </span>
                            <span aria-hidden="true" className="shrink-0 text-[#71717A] transition-transform group-hover:translate-x-1 group-hover:text-[#A5B4FC]">→</span>
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.section>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
