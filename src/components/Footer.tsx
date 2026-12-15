'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { UI_STRINGS } from '@/constants/ui-strings';

export default function Footer() {
  const [newsletterMessage, setNewsletterMessage] = useState('');
  return (
    <footer className="bg-[#08080A] border-t border-[#232328] pt-20 pb-10 px-6 relative overflow-hidden">
      {/* Subtle radial glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-[#6366F1]/5 blur-[120px] rounded-full pointer-events-none" />
      
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="mb-16 text-center md:text-left">
          <h2 className="text-4xl md:text-5xl font-['Playfair_Display'] font-bold text-[#FAFAFA] tracking-tight mb-2">
            DESIGNVAULT
          </h2>
          <p className="text-[#8E8E93] text-lg">Kho Tài Nguyên Thiết Kế Cao Cấp</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-20">
          <div>
            <h3 className="text-xs uppercase tracking-widest text-[#8E8E93] mb-4 font-semibold">SẢN PHẨM</h3>
            <ul className="space-y-3 flex flex-col">
              {[['Khám phá', '/explore'], ['Danh mục', '/categories'], ['Bộ sưu tập', '/explore?sort=trending'], ['Ảnh mockup', '/categories/mockups'], ['Nâng cấp Pro', '/pricing']].map(([item, href]) => (
                <Link key={item} href={href} className="text-sm text-[#8E8E93]/70 hover:text-[#FAFAFA] transition-colors relative group w-fit">
                  {item}
                  <span className="absolute -bottom-0.5 left-0 w-0 h-[1px] bg-[#6366F1] transition-all duration-300 group-hover:w-full"></span>
                </Link>
              ))}
            </ul>
          </div>
          
          <div>
            <h3 className="text-xs uppercase tracking-widest text-[#8E8E93] mb-4 font-semibold">TÀI NGUYÊN</h3>
            <ul className="space-y-3 flex flex-col">
              {[['Tài liệu hướng dẫn', '/articles'], ['Blog', '/articles'], ['Nhật ký cập nhật', '/articles'], ['Trạng thái hệ thống', '/articles']].map(([item, href]) => (
                <Link key={item} href={href} className="text-sm text-[#8E8E93]/70 hover:text-[#FAFAFA] transition-colors relative group w-fit">
                  {item}
                  <span className="absolute -bottom-0.5 left-0 w-0 h-[1px] bg-[#6366F1] transition-all duration-300 group-hover:w-full"></span>
                </Link>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-widest text-[#8E8E93] mb-4 font-semibold">CÔNG TY</h3>
            <ul className="space-y-3 flex flex-col">
              {[['Bài viết', '/articles'], ['Tài khoản', '/account'], ['Liên hệ', 'mailto:hello@designvault.dev'], ['Đối tác', 'mailto:partners@designvault.dev']].map(([item, href]) => (
                <Link key={item} href={href} className="text-sm text-[#8E8E93]/70 hover:text-[#FAFAFA] transition-colors relative group w-fit">
                  {item}
                  <span className="absolute -bottom-0.5 left-0 w-0 h-[1px] bg-[#6366F1] transition-all duration-300 group-hover:w-full"></span>
                </Link>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs uppercase tracking-widest text-[#8E8E93] mb-4 font-semibold">PHÁP LÝ</h3>
            <ul className="space-y-3 flex flex-col">
              {[['Điều khoản', '/articles'], ['Chính sách bảo mật', '/articles'], ['Giấy phép', '/articles'], ['DMCA', 'mailto:legal@designvault.dev']].map(([item, href]) => (
                <Link key={item} href={href} className="text-sm text-[#8E8E93]/70 hover:text-[#FAFAFA] transition-colors relative group w-fit">
                  {item}
                  <span className="absolute -bottom-0.5 left-0 w-0 h-[1px] bg-[#6366F1] transition-all duration-300 group-hover:w-full"></span>
                </Link>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-[#121215] border border-[#232328] rounded-2xl p-8 mb-16 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <h3 className="text-xl font-bold text-[#FAFAFA] mb-2 font-['Playfair_Display']">Nhận cập nhật mới nhất</h3>
            <p className="text-[#8E8E93] text-sm">Tin tức về tài nguyên thiết kế mới nhất, thẳng vào hộp thư của bạn.</p>
          </div>
          <form
            className="flex w-full flex-col gap-2 md:w-auto"
            onSubmit={(event) => {
              event.preventDefault();
              setNewsletterMessage(UI_STRINGS.newsletterNotImplemented);
            }}
          >
            <div className="flex w-full md:w-auto">
              <label htmlFor="footer-newsletter" className="sr-only">Email nhận bản tin</label>
              <input
                id="footer-newsletter"
                type="email"
                placeholder="Email của bạn"
                className="w-full rounded-l-xl border border-r-0 border-[#232328] bg-[#08080A] px-4 py-3 text-[#FAFAFA] transition-colors focus:border-[#6366F1] focus:outline-none md:w-[300px]"
                required
              />
              <button
                type="submit"
                className="shrink-0 rounded-r-xl bg-[#6366F1] px-6 py-3 font-medium text-white transition-colors hover:bg-[#4F46E5]"
              >
                ĐĂNG KÝ
              </button>
            </div>
            {newsletterMessage && <p role="status" className="text-sm text-amber-300">{newsletterMessage}</p>}
          </form>
        </div>

        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-[#232328]">
          <p className="text-sm text-[#8E8E93]">
            © 2026 DESIGNVAULT. Bảo lưu mọi quyền.
          </p>
          <div className="flex items-center gap-6">
            {['Twitter', 'Dribbble', 'GitHub', 'Instagram'].map((social) => (
              <a key={social} href={`https://${social.toLowerCase()}.com/designvault`} target="_blank" rel="noreferrer" className="text-sm text-[#8E8E93] hover:text-[#FAFAFA] transition-colors">
                {social}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
