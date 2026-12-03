'use client';
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState, useRef } from 'react';

export default function CustomCursor() {
  const [isTouch, setIsTouch] = useState(false);
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  
  const mouse = useRef({ x: 0, y: 0 });
  const outerPos = useRef({ x: 0, y: 0 });
  const innerPos = useRef({ x: 0, y: 0 });

  const [hoveredText, setHoveredText] = useState<string | null>(null);

  useEffect(() => {
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
      setIsTouch(true);
      return;
    }

    const onMouseMove = (e: MouseEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY };
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const interactive = target.closest('a, button, [data-cursor]');
      
      if (interactive) {
        const cursorText = interactive.getAttribute('data-cursor');
        setHoveredText(cursorText || '');
        if (outerRef.current) {
          outerRef.current.style.transform = `translate(-50%, -50%) scale(1.5)`;
        }
      } else {
        setHoveredText(null);
        if (outerRef.current) {
          outerRef.current.style.transform = `translate(-50%, -50%) scale(1)`;
        }
      }
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseover', onMouseOver);

    let animationFrameId: number;
    
    const render = () => {
      outerPos.current.x += (mouse.current.x - outerPos.current.x) * 0.15;
      outerPos.current.y += (mouse.current.y - outerPos.current.y) * 0.15;
      
      innerPos.current.x += (mouse.current.x - innerPos.current.x) * 0.25;
      innerPos.current.y += (mouse.current.y - innerPos.current.y) * 0.25;

      if (outerRef.current) {
        outerRef.current.style.left = `${outerPos.current.x}px`;
        outerRef.current.style.top = `${outerPos.current.y}px`;
      }
      
      if (innerRef.current) {
        innerRef.current.style.left = `${innerPos.current.x}px`;
        innerRef.current.style.top = `${innerPos.current.y}px`;
      }

      animationFrameId = requestAnimationFrame(render);
    };
    
    render();

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseover', onMouseOver);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  if (isTouch) return null;

  return (
    <>
      <div 
        ref={outerRef}
        className="fixed top-0 left-0 w-10 h-10 border border-[#6366F1] rounded-full pointer-events-none z-[9998] mix-blend-difference flex items-center justify-center transition-transform duration-300 ease-out"
        style={{ transform: 'translate(-50%, -50%) scale(1)' }}
      >
        {hoveredText && (
          <span 
            ref={textRef}
            className="text-[10px] uppercase font-bold text-[#6366F1] tracking-wider absolute whitespace-nowrap"
            style={{ opacity: hoveredText ? 1 : 0, transition: 'opacity 0.2s' }}
          >
            {hoveredText}
          </span>
        )}
      </div>
      <div 
        ref={innerRef}
        className="fixed top-0 left-0 w-2 h-2 bg-white rounded-full pointer-events-none z-[9998] transition-opacity duration-300 ease-out"
        style={{ transform: 'translate(-50%, -50%)', opacity: hoveredText ? 0 : 1 }}
      />
    </>
  );
}
