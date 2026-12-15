// Lucian UX/UI Prompt #449 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#449
'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './CatalogPagination.module.css';

interface CatalogPaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

function getSlots(page: number, total: number): Array<number | null> {
  if (total <= 7) {
    const leftPadding = Math.floor((7 - total) / 2);
    return [...Array<number>(leftPadding).fill(0), ...Array.from({ length: total }, (_, index) => index + 1), ...Array<number>(7 - total - leftPadding).fill(0)];
  }
  if (page <= 4) return [1, 2, 3, 4, 5, null, total];
  if (page >= total - 3) return [1, null, total - 4, total - 3, total - 2, total - 1, total];
  return [1, null, page - 1, page, page + 1, null, total];
}

function AnimatedSlot({ value, backward, current, onSelect }: { value: number | null; backward: boolean; current: boolean; onSelect: (value: number) => void }) {
  const previous = useRef(value);
  const [outgoing, setOutgoing] = useState<number | null | undefined>();

  useEffect(() => {
    if (previous.current === value) return;
    setOutgoing(previous.current);
    previous.current = value;
    const timer = window.setTimeout(() => setOutgoing(undefined), 320);
    return () => window.clearTimeout(timer);
  }, [value]);

  return <button
    type="button"
    className={`${styles.slot} ${value === null ? styles.dots : ''} ${backward ? styles.backward : ''}`}
    disabled={value === null || value === 0}
    aria-hidden={value === null || value === 0 ? true : undefined}
    aria-label={value === null || value === 0 ? undefined : `Trang ${value}`}
    aria-current={current ? 'page' : undefined}
    tabIndex={value === null || value === 0 ? -1 : undefined}
    onClick={() => { if (value !== null && value !== 0) onSelect(value); }}
  >
    {outgoing !== undefined && <span className={styles.outgoing} aria-hidden="true">{outgoing === 0 ? '' : outgoing ?? '…'}</span>}
    <span key={value ?? 'dots'} className={outgoing !== undefined ? styles.incoming : undefined}>{value === 0 ? '' : value ?? '…'}</span>
  </button>;
}

export default function CatalogPagination({ page, totalPages, onPageChange }: CatalogPaginationProps) {
  const [backward, setBackward] = useState(false);
  const [motionKey, setMotionKey] = useState(0);
  const pillRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!motionKey || !pillRef.current) return;
    const pill = pillRef.current;
    pill.classList.remove(styles.squeeze);
    void pill.offsetWidth;
    pill.classList.add(styles.squeeze);
    const timer = window.setTimeout(() => pill.classList.remove(styles.squeeze), 550);
    return () => window.clearTimeout(timer);
  }, [motionKey]);
  if (totalPages <= 1) return null;

  const currentPage = Math.max(1, Math.min(totalPages, page));
  const slots = getSlots(currentPage, totalPages);
  const activeIndex = slots.indexOf(currentPage);

  function go(nextPage: number) {
    const next = Math.max(1, Math.min(totalPages, nextPage));
    if (next === currentPage) return;
    setBackward(next < currentPage);
    setMotionKey((key) => key + 1);
    onPageChange(next);
  }

  return <div className={styles.root}>
    <nav className={styles.nav} aria-label="Phân trang tài nguyên">
      <button type="button" className={styles.arrow} disabled={currentPage === 1} aria-label="Trang trước" onClick={() => go(currentPage - 1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg></button>
      <div className={styles.slots}>
        <span ref={pillRef} className={styles.pill} style={{ transform: `translateX(${activeIndex * 34}px)` }} aria-hidden="true" />
        {slots.map((value, index) => <AnimatedSlot key={index} value={value} backward={backward} current={value === currentPage} onSelect={go} />)}
      </div>
      <button type="button" className={styles.arrow} disabled={currentPage === totalPages} aria-label="Trang sau" onClick={() => go(currentPage + 1)}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg></button>
    </nav>
    <p className={styles.live} role="status" aria-live="polite">Trang {currentPage} trên {totalPages}</p>
  </div>;
}
