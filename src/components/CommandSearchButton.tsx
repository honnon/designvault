// Lucian UX/UI Prompt #471 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#471
'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import styles from './CommandSearchButton.module.css';

const subscribePlatform = () => () => {};
const getMacPlatform = () => /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent);

export default function CommandSearchButton({ onActivate, className = '' }: { onActivate: () => void; className?: string }) {
  const mac = useSyncExternalStore(subscribePlatform, getMacPlatform, () => false);
  const [modifierHeld, setModifierHeld] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [hit, setHit] = useState(0);

  const activate = useCallback(() => {
    setHit((value) => value + 1);
    onActivate();
  }, [onActivate]);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === 'Meta' || event.key === 'Control') setModifierHeld(true);
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        if (!event.repeat) activate();
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      if (event.key === 'Meta' || event.key === 'Control') setModifierHeld(false);
    };
    const reset = () => { setModifierHeld(false); setPressed(false); };
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', reset);
    return () => { window.removeEventListener('keydown', keyDown); window.removeEventListener('keyup', keyUp); window.removeEventListener('blur', reset); };
  }, [activate]);

  return <div className={className}>
    <button id="site-command-search" type="button" aria-label="Tìm kiếm tài nguyên" aria-keyshortcuts={mac ? 'Meta+K' : 'Control+K'} onClick={activate} onPointerDown={() => setPressed(true)} onPointerUp={() => setPressed(false)} onPointerLeave={() => setPressed(false)} className={`${styles.button} ${pressed ? styles.pressed : ''} ${hit ? styles.hit : ''}`}>
      <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4.5 4.5"/></svg>
      <span className={styles.label}>Tìm kiếm tài nguyên...</span>
      <span className={styles.keys} aria-hidden="true"><kbd className={`${styles.key} ${mac ? '' : styles.keyWide} ${modifierHeld || pressed ? styles.keyDown : ''}`}><span>{mac ? '⌘' : 'Ctrl'}</span></kbd><kbd className={`${styles.key} ${pressed ? styles.keyDown : modifierHeld ? styles.keyAsk : ''}`}><span>K</span></kbd></span>
      {hit > 0 && <span key={hit} className={styles.ripple} aria-hidden="true" />}
    </button>
  </div>;
}
