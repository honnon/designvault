// Lucian UX/UI Prompt #401 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#401
'use client';

import { useState, type MouseEvent as ReactMouseEvent } from 'react';
import styles from './GoogleSignInButton.module.css';

export default function GoogleSignInButton({
  returnTo,
  label = 'Đăng nhập bằng Google',
}: {
  returnTo: string;
  label?: string;
}) {
  const [connecting, setConnecting] = useState(false);

  function startGoogleSignIn(event: ReactMouseEvent<HTMLAnchorElement>) {
    if (connecting) { event.preventDefault(); return; }
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    setConnecting(true);
    const target = new URL(`/api/auth/google?returnTo=${encodeURIComponent(returnTo)}`, window.location.origin);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => { window.location.href = target.href; }, reducedMotion ? 0 : 420);
  }

  return (
    <a href={`/api/auth/google?returnTo=${encodeURIComponent(returnTo)}`} onClick={startGoogleSignIn} aria-busy={connecting} aria-disabled={connecting} className={`${styles.button} ${connecting ? styles.connecting : ''}`}>
      <span className={styles.icon} aria-hidden="true">
        {connecting ? <span className={styles.spinner} /> : <GoogleMark />}
      </span>
      <span>{connecting ? 'Đang kết nối…' : label}</span>
    </a>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={styles.googleMark}>
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.2A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18Z" />
      <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.2c1.6-4.8 6.1-8.4 11.4-8.4Z" />
    </svg>
  );
}
