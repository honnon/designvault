'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CATALOG_CATEGORIES } from '@/constants/catalog-navigation';

export default function DesktopCategoryDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const closeOnPointerLeave = () => {
    const activeElement = document.activeElement;
    if (activeElement !== triggerRef.current && rootRef.current?.contains(activeElement)) return;
    setIsOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={closeOnPointerLeave}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls="desktop-category-submenu"
        onClick={() => setIsOpen(true)}
        className="group relative inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium tracking-wider text-[#C4C4CC] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8]"
      >
        DANH MỤC
        <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
          <path d="m6 9 6 6 6-6" />
        </svg>
        <span className="absolute bottom-1 left-3 h-px w-0 bg-white transition-all duration-300 group-hover:w-[calc(100%-1.5rem)]" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="desktop-category-submenu"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
            className="absolute left-1/2 top-full z-[300] w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 origin-top pt-3"
          >
            <div className="rounded-2xl border border-white/10 bg-[#121215]/[0.98] p-2.5 shadow-[0_24px_70px_-28px_rgba(0,0,0,0.85)] backdrop-blur-xl">
              <Link href="/categories" onClick={() => setIsOpen(false)} className="mb-1 flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-semibold text-white transition-colors hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                Tất cả danh mục <span aria-hidden="true" className="text-[#A5B4FC]">→</span>
              </Link>
              <div className="h-px bg-white/[0.08]" />
              <div className="mt-1 grid gap-1">
                {CATALOG_CATEGORIES.map((category) => (
                  <Link key={category.id} href={category.href} onClick={() => setIsOpen(false)} className="group/link flex min-h-14 items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8]">
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-[#F4F4F5] group-hover/link:text-white">{category.label}</span>
                      <span className="mt-0.5 block text-xs text-[#858590]">{category.description}</span>
                    </span>
                    <span aria-hidden="true" className="shrink-0 text-[#71717A] transition-transform group-hover/link:translate-x-1 group-hover/link:text-[#A5B4FC]">→</span>
                  </Link>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
