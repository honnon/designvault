// Lucian UX/UI Prompt #447 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#447
'use client';

import { useTheme } from '@/context/ThemeContext';
import styles from './ThemeToggle.module.css';

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  return <button type="button" role="switch" aria-checked={theme === 'dark'} aria-label="Giao diện tối" title={theme === 'dark' ? 'Chuyển sang nền sáng' : 'Chuyển sang nền tối'} onClick={toggleTheme} className={`${styles.toggle} ${className}`}>
    <span className={styles.sky} />
    <span className={styles.night} />
    <svg className={styles.stars} viewBox="0 0 90 58" aria-hidden="true"><path d="M14 9Q14 14 19 14Q14 14 14 19Q14 14 9 14Q14 14 14 9Z" /><path d="M42 6Q42 10 46 10Q42 10 42 14Q42 10 38 10Q42 10 42 6Z" /><path d="M28 31Q28 35 32 35Q28 35 28 39Q28 35 24 35Q28 35 28 31Z" /><circle cx="50" cy="42" r="1.4" /><circle cx="68" cy="10" r="1.3" /><circle cx="76" cy="38" r="1" /></svg>
    <span className={styles.halo}><i /><i /><i /></span>
    <svg className={styles.clouds} viewBox="0 0 136 68" aria-hidden="true"><g fill="#CFE7FF"><circle cx="34" cy="46" r="18"/><circle cx="58" cy="36" r="20"/><circle cx="86" cy="40" r="18"/><circle cx="110" cy="28" r="21"/><circle cx="132" cy="40" r="18"/></g><g fill="#FFFFFF"><circle cx="22" cy="60" r="16"/><circle cx="46" cy="52" r="18"/><circle cx="74" cy="56" r="18"/><circle cx="98" cy="46" r="19"/><circle cx="124" cy="54" r="19"/></g></svg>
    <span className={styles.orb}><svg viewBox="0 0 62 62" aria-hidden="true"><circle cx="22" cy="24" r="6.5"/><circle cx="40" cy="38" r="8"/><circle cx="39" cy="18" r="3.6"/></svg></span>
  </button>;
}
