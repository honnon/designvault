'use client';
/* eslint-disable react-hooks/set-state-in-effect */

import React, { useEffect, useState, useRef } from 'react';

export default function ParallaxBackground() {
  const [scrollY, setScrollY] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const requestRef = useRef<number | null>(null);
  
  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    
    const handleMediaQueryChange = (e: MediaQueryListEvent) => {
      setPrefersReducedMotion(e.matches);
    };
    mediaQuery.addEventListener('change', handleMediaQueryChange);

    const handleScroll = () => {
      if (!requestRef.current) {
        requestRef.current = window.requestAnimationFrame(() => {
          setScrollY(window.scrollY);
          requestRef.current = null;
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      mediaQuery.removeEventListener('change', handleMediaQueryChange);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const gridTranslateY = prefersReducedMotion ? 0 : scrollY * 0.2;
  const shapesTranslateY = prefersReducedMotion ? 0 : scrollY * 0.6;

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes float {
          0% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-20px) rotate(5deg); }
          100% { transform: translateY(0px) rotate(0deg); }
        }
      `}} />
      
      {/* Layer 1: Grid Pattern */}
      <div 
        className="fixed inset-0 z-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: `
            repeating-linear-gradient(to right, transparent, transparent 59px, #232328 60px),
            repeating-linear-gradient(to bottom, transparent, transparent 59px, #232328 60px)
          `,
          backgroundSize: '60px 60px',
          transform: `translateY(-${gridTranslateY % 60}px)`,
          height: 'calc(100vh + 60px)',
          top: '-60px'
        }}
      />

      {/* Layer 2: Floating Shapes */}
      <div 
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          transform: `translateY(-${shapesTranslateY}px)`,
        }}
      >
        <div className="absolute top-[20%] left-[10%] w-12 h-12 rounded-full border border-white opacity-[0.05]" style={{ animation: 'float 15s ease-in-out infinite' }} />
        <div className="absolute top-[60%] left-[80%] w-16 h-16 border border-white opacity-[0.08]" style={{ animation: 'float 20s ease-in-out infinite reverse' }} />
        <div className="absolute top-[80%] left-[20%] w-8 h-8 rounded-full border border-[#6366F1] opacity-[0.1]" style={{ animation: 'float 18s ease-in-out infinite' }} />
        <div className="absolute top-[30%] left-[70%] w-0 h-0 border-l-[20px] border-l-transparent border-r-[20px] border-r-transparent border-b-[34.6px] border-b-[#06B6D4] opacity-[0.05]" style={{ animation: 'float 25s ease-in-out infinite' }} />
        <div className="absolute top-[90%] left-[60%] w-10 h-10 border border-white opacity-[0.06] rounded-lg" style={{ animation: 'float 22s ease-in-out infinite' }} />
      </div>

      {/* Layer 3: Noise Overlay */}
      <div 
        className="fixed inset-0 z-[1] pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Layer 4: Vignette */}
      <div 
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background: 'radial-gradient(circle at center, transparent 30%, rgba(0,0,0,0.5) 100%)',
        }}
      />
    </>
  );
}
