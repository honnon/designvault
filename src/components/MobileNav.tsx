'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

interface MobileNavProps {
  onSearchClick?: () => void;
  onCategoryClick?: () => void;
  cartCount?: number;
}

export default function MobileNav({ onSearchClick, onCategoryClick, cartCount = 0 }: MobileNavProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'search' | 'category' | 'cart'>('search');

  return (
    <nav aria-label="Điều hướng nhanh" className="md:hidden fixed bottom-0 left-0 right-0 z-[150] bg-black/80 backdrop-blur-xl border-t border-white/10 pb-[env(safe-area-inset-bottom)]">
      <div className="flex flex-row justify-around py-3">
        
        {/* Search */}
        <button 
          onClick={() => { setActiveTab('search'); onSearchClick?.(); }}
          className={`flex flex-col items-center gap-1 min-w-[48px] min-h-[48px] justify-center transition-colors ${activeTab === 'search' ? 'text-[#6366F1]' : 'text-[#8E8E93] hover:text-white'}`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <span className="text-[10px] uppercase tracking-wider font-medium">Tìm Kiếm</span>
        </button>

        {/* Category */}
        <button 
          onClick={() => { setActiveTab('category'); onCategoryClick?.(); }}
          className={`flex flex-col items-center gap-1 min-w-[48px] min-h-[48px] justify-center transition-colors ${activeTab === 'category' ? 'text-[#6366F1]' : 'text-[#8E8E93] hover:text-white'}`}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7"></rect>
            <rect x="14" y="3" width="7" height="7"></rect>
            <rect x="14" y="14" width="7" height="7"></rect>
            <rect x="3" y="14" width="7" height="7"></rect>
          </svg>
          <span className="text-[10px] uppercase tracking-wider font-medium">Danh Mục</span>
        </button>

        {/* Cart */}
        <button 
          onClick={() => { setActiveTab('cart'); router.push('/cart'); }}
          className={`flex flex-col items-center gap-1 min-w-[48px] min-h-[48px] justify-center transition-colors relative ${activeTab === 'cart' ? 'text-[#6366F1]' : 'text-[#8E8E93] hover:text-white'}`}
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
          <span className="text-[10px] uppercase tracking-wider font-medium">Giỏ Hàng</span>
        </button>
        
      </div>
    </nav>
  );
}
