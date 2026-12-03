'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@/types';
import { jsonMockAuthAdapter } from '@/services/authAdapter';
import {
  developmentMockAuthAdapter,
  type AuthResult,
  DEVELOPMENT_MOCK_AUTH_KEY,
  isDevelopmentMockAuthEnabled,
} from '@/services/developmentMockAuthAdapter';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string, targetRole?: 'admin' | 'user' | 'member') => Promise<AuthResult>;
  loginDemo: () => Promise<AuthResult>;
  loginDemoAdmin: () => Promise<AuthResult>;
  register: (name: string, email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  updateUserQuota: (newQuota: number) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const restore = async () => {
      try {
        const serverUser = await jsonMockAuthAdapter.restore();
        setUser(serverUser ?? (isDevelopmentMockAuthEnabled ? await developmentMockAuthAdapter.restore() : null));
      } catch (error) {
        console.error('Failed to restore auth session:', error);
      } finally {
        setIsLoading(false);
      }
    };
    void restore();

    if (!isDevelopmentMockAuthEnabled) return;
    const syncStorage = (event: StorageEvent) => {
      if (event.key !== DEVELOPMENT_MOCK_AUTH_KEY) return;
      void developmentMockAuthAdapter.restore().then(setUser).catch((error: unknown) => {
        console.error('Failed to sync development mock auth session:', error);
      });
    };
    window.addEventListener('storage', syncStorage);
    return () => window.removeEventListener('storage', syncStorage);
  }, []);

  const login = async (email: string, password: string, targetRole?: 'admin' | 'user' | 'member'): Promise<AuthResult> => {
    const adapter = isDevelopmentMockAuthEnabled && targetRole !== 'admin' ? developmentMockAuthAdapter : jsonMockAuthAdapter;
    const result = await adapter.login(email, password, targetRole);
    if (result.ok && result.user) setUser(result.user);
    return result;
  };

  const loginDemo = async (): Promise<AuthResult> => {
    if (!isDevelopmentMockAuthEnabled) {
      return { ok: false, error: 'Đăng nhập tài khoản demo chỉ khả dụng trong môi trường DEVELOPMENT.' };
    }
    const result = await developmentMockAuthAdapter.loginDemo();
    if (result.ok && result.user) setUser(result.user);
    return result;
  };

  const register = async (name: string, email: string, password: string): Promise<AuthResult> => {
    const result = await (isDevelopmentMockAuthEnabled ? developmentMockAuthAdapter : jsonMockAuthAdapter).register(name, email, password);
    if (result.ok && result.user) setUser(result.user);
    return result;
  };

  const logout = async () => {
    setUser(null);
    await Promise.all([
      jsonMockAuthAdapter.logout().catch(() => undefined),
      ...(isDevelopmentMockAuthEnabled ? [developmentMockAuthAdapter.logout().catch(() => undefined)] : []),
    ]);
  };

  const updateUserQuota = (newQuota: number) => {
    if (!user) return;
    setUser({ ...user, downloadQuota: newQuota });
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, loginDemo, register, logout, updateUserQuota }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}


