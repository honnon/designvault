'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { ToastMessage } from '@/types';
import { AnimatePresence, motion } from 'framer-motion';

interface ToastContextType {
  toast: (type: ToastMessage['type'], title: string, message?: string) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = useCallback((type: ToastMessage['type'], title: string, message?: string) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    const newToast: ToastMessage = { id, type, title, message };
    setToasts(prev => [...prev, newToast]);
    setTimeout(() => removeToast(id), 4000);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ toast, removeToast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none max-w-sm w-full px-4">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.9 }}
              className={`pointer-events-auto p-4 rounded-xl border backdrop-blur-xl shadow-2xl flex items-start gap-3 ${
                t.type === 'success' 
                  ? 'bg-[#121215]/95 border-emerald-500/40 text-emerald-400' 
                  : t.type === 'error'
                  ? 'bg-[#121215]/95 border-rose-500/40 text-rose-400'
                  : t.type === 'warning'
                  ? 'bg-[#121215]/95 border-amber-500/40 text-amber-400'
                  : 'bg-[#121215]/95 border-[#6366F1]/40 text-[#6366F1]'
              }`}
            >
              <span className="text-xl flex-shrink-0">
                {t.type === 'success' && '✓'}
                {t.type === 'error' && '✕'}
                {t.type === 'warning' && '⚠️'}
                {t.type === 'info' && 'ℹ️'}
              </span>
              <div className="flex-1">
                <h4 className="font-semibold text-sm text-[#FAFAFA] leading-tight">{t.title}</h4>
                {t.message && <p className="text-xs text-[#8E8E93] mt-1 leading-snug">{t.message}</p>}
              </div>
              <button 
                onClick={() => removeToast(t.id)} 
                className="text-[#8E8E93] hover:text-[#FAFAFA] text-xs font-bold"
              >
                ✕
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
