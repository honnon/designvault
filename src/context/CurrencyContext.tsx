'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

type Currency = 'vnd' | 'usd';

interface CurrencyContextValue {
  currency: Currency;
  toggleCurrency: () => void;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);
const STORAGE_KEY = 'dv_currency';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrency] = useState<Currency>('vnd');

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'vnd' || stored === 'usd') setCurrency(stored);
  }, []);

  const toggleCurrency = useCallback(() => {
    setCurrency((current) => {
      const next = current === 'vnd' ? 'usd' : 'vnd';
      window.localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  return (
    <CurrencyContext.Provider value={{ currency, toggleCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error('useCurrency must be used within a CurrencyProvider');
  return context;
}
