'use client';
import { useState, useEffect, useCallback, useRef } from 'react';

interface PreloaderProps {
  onComplete?: () => void;
}

export default function Preloader({ onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [isHidden, setIsHidden] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const finishLoading = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.style.transition = 'transform 1s cubic-bezier(0.76, 0, 0.24, 1)';
      containerRef.current.style.transform = 'translateY(-100%)';
      setTimeout(() => {
        setIsHidden(true);
        if (onComplete) onComplete();
      }, 1000);
    }
  }, [onComplete]);

  useEffect(() => {
    let startTime: number | null = null;
    const duration = 2000;
    const fallbackFinish = window.setTimeout(finishLoading, 2600);
    
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const currentProgress = Math.min((elapsed / duration) * 100, 100);
      
      setProgress(currentProgress);
      
      if (currentProgress < 100) {
        requestAnimationFrame(animate);
      } else {
        setTimeout(finishLoading, 400);
      }
    };
    
    requestAnimationFrame(animate);
    return () => window.clearTimeout(fallbackFinish);
  }, [finishLoading]);

  if (isHidden) return null;

  const brand = 'DESIGNVAULT'.split('');

  return (
    <div 
      ref={containerRef}
      data-testid="site-preloader"
      className="fixed inset-0 z-[9999] bg-[#08080A] flex flex-col items-center justify-center overflow-hidden"
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#6366F1]/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="relative z-10 text-center flex flex-col items-center justify-center flex-1">
        <h1 className="text-[#FAFAFA] text-5xl md:text-7xl font-bold tracking-widest font-serif overflow-hidden flex gap-2">
          {brand.map((letter, i) => (
            <span
              key={i}
              className="inline-block animate-[slideUp_0.8s_cubic-bezier(0.16,1,0.3,1)_forwards]"
              style={{
                opacity: 0,
                transform: 'translateY(100%)',
                animationDelay: `${i * 0.05 + 0.2}s`
              }}
            >
              {letter}
            </span>
          ))}
        </h1>
        <div 
          className="text-[#8E8E93] text-sm md:text-base tracking-[0.3em] uppercase mt-4 animate-[fadeIn_1s_ease_forwards]"
          style={{ opacity: 0, animationDelay: '1s' }}
        >
          Kho Tài Nguyên Thiết Kế Cao Cấp
        </div>
      </div>

      <div className="w-full absolute bottom-12 md:bottom-24 px-8 md:px-24 flex flex-col items-center">
        <div className="text-[#FAFAFA] text-7xl md:text-9xl font-mono font-light tracking-tighter tabular-nums leading-none">
          {Math.floor(progress)}%
        </div>
        <div className="w-full max-w-sm h-px bg-[#FAFAFA]/20 mt-8 relative overflow-hidden">
          <div 
            className="absolute top-0 left-0 h-full bg-[#FAFAFA] transition-all duration-100 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
      
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideUp {
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          to { opacity: 1; }
        }
      `}} />
    </div>
  );
}
