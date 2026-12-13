// Lucian UX/UI Prompt #056 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#056
'use client';

import type { CSSProperties, KeyboardEvent } from 'react';
import styles from './PricingMotion.module.css';

export type PricingCycle = 'month' | 'year';

export function PricingCycleToggle({ cycle, onChange }: { cycle: PricingCycle; onChange: (cycle: PricingCycle) => void }) {
  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const next = event.key === 'ArrowRight' || event.key === 'End' ? 'year'
      : event.key === 'ArrowLeft' || event.key === 'Home' ? 'month' : null;
    if (!next) return;
    event.preventDefault();
    onChange(next);
    document.getElementById(`pricing-cycle-${next}`)?.focus();
  }

  return <div className={styles.toggle} role="radiogroup" aria-label="Cách hiển thị giá">
    <span className={`${styles.knob} ${cycle === 'year' ? styles.knobYear : ''}`} aria-hidden="true" />
    <button id="pricing-cycle-month" type="button" role="radio" aria-checked={cycle === 'month'} tabIndex={cycle === 'month' ? 0 : -1} onClick={() => onChange('month')} onKeyDown={handleKeyDown}>Theo tháng</button>
    <button id="pricing-cycle-year" type="button" role="radio" aria-checked={cycle === 'year'} tabIndex={cycle === 'year' ? 0 : -1} onClick={() => onChange('year')} onKeyDown={handleKeyDown}>12 tháng <span key={cycle} className={`${styles.badge} ${cycle === 'year' ? styles.wiggle : ''}`}>x12</span></button>
  </div>;
}

export function RollingPrice({ value }: { value: number }) {
  const formatted = new Intl.NumberFormat('vi-VN').format(value);
  return <span className={styles.price} role="text" aria-label={`${formatted} đồng`}>
    <span className={styles.digits} aria-hidden="true">{Array.from(formatted).map((character, index) => {
      const digitsToRight = formatted.slice(index + 1).replace(/\D/g, '').length;
      if (!/\d/.test(character)) return <span className={styles.separator} key={`separator-${digitsToRight}`}>{character}</span>;
      return <span className={styles.digitWindow} key={`digit-${digitsToRight}`}>
        <span className={styles.digitColumn} style={{ '--digit': character, '--order': index } as CSSProperties}>
          {Array.from({ length: 10 }, (_, number) => <span key={number}>{number}</span>)}
        </span>
      </span>;
    })}</span><span className={styles.currency} aria-hidden="true">₫</span>
  </span>;
}

export { styles as pricingMotionStyles };
