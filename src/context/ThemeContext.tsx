'use client';

import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';

export type SiteTheme = 'dark' | 'light';

const ThemeContext = createContext<{ theme: SiteTheme; toggleTheme: () => void } | null>(null);
const STORAGE_KEY = 'designvault-theme';
const THEME_CHANGE = 'designvault-theme-change';

function subscribe(callback: () => void) {
  const syncStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    document.documentElement.dataset.theme = getTheme();
    callback();
  };
  window.addEventListener('storage', syncStorage);
  window.addEventListener(THEME_CHANGE, callback);
  return () => {
    window.removeEventListener('storage', syncStorage);
    window.removeEventListener(THEME_CHANGE, callback);
  };
}

function getTheme(): SiteTheme {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getTheme, (): SiteTheme => 'dark');

  const toggleTheme = useCallback(() => {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* Storage can be disabled. */ }
    window.dispatchEvent(new Event(THEME_CHANGE));
  }, []);

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}
