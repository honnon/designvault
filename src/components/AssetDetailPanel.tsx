'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import type { Product } from '@/types';

interface AssetDetailPanelProps {
  asset: Product | null;
  isOpen: boolean;
  onClose: () => void;
  currency?: 'vnd' | 'usd';
}

export default function AssetDetailPanel({ 
  asset, 
  isOpen, 
  onClose,
  currency = 'vnd' 
}: AssetDetailPanelProps) {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [customFontText, setCustomFontText] = useState<string | null>(null);
  const [prevAssetId, setPrevAssetId] = useState(asset?.id);
  const [fontSize, setFontSize] = useState(36);
  const [iconFormat, setIconFormat] = useState<'SVG' | 'PNG'>('SVG');
  const [iconCopied, setIconCopied] = useState(false);

  if (asset?.id !== prevAssetId) {
    setPrevAssetId(asset?.id);
    setCustomFontText(null);
  }

  const fontTesterText = customFontText ?? (asset?.fontSampleText || 'The quick brown fox jumps over the lazy dog.');

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent background scrolling when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!asset) return null;

  const price = currency === 'vnd' ? asset.price?.vnd : asset.price?.usd;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          className="fixed inset-0 z-[300] bg-black/90 backdrop-blur-2xl overflow-y-auto"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Close Button */}
          <button 
            onClick={onClose}
            className="fixed top-6 right-6 md:top-10 md:right-10 z-[310] text-[#FAFAFA] flex items-center gap-2 text-sm tracking-widest uppercase hover:text-[#6366F1] transition-colors bg-[#121215]/80 px-4 py-2 rounded-full border border-[#232328]"
          >
            ĐÓNG TỔNG QUAN <span className="font-mono">[X]</span>
          </button>

          <div className="min-h-screen py-24 px-6 md:px-12">
            <motion.div 
              className="max-w-5xl mx-auto w-full"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Hero Image */}
              <div className="w-full aspect-video rounded-xl overflow-hidden mb-12 relative bg-[#121215] border border-[#232328]">
                <img 
                  src={asset.thumbnail || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1920&q=80'} 
                  alt={asset.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Two Column Content */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                
                {/* Left Column - Details */}
                <div className="lg:col-span-2 flex flex-col gap-8 text-[#FAFAFA]">
                  <div>
                    <span className="text-[#06B6D4] text-sm font-semibold tracking-widest uppercase mb-4 block">
                      {asset.category || 'GIAO DIỆN'}
                    </span>
                    <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
                      {asset.title}
                    </h1>
                    <p className="text-xl text-[#8E8E93] leading-relaxed">
                      {asset.tagline || 'Một bộ sưu tập hoàn chỉnh giúp bạn xây dựng các dự án nhanh hơn với chất lượng đẳng cấp.'}
                    </p>
                  </div>

                  <div className="h-px w-full bg-[#232328]" />

                  {/* DOMAIN-SPECIFIC SPECIALIZED PREVIEW */}
                  {asset.category === 'Font & Typography' && (
                    <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#A5B4FC]">
                            Trình gõ thử phông chữ (Interactive Font Tester)
                          </h3>
                          <p className="text-xs text-[#8E8E93] mt-1 font-mono">{asset.fontFamilyName || 'Variable Typeface'}</p>
                        </div>
                        <span className="font-mono text-xs text-[#A5B4FC] bg-[#232328] px-2.5 py-1 rounded-md">{fontSize}px</span>
                      </div>
                      <input
                        type="text"
                        value={fontTesterText}
                        onChange={(e) => setCustomFontText(e.target.value)}
                        placeholder="Nhập câu bất kỳ để xem font trực tiếp..."
                        className="w-full rounded-xl border border-[#232328] bg-[#08080A] px-4 py-3 text-white outline-none focus:border-[#6366F1]"
                      />
                      <div className="flex items-center gap-4 pt-1">
                        <input
                          type="range"
                          min="18"
                          max="72"
                          value={fontSize}
                          onChange={(e) => setFontSize(Number(e.target.value))}
                          className="w-48 accent-[#6366F1]"
                        />
                        <span className="text-xs text-[#8E8E93]">Điều chỉnh kích thước chữ</span>
                      </div>
                      <div 
                        className="rounded-xl border border-[#232328]/60 bg-[#08080A] p-6 text-white min-h-[110px] flex items-center justify-center text-center overflow-x-auto select-none"
                        style={{ fontSize: `${fontSize}px`, fontFamily: 'serif', lineHeight: 1.25 }}
                      >
                        {fontTesterText || 'DesignVault Kinetic Typography'}
                      </div>
                    </div>
                  )}

                  {asset.category === 'Icon' && (
                    <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#A5B4FC]">
                            Xem nhanh lưới biểu tượng (Icon Grid Preview)
                          </h3>
                          <p className="text-xs text-[#8E8E93] mt-1 font-mono">{asset.iconCount ? `${asset.iconCount}+ icons vector pixel-perfect` : '500+ Vector Icons'}</p>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg border border-[#232328] bg-[#08080A] p-1">
                          <button
                            type="button"
                            onClick={() => { setIconFormat('SVG'); setIconCopied(true); setTimeout(() => setIconCopied(false), 2000); }}
                            className={`rounded px-3 py-1.5 text-xs font-bold transition-colors ${iconFormat === 'SVG' ? 'bg-[#6366F1] text-white' : 'text-[#8E8E93] hover:text-white'}`}
                          >
                            SVG
                          </button>
                          <button
                            type="button"
                            onClick={() => { setIconFormat('PNG'); setIconCopied(true); setTimeout(() => setIconCopied(false), 2000); }}
                            className={`rounded px-3 py-1.5 text-xs font-bold transition-colors ${iconFormat === 'PNG' ? 'bg-[#6366F1] text-white' : 'text-[#8E8E93] hover:text-white'}`}
                          >
                            PNG 4x
                          </button>
                        </div>
                      </div>
                      {iconCopied && (
                        <p className="text-xs text-emerald-400 font-mono">✓ Đã chọn định dạng xuất {iconFormat} chất lượng cao.</p>
                      )}
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                        {[
                          { name: 'Grid', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg> },
                          { name: 'Star', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> },
                          { name: 'Heart', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg> },
                          { name: 'Compass', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg> },
                          { name: 'Shield', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> },
                          { name: 'Zap', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg> },
                          { name: 'Layers', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg> },
                          { name: 'Search', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg> },
                          { name: 'Code', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg> },
                          { name: 'Box', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg> },
                          { name: 'Sliders', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/></svg> },
                          { name: 'Download', svg: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> }
                        ].map((icon, idx) => (
                          <div key={idx} className="flex flex-col items-center justify-center p-3 rounded-xl border border-[#232328] bg-[#08080A] hover:border-[#6366F1] transition-colors group cursor-pointer">
                            <div className="text-white group-hover:text-[#6366F1] transition-colors mb-1">
                              {icon.svg}
                            </div>
                            <span className="text-[10px] text-[#8E8E93] font-mono group-hover:text-white">{icon.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {asset.category === 'Stock Photos & Backgrounds' && (
                    <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#A5B4FC]">
                            Độ phân giải & Thông số ảnh kho
                          </h3>
                          <p className="text-xs text-[#8E8E93] mt-1 font-mono">Ultra High Definition Studio Raw Asset</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-xs font-mono text-emerald-300">
                            {asset.dimensions || '7680x4320px'}
                          </span>
                          <span className="rounded-full border border-cyan-400/40 bg-cyan-400/10 px-3 py-1 text-xs font-mono text-cyan-300">
                            {asset.resolution || '300 DPI · 8K UHD'}
                          </span>
                        </div>
                      </div>
                      {asset.colorPalette && asset.colorPalette.length > 0 && (
                        <div className="pt-2 border-t border-[#232328]">
                          <p className="text-xs text-[#8E8E93] mb-2 uppercase tracking-wider font-semibold">Bảng màu trích xuất (Color Swatches):</p>
                          <div className="flex flex-wrap items-center gap-3">
                            {asset.colorPalette.map((hex, idx) => (
                              <div key={idx} className="flex items-center gap-2 bg-[#08080A] px-2.5 py-1 rounded-lg border border-[#232328]">
                                <div className="w-5 h-5 rounded-md border border-white/20" style={{ backgroundColor: hex }} />
                                <span className="text-xs font-mono text-white">{hex}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {asset.category === 'Mockups' && (
                    <div className="rounded-2xl border border-[#232328] bg-[#121215] p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold uppercase tracking-wider text-[#A5B4FC]">
                            Thông số kỹ thuật PSD Mockup
                          </h3>
                          <p className="text-xs text-[#8E8E93] mt-1 font-mono">Layered Photoshop Smart Objects Ready</p>
                        </div>
                        <span className="rounded-full border border-purple-400/40 bg-purple-400/10 px-3 py-1 text-xs font-mono text-purple-300">
                          {asset.resolution || '6000x4000px · 300 DPI'}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="rounded-xl border border-[#232328] bg-[#08080A] p-3 text-center">
                          <p className="text-[10px] uppercase tracking-wider text-[#8E8E93]">Smart Object</p>
                          <p className="text-sm font-bold text-white mt-1">Ready 100%</p>
                        </div>
                        <div className="rounded-xl border border-[#232328] bg-[#08080A] p-3 text-center">
                          <p className="text-[10px] uppercase tracking-wider text-[#8E8E93]">Cấu trúc layer</p>
                          <p className="text-sm font-bold text-white mt-1">{asset.psdLayersCount ? `${asset.psdLayersCount} Layers` : 'Layered PSD'}</p>
                        </div>
                        <div className="rounded-xl border border-[#232328] bg-[#08080A] p-3 text-center">
                          <p className="text-[10px] uppercase tracking-wider text-[#8E8E93]">Góc cảnh studio</p>
                          <p className="text-sm font-bold text-white mt-1">15 PSD Scenes</p>
                        </div>
                        <div className="rounded-xl border border-[#232328] bg-[#08080A] p-3 text-center">
                          <p className="text-[10px] uppercase tracking-wider text-[#8E8E93]">Đổ bóng / Nền</p>
                          <p className="text-sm font-bold text-white mt-1">Tách biệt</p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="text-xl font-bold mb-4 uppercase tracking-wider">Mô Tả Chi Tiết</h3>
                    <div className="text-[#8E8E93] space-y-4 leading-relaxed">
                      <p>
                        {asset.description || 'Sản phẩm này được thiết kế với sự chú ý tỉ mỉ đến từng chi tiết, mang lại một nền tảng vững chắc cho mọi dự án sáng tạo của bạn.'}
                      </p>
                      <p>
                        Dù bạn là một designer dày dặn kinh nghiệm hay người mới bắt đầu, bộ tài nguyên này sẽ tiết kiệm hàng chục giờ làm việc của bạn mà vẫn đảm bảo đầu ra đạt chuẩn chuyên nghiệp cao nhất.
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold mb-4 uppercase tracking-wider">Cấu Trúc Tệp (Xem Trước)</h3>
                    <div className="bg-[#121215] border border-[#232328] rounded-xl p-6 font-mono text-sm text-[#8E8E93]">
                      <ul className="space-y-2">
                        <li className="flex items-center gap-2 text-[#FAFAFA]">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                          DesignVault_{asset.category.replace(/[^a-zA-Z0-9]/g, '_')}_Package/
                        </li>
                        {asset.category === 'Font & Typography' && (
                          <>
                            <li className="flex items-center gap-2 ml-4">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                              Fonts/
                            </li>
                            <li className="flex items-center gap-2 ml-8 text-[#06B6D4]">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                              {asset.slug}-Variable.woff2
                            </li>
                            <li className="flex items-center gap-2 ml-8 text-[#06B6D4]">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                              {asset.slug}-Desktop.otf
                            </li>
                            <li className="flex items-center gap-2 ml-4">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                              Specimen_Manual.pdf
                            </li>
                          </>
                        )}
                        {asset.category === 'Icon' && (
                          <>
                            <li className="flex items-center gap-2 ml-4">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                              SVG_Vectors/
                            </li>
                            <li className="flex items-center gap-2 ml-8 text-[#06B6D4]">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                              icons-all-stroke.svg
                            </li>
                            <li className="flex items-center gap-2 ml-4">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                              Figma_Tokens/
                            </li>
                            <li className="flex items-center gap-2 ml-8 text-[#06B6D4]">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                              icon_library.fig
                            </li>
                          </>
                        )}
                        {asset.category === 'Stock Photos & Backgrounds' && (
                          <>
                            <li className="flex items-center gap-2 ml-4">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                              8K_Originals/
                            </li>
                            <li className="flex items-center gap-2 ml-8 text-[#06B6D4]">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                              master_render_8k.jpg
                            </li>
                            <li className="flex items-center gap-2 ml-4">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                              WebP_Optimized/
                            </li>
                          </>
                        )}
                        {asset.category === 'Mockups' && (
                          <>
                            <li className="flex items-center gap-2 ml-4">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>
                              PSD_Scenes/
                            </li>
                            <li className="flex items-center gap-2 ml-8 text-[#06B6D4]">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                              scene_01_smart_object.psd
                            </li>
                            <li className="flex items-center gap-2 ml-8 text-[#06B6D4]">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                              scene_02_floating_angle.psd
                            </li>
                          </>
                        )}
                      </ul>
                    </div>
                  </div>

                </div>

                {/* Right Column - Purchasing & Metadata */}
                <div className="lg:col-span-1">
                  <div className="sticky top-24 bg-[#121215] border border-[#232328] p-8 rounded-2xl flex flex-col gap-6">
                    <div className="text-4xl font-bold text-[#6366F1]">
                      {price}
                    </div>

                    {!asset.isFree && <button onClick={() => addToCart(asset)} className="w-full bg-[#FAFAFA] text-[#08080A] py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-[#6366F1] hover:text-white transition-colors duration-300">
                      THÊM VÀO GIỎ HÀNG
                    </button>}
                    <button onClick={() => toggleWishlist(asset)} className="w-full border-2 border-[#232328] text-[#FAFAFA] py-4 rounded-xl font-bold uppercase tracking-widest hover:bg-[#232328] transition-colors">
                      {isInWishlist(asset.id) ? 'BỎ KHỎI YÊU THÍCH' : 'THÊM VÀO YÊU THÍCH'}
                    </button>
                    <p className="rounded-xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-200">
                      Dùng thử trực tiếp chưa được hỗ trợ.
                    </p>

                    <div className="h-px w-full bg-[#232328] my-2" />

                    <div className="space-y-4">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-[#8E8E93]">Định dạng:</span>
                        <div className="flex gap-2">
                          {(asset.formats || ['Figma', 'Sketch']).map((f: string) => (
                            <span key={f} className="px-2 py-1 bg-[#232328] rounded text-[#FAFAFA] text-xs font-semibold">{f}</span>
                          ))}
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-[#8E8E93]">Dung lượng:</span>
                        <span className="text-[#FAFAFA] font-medium">{asset.fileSize || '245 MB'}</span>
                      </div>
                      
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-[#8E8E93]">Phiên bản:</span>
                        <span className="text-[#FAFAFA] font-medium">{asset.version || 'v2.0'}</span>
                      </div>
                      
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-[#8E8E93]">Tương thích:</span>
                        <span className="text-[#FAFAFA] font-medium text-right">{asset.software.join(', ') || 'Figma, Sketch, Adobe XD'}</span>
                      </div>
                    </div>

                    <div className="h-px w-full bg-[#232328] my-2" />

                    <div className="flex gap-3 text-sm text-[#8E8E93]">
                      <svg className="shrink-0 text-[#06B6D4]" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
                      <p>Giấy phép sử dụng thương mại không giới hạn</p>
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
