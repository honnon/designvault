'use client';
import { MouseEvent } from 'react';
import Link from 'next/link';

interface MagneticButtonProps {
  children: React.ReactNode;
  className?: string;
  href?: string;
  onClick?: () => void;
  cursorText?: string;
}

export default function MagneticButton({ children, className = '', href, onClick, cursorText }: MagneticButtonProps) {
  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    const maxOffset = 8;
    const distance = Math.sqrt(x * x + y * y);
    const radius = 80;

    if (distance < radius) {
      const moveX = (x / distance) * maxOffset;
      const moveY = (y / distance) * maxOffset;
      el.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
    } else {
      el.style.transform = `translate3d(0, 0, 0)`;
    }
  };

  const handleMouseLeave = (e: MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.transform = `translate3d(0, 0, 0)`;
  };

  const commonProps = {
    className: `inline-block transition-transform duration-300 ease-out will-change-transform ${className}`,
    onMouseMove: handleMouseMove,
    onMouseLeave: handleMouseLeave,
    'data-cursor': cursorText,
    onClick
  };

  if (href) {
    return (
      <Link href={href} {...commonProps}>
        {children}
      </Link>
    );
  }

  return (
    <button {...commonProps}>
      {children}
    </button>
  );
}
