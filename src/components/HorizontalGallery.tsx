'use client';
/* eslint-disable react-hooks/set-state-in-effect, @typescript-eslint/no-explicit-any */

import React, { useEffect, useRef, useState } from 'react';
import { ecosystemModules } from '@/data/ecosystem';

export default function HorizontalGallery() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [windowWidth, setWindowWidth] = useState(0);

  useEffect(() => {
    setWindowWidth(window.innerWidth);
    
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);

    const handleScroll = () => {
      if (!sectionRef.current) return;
      const { top, height } = sectionRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      
      // Calculate progress from 0 to 1
      let progress = -top / (height - viewportHeight);
      progress = Math.max(0, Math.min(1, progress));
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // init

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Assuming ecosystemModules has 6 items
  const modules = ecosystemModules || Array(6).fill({
    title: 'Tên bộ sưu tập',
    stats: 'Hơn 100 tài nguyên',
    description: 'Mô tả bộ sưu tập sẽ hiển thị tại đây.',
    icon: '✨',
    image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&q=80'
  });

  const totalWidth = modules.length * (windowWidth * 0.75); // each card is 75vw
  const maxTranslate = totalWidth - windowWidth + (windowWidth * 0.25); // Add some padding

  const translateX = -scrollProgress * maxTranslate;

  return (
    <section 
      ref={sectionRef} 
      className="relative bg-obsidian text-ivory"
      style={{ height: `${modules.length * 100}vh` }}
    >
      <div className="sticky top-0 h-screen overflow-hidden flex flex-col justify-center">
        <div className="absolute top-10 w-full text-center z-10">
          <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">HỆ SINH THÁI THIẾT KẾ CHO AGENCY</h2>
          <p className="text-titanium text-lg">Khám phá các bộ sưu tập tài nguyên cao cấp</p>
        </div>

        <div 
          className="flex flex-nowrap items-center h-full transition-transform duration-100 ease-out will-change-transform pt-20"
          style={{ transform: `translate3d(${translateX}px, 0, 0)` }}
        >
          {modules.map((mod: any, i: number) => {
            const cardCenterPos = i * (windowWidth * 0.75) + (windowWidth * 0.75 / 2);
            const currentScrollCenter = -translateX + (windowWidth / 2);
            const distFromCenter = Math.abs(cardCenterPos - currentScrollCenter);
            const isFocal = distFromCenter < windowWidth * 0.5;

            return (
              <div 
                key={i} 
                className={`w-[75vw] flex-shrink-0 relative h-[60vh] mx-8 rounded-2xl border border-[#232328] bg-charcoal overflow-hidden transition-all duration-500 ease-in-out ${isFocal ? 'opacity-100 scale-100' : 'opacity-40 scale-[0.88]'}`}
              >
                <img 
                  src={mod.image || 'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=1200&q=80'} 
                  alt={mod.title} 
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-obsidian/60" />
                
                <div className="absolute inset-0 p-12 flex flex-col justify-end">
                  <div className="text-6xl mb-6">{mod.icon}</div>
                  <h3 className="text-4xl md:text-6xl font-display font-bold text-ivory mb-2">{mod.title}</h3>
                  <p className="text-titanium text-xl mb-4">{mod.stats}</p>
                  <p className="text-lg text-ivory max-w-2xl">{mod.description}</p>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-64 h-1 bg-[#232328] rounded-full overflow-hidden">
          <div 
            className="h-full bg-indigo transition-all duration-75"
            style={{ width: `${scrollProgress * 100}%` }}
          />
        </div>
      </div>
    </section>
  );
}
