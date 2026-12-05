'use client';
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, react/no-unescaped-entities */

import React, { useState, useRef } from 'react';
import { testimonials } from '@/data/testimonials';

export default function Testimonials() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);

  const reviews = testimonials || [
    {
      id: 1,
      quote: 'Bộ tài nguyên này đã thay đổi hoàn toàn cách chúng tôi làm việc. Thời gian thiết kế giảm xuống một nửa trong khi chất lượng tăng gấp đôi.',
      name: 'Nguyễn Văn A',
      role: 'Creative Director',
      company: 'Studio X',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&q=80',
      asset: '3D UI Kit Pro'
    },
    {
      id: 2,
      quote: 'Các component được thiết kế cực kỳ tỉ mỉ và chuẩn xác. Việc tích hợp vào React chưa bao giờ dễ dàng đến thế.',
      name: 'Trần Thị B',
      role: 'Frontend Engineer',
      company: 'Tech Corp',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&q=80',
      asset: 'Dashboard React Template'
    },
    {
      id: 3,
      quote: 'Khâu chăm sóc khách hàng và các bản cập nhật thật tuyệt vời. Một khoản đầu tư vô cùng xứng đáng cho bất kỳ designer nào.',
      name: 'Lê Văn C',
      role: 'Freelance Designer',
      company: 'Tự do',
      avatar: 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=150&q=80',
      asset: 'Premium Fonts Bundle'
    }
  ];

  const handlePointerDown = (e: React.PointerEvent) => {
    setDragStartX(e.clientX);
    setDragOffset(0);
    if (trackRef.current) {
      trackRef.current.style.transition = 'none';
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartX === null) return;
    const diff = e.clientX - dragStartX;
    setDragOffset(diff);
  };

  const handlePointerUp = () => {
    if (dragStartX === null) return;
    
    if (trackRef.current) {
      trackRef.current.style.transition = 'transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)';
    }

    if (dragOffset < -50 && currentIndex < reviews.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else if (dragOffset > 50 && currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }

    setDragStartX(null);
    setDragOffset(0);
  };

  return (
    <section className="py-24 bg-[#121215] text-ivory overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 md:px-8 mb-12">
        <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">ĐÁNH GIÁ TỪ CỘNG ĐỒNG SÁNG TẠO</h2>
        <p className="text-titanium text-lg">Hàng ngàn nhà sáng tạo đã tin dùng sản phẩm của chúng tôi</p>
      </div>

      <div 
        className="w-full cursor-grab active:cursor-grabbing px-4 md:px-8"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div 
          ref={trackRef}
          className="flex gap-8 transition-transform duration-500 ease-out"
          style={{ transform: `translateX(calc(-${currentIndex * 100}% + ${dragOffset}px - ${currentIndex * 2}rem))` }}
        >
          {reviews.map((review: any, idx: number) => (
            <div 
              key={review.id} 
              className="w-[90vw] md:w-[600px] flex-shrink-0 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-8 relative"
              style={{ scrollSnapAlign: 'start' }}
            >
              <div className="text-6xl text-indigo/30 font-serif leading-none absolute top-6 left-6">"</div>
              
              <div className="relative z-10">
                <p className="text-xl md:text-2xl italic leading-relaxed text-ivory mb-8 pt-8">
                  {review.quote}
                </p>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <img src={review.avatar} alt={review.name} className="w-16 h-16 rounded-full object-cover border-2 border-indigo/20" />
                    <div>
                      <h4 className="font-bold text-lg">{review.name}</h4>
                      <p className="text-titanium text-sm">{review.role}, {review.company}</p>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 pt-6 border-t border-white/10 flex justify-between items-center">
                  <div className="flex text-amber-400 gap-1 text-xl">
                    ★★★★★
                  </div>
                  <span className="inline-block px-3 py-1 bg-charcoal border border-[#232328] rounded-full text-xs text-titanium">
                    Đã mua: {review.asset}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-3 mt-12">
        {reviews.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentIndex(idx)}
            className={`w-3 h-3 rounded-full transition-all duration-300 ${
              currentIndex === idx 
                ? 'bg-indigo shadow-[0_0_10px_rgba(99,102,241,0.8)] scale-125' 
                : 'bg-charcoal border border-[#232328] hover:bg-titanium'
            }`}
            aria-label={`Đến đánh giá số ${idx + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
