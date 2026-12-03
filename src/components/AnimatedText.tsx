'use client';
import { useEffect, useRef, ElementType } from 'react';

interface AnimatedTextProps {
  children: string;
  className?: string;
  tag?: ElementType;
  delay?: number;
  stagger?: number;
}

export default function AnimatedText({ children, className = '', tag: Tag = 'p', delay = 0, stagger = 0.05 }: AnimatedTextProps) {
  const containerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const spans = entry.target.querySelectorAll('.animated-word');
          const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          
          spans.forEach((span, index) => {
            const htmlSpan = span as HTMLElement;
            if (prefersReducedMotion) {
              htmlSpan.style.opacity = '1';
              htmlSpan.style.transform = 'translateY(0)';
              htmlSpan.style.transition = 'none';
            } else {
              setTimeout(() => {
                htmlSpan.style.opacity = '1';
                htmlSpan.style.transform = 'translateY(0)';
              }, (delay + index * stagger) * 1000);
            }
          });
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, [delay, stagger]);

  const words = children.split(' ');

  return (
    <Tag ref={containerRef} className={`${className} flex flex-wrap`}>
      {words.map((word, i) => (
        <span key={i} className="overflow-hidden inline-block mr-[0.25em] last:mr-0">
          <span 
            className="animated-word inline-block opacity-0 translate-y-full transition-all duration-700 cubic-bezier(0.215, 0.610, 0.355, 1.000)"
          >
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
}
