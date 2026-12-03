'use client';

import Link from 'next/link';
import Header from '@/components/Header';
import { useCart } from '@/context/CartContext';

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, getTotals } = useCart();
  const totals = getTotals('vnd');
  return <main className="min-h-screen bg-[#08080A] text-white"><Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} /><section className="mx-auto max-w-5xl px-6 pb-24 pt-36"><h1 className="font-serif text-5xl font-bold">Giỏ hàng</h1>{cart.length === 0 ? <div className="mt-12 rounded-2xl border border-[#232328] p-16 text-center"><p className="text-[#8E8E93]">Giỏ hàng của bạn đang trống.</p><Link href="/explore" className="mt-6 inline-block rounded-full bg-white px-6 py-3 text-sm font-bold text-black">Khám phá sản phẩm</Link></div> : <div className="mt-12 space-y-4">{cart.map(({ product, quantity }) => <div key={product.id} className="flex flex-col gap-4 rounded-2xl border border-[#232328] bg-[#121215] p-4 md:flex-row md:items-center"><img src={product.thumbnail} alt="" className="h-24 w-32 rounded-lg object-cover" /><div className="flex-1"><h2 className="font-semibold">{product.title}</h2><p className="mt-1 text-[#6366F1]">{product.price.vnd}</p></div><div className="flex items-center gap-3"><button onClick={() => updateQuantity(product.id, quantity - 1)} className="h-8 w-8 rounded border border-[#232328]">−</button><span>{quantity}</span><button onClick={() => updateQuantity(product.id, quantity + 1)} className="h-8 w-8 rounded border border-[#232328]">+</button></div><button onClick={() => removeFromCart(product.id)} className="text-sm text-[#8E8E93] hover:text-white">Xóa</button></div>)}<div className="flex flex-col items-end gap-5 border-t border-[#232328] pt-6 text-xl">Tổng: <strong className="text-[#6366F1]">{totals.formattedTotal}</strong><Link href="/checkout" className="rounded-full bg-white px-6 py-3 text-sm font-bold text-black">Tiến hành thanh toán</Link></div><Link href="/explore" className="inline-block text-sm text-[#8E8E93] underline">← Tiếp tục mua sắm</Link></div>}</section></main>;
}
