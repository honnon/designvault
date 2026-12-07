'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '@/types';
import { jsonMockAuthAdapter } from '@/services/authAdapter';
import {
  developmentMockAuthAdapter,
  type AuthResult,
  DEVELOPMENT_MOCK_AUTH_KEY,
  hasSupabaseAuthConfig,
  isLocalJsonAuthEnabled,
  isDevelopmentMockAuthEnabled,
} from '@/services/developmentMockAuthAdapter';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string, targetRole?: 'admin' | 'user' | 'member') => Promise<AuthResult>;
  loginDemo: () => Promise<AuthResult>;
  register: (name: string, email: string, password: string, returnTo?: string) => Promise<AuthResult>;
  updateProfile: (name: string) => Promise<AuthResult>;
  refreshUser: () => Promise<User | null>;
  logout: () => Promise<void>;
  updateUserQuota: (newQuota: number) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const useSupabaseAuth = hasSupabaseAuthConfig;
const useJsonServerAuth = useSupabaseAuth || isLocalJsonAuthEnabled;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const restore = async () => {
      try {
        const serverUser = useJsonServerAuth ? await jsonMockAuthAdapter.restore() : null;
        const restoredUser = serverUser ?? (isDevelopmentMockAuthEnabled && !useSupabaseAuth
          ? await developmentMockAuthAdapter.restore()
          : null);
        setUser(restoredUser);
      } catch (error) {
        console.error('Failed to restore auth session:', error);
      } finally {
        setIsLoading(false);
      }
    };
    void restore();

    if (!isDevelopmentMockAuthEnabled || useSupabaseAuth) return;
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
    const result = isDevelopmentMockAuthEnabled && !useSupabaseAuth
      ? await developmentMockAuthAdapter.login(email, password, targetRole)
      : await jsonMockAuthAdapter.login(email, password, targetRole);
    if (result.ok && result.user) setUser(result.user);
    return result;
  };

  const loginDemo = async (): Promise<AuthResult> => {
    if (!isDevelopmentMockAuthEnabled || useSupabaseAuth) {
      return { ok: false, error: 'Đăng nhập tài khoản demo chỉ khả dụng trong môi trường DEVELOPMENT.' };
    }
    const result = await developmentMockAuthAdapter.loginDemo();
    if (result.ok && result.user) setUser(result.user);
    return result;
  };

  const register = async (name: string, email: string, password: string, returnTo = '/explore'): Promise<AuthResult> => {
    const result = isDevelopmentMockAuthEnabled && !useSupabaseAuth
      ? await developmentMockAuthAdapter.register(name, email, password)
      : await jsonMockAuthAdapter.register(name, email, password, returnTo);
    if (result.ok && result.user) setUser(result.user);
    return result;
  };

  const updateProfile = async (name: string): Promise<AuthResult> => {
    const response=await fetch('/api/auth/profile',{method:'PATCH',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({name})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)return {ok:false,error:typeof data.error==='string'?data.error:'Không thể cập nhật hồ sơ.'};
    const profile=data.profile as User|undefined;
    if(!profile||profile.id!==user?.id)return {ok:false,error:'Phản hồi hồ sơ không hợp lệ.'};
    setUser(profile);return {ok:true,user:profile};
  };

  const refreshUser = useCallback(async (): Promise<User | null> => {
    const serverUser = useJsonServerAuth ? await jsonMockAuthAdapter.restore() : null;
    const currentUser = serverUser ?? (isDevelopmentMockAuthEnabled && !useSupabaseAuth
      ? await developmentMockAuthAdapter.restore()
      : null);
    setUser(currentUser);
    return currentUser;
  }, []);

  const logout = async () => {
    setUser(null);
    await Promise.all([
      ...(useJsonServerAuth ? [jsonMockAuthAdapter.logout().catch(() => undefined)] : []),
      ...(isDevelopmentMockAuthEnabled && !useSupabaseAuth ? [developmentMockAuthAdapter.logout().catch(() => undefined)] : []),
    ]);
  };

  const updateUserQuota = (newQuota: number) => {
    if (!user) return;
    setUser({ ...user, downloadQuota: newQuota });
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, loginDemo, register, updateProfile, refreshUser, logout, updateUserQuota }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}


