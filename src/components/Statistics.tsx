'use client';

import React, { useEffect, useRef, useState } from 'react';

const statsData = [
  { value: 1200, suffix: '+', label: 'TÀI NGUYÊN THIẾT KẾ CAO CẤP', format: 'number' },
  { value: 45000, suffix: '+', label: 'NHÀ THIẾT KẾ & STUDIO TIN DÙNG', format: 'number' },
  { value: 99.4, suffix: '%', label: 'ĐÁNH GIÁ 5 SAO', format: 'percent' },
  { value: 100, suffix: '%', label: 'CẬP NHẬT TRỌN ĐỜI', format: 'percent' },
];

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function StatCard({ stat }: { stat: typeof statsData[0] }) {
  const [currentValue, setCurrentValue] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          let startTime: number;
          const duration = 2000;

          const step = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const progress = timestamp - startTime;
            const percentage = Math.min(progress / duration, 1);
            const easedProgress = easeOutCubic(percentage);
            
            setCurrentValue(easedProgress * stat.value);

            if (progress < duration) {
              requestAnimationFrame(step);
            } else {
              setCurrentValue(stat.value);
            }
          };
          
          requestAnimationFrame(step);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [stat.value]);

  const displayValue = stat.format === 'percent'
    ? currentValue.toFixed(1)
    : Math.floor(currentValue).toLocaleString('vi-VN');

  return (
    <div 
      ref={ref}
      className="relative p-8 rounded-2xl bg-white/5 backdrop-blur-sm border-t border-indigo/30 text-center"
      style={{ boxShadow: 'inset 0 1px 0 rgba(99,102,241,0.2), 0 -2px 20px rgba(99,102,241,0.3)' }}
    >
      <div className="text-6xl md:text-8xl font-display font-bold text-ivory mb-4 flex items-baseline justify-center">
        <span>{displayValue}</span>
        <span className="text-3xl md:text-5xl text-indigo ml-1">{stat.suffix}</span>
      </div>
      <p className="text-xs uppercase tracking-[0.2em] text-titanium font-semibold">
        {stat.label}
      </p>
    </div>
  );
}

export default function Statistics() {
  return (
    <section className="py-32 bg-obsidian text-ivory px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
          {statsData.map((stat, idx) => (
            <StatCard key={idx} stat={stat} />
          ))}
        </div>
      </div>
    </section>
  );
}
