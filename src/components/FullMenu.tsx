'use client';
import { useEffect, useRef } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

interface FullMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

const menuItems = [
  { id: '01', title: 'ICON & VECTOR', subtitle: 'SVG, PNG, Duotone, Solid & Line Sets', href: '/categories/icon' },
  { id: '02', title: 'FONT & TYPOGRAPHY', subtitle: 'Variable Fonts, Serif, Display & Sans', href: '/categories/font-typography' },
  { id: '03', title: 'STOCK PHOTOS & BG', subtitle: '8K Textures, Abstract & Studio Backgrounds', href: '/categories/stock-photos-backgrounds' },
  { id: '04', title: 'MOCKUPS & SCENES', subtitle: 'Devices, Packaging, Stationery PSDs', href: '/categories/mockups' },
];

export default function FullMenu({ isOpen, onClose }: FullMenuProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const { user } = useAuth();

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
    ['Danh mục', '/categories'],
    ['Bộ sưu tập', '/explore?sort=trending'],
    ['Bài viết', '/articles'],
    ['Tìm kiếm', '/search'],
    ['Yêu thích', '/account/wishlist'],
    ['Giỏ hàng', '/cart'],
    ['Bảng giá', '/pricing'],
    ['Tài khoản', '/account'],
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
            onClick={onClose}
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
                onClick={onClose}
                aria-label="Đóng menu điều hướng"
                className="inline-flex min-h-11 items-center rounded-lg border border-white/15 px-4 text-sm tracking-wider text-white transition-colors hover:border-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]"
              >
                ĐÓNG <span aria-hidden="true" className="ml-2">[X]</span>
              </button>
            </div>

            <motion.div variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="flex flex-col gap-6">
              <motion.div variants={itemVariants} className="grid grid-cols-2 gap-2">
                {accountLinks.map(([label, href]) => (
                  <Link key={label} href={href} onClick={onClose} className="inline-flex min-h-11 items-center rounded-xl border border-white/10 px-3 text-sm text-[#D4D4D8] transition-colors hover:border-white/30 hover:bg-white/5 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                    {label}
                  </Link>
                ))}
              </motion.div>

              <div className="space-y-1 border-t border-white/10 pt-4">
                {menuItems.map((item) => (
                  <motion.div key={item.id} variants={itemVariants}>
                    <Link href={item.href} onClick={onClose} className="block rounded-xl px-3 py-3 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                      <div className="flex items-baseline gap-3">
                        <span className="font-mono text-sm text-[#8E8E93]">{item.id}</span>
                        <div>
                          <h2 className="font-serif text-xl font-bold text-white sm:text-2xl">{item.title}</h2>
                          <p className="mt-1 text-xs uppercase tracking-wider text-[#8E8E93]">{item.subtitle}</p>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
