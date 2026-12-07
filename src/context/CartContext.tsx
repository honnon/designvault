'use client';
/* eslint-disable react-hooks/set-state-in-effect */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product, CartItem } from '@/types';
import { useToast } from './ToastContext';

interface CartContextType {
  cart: CartItem[];
  isHydrated: boolean;
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getTotals: (currency: 'vnd' | 'usd') => { subtotal: number; discount: number; total: number; formattedTotal: string };
  itemCount: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    try {
      const storedCart = localStorage.getItem('dv_cart');
      if (storedCart) {
        const parsedCart: unknown = JSON.parse(storedCart);
        if (Array.isArray(parsedCart)) setCart(parsedCart as CartItem[]);
      }
    } catch (e) {
      console.error('Failed to load cart from storage:', e);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  const saveCart = (newCart: CartItem[]) => {
    setCart(newCart);
    try {
      localStorage.setItem('dv_cart', JSON.stringify(newCart));
    } catch (e) {
      console.error('Failed to save cart:', e);
    }
  };

  const addToCart = (product: Product) => {
    const alreadyInCart = cart.some((item) => item.product.id === product.id);
    const updatedCart = alreadyInCart
      ? cart.map((item) => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      : [...cart, { product, quantity: 1 }];
    saveCart(updatedCart);
    toast('success', 'Đã thêm vào giỏ hàng', product.title);
  };

  const removeFromCart = (productId: string) => {
    const item = cart.find(i => i.product.id === productId);
    const updatedCart = cart.filter(i => i.product.id !== productId);
    saveCart(updatedCart);
    if (item) {
      toast('info', 'Đã xóa khỏi giỏ hàng', item.product.title);
    }
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const updatedCart = cart.map(item => 
      item.product.id === productId ? { ...item, quantity } : item
    );
    saveCart(updatedCart);
  };

  const clearCart = () => {
    saveCart([]);
  };

  const getTotals = (currency: 'vnd' | 'usd') => {
    const subtotal = cart.reduce((acc, item) => {
      const priceVal = currency === 'vnd' ? (item.product.price.rawVnd ?? 0) : (item.product.price.rawUsd ?? 0);
      return acc + (priceVal * item.quantity);
    }, 0);

    const discount = 0; // Discount code hook
    const total = Math.max(0, subtotal - discount);

    const formattedTotal = currency === 'vnd' 
      ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(total)
      : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(total);

    return { subtotal, discount, total, formattedTotal };
  };

  const itemCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <CartContext.Provider value={{ cart, isHydrated, addToCart, removeFromCart, updateQuantity, clearCart, getTotals, itemCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
