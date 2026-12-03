'use client';
/* eslint-disable react-hooks/set-state-in-effect */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Product } from '@/types';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';

interface WishlistContextType {
  wishlist: Product[];
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
  wishlistCount: number;
  isLoading: boolean;
  error: string;
  reload: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const { toast } = useToast();
  const { user, isLoading: isAuthLoading } = useAuth();

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/wishlist', { credentials: 'include' });
      if (!response.ok) throw new Error(response.status === 401 ? 'Vui lòng đăng nhập để xem danh sách yêu thích.' : 'Không thể tải danh sách yêu thích.');
      const data = await response.json();
      setWishlist(Array.isArray(data.products) ? data.products : []);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể tải danh sách yêu thích.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!user) {
      setWishlist([]);
      setError('');
      setIsLoading(false);
      return;
    }
    void reload();
  }, [isAuthLoading, reload, user]);

  const toggleWishlist = async (product: Product) => {
    const exists = wishlist.some(p => p.id === product.id);
    if (exists) {
      const response = await fetch(`/api/wishlist/${product.id}`, { method: 'DELETE', credentials: 'include' });
      if (!response.ok) { setError('Không thể cập nhật yêu thích. Vui lòng đăng nhập lại.'); toast('error', 'Không thể cập nhật yêu thích', 'Vui lòng đăng nhập.'); return; }
      setWishlist((current) => current.filter(p => p.id !== product.id));
      setError('');
      toast('info', 'Đã xóa khỏi danh sách yêu thích', product.title);
    } else {
      const response = await fetch(`/api/wishlist/${product.id}`, { method: 'POST', credentials: 'include' });
      if (!response.ok) { setError('Không thể cập nhật yêu thích. Vui lòng đăng nhập lại.'); toast('error', 'Không thể cập nhật yêu thích', 'Vui lòng đăng nhập.'); return; }
      setWishlist((current) => [...current, product]);
      setError('');
      toast('success', 'Đã thêm vào danh sách yêu thích', product.title);
    }
  };

  const isInWishlist = (productId: string) => {
    return wishlist.some(p => p.id === productId);
  };

  return (
    <WishlistContext.Provider value={{ wishlist, toggleWishlist, isInWishlist, wishlistCount: wishlist.length, isLoading, error, reload }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
