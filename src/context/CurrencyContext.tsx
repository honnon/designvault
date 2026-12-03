'use client';

import { createContext, useCallback, useContext, useSyncExternalStore } from 'react';

type Currency = 'vnd' | 'usd';

interface CurrencyContextValue {
  currency: Currency;
  toggleCurrency: () => void;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);
const STORAGE_KEY = 'dv_currency';
const CHANGE_EVENT = 'dv_currency_change';

function getCurrencySnapshot(): Currency {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === 'usd' ? 'usd' : 'vnd';
}

function getServerCurrencySnapshot(): Currency {
  return 'vnd';
}

function subscribeToCurrency(onStoreChange: () => void): () => void {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener(CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener(CHANGE_EVENT, onStoreChange);
  };
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const currency = useSyncExternalStore(subscribeToCurrency, getCurrencySnapshot, getServerCurrencySnapshot);

  const toggleCurrency = useCallback(() => {
    const next = currency === 'vnd' ? 'usd' : 'vnd';
    window.localStorage.setItem(STORAGE_KEY, next);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [currency]);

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
