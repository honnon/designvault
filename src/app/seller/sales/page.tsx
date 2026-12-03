'use client';

import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { UI_STRINGS } from '@/constants/ui-strings';

function SalesContent() {
  const [sales, setSales] = useState<{ id: string; totalVnd: number; createdAt: string }[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { fetch('/api/seller/sales').then((response) => response.ok ? response.json() : Promise.reject()).then((data) => setSales(data.sales ?? [])).catch(() => setError('Không thể tải doanh số.')); }, []);
  return <main className="min-h-screen bg-[#08080A] text-white"><Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} /><section className="mx-auto max-w-6xl px-6 pb-24 pt-36"><p className="text-xs uppercase tracking-widest text-[#06B6D4]">SELLER STUDIO</p><h1 className="mt-3 font-serif text-5xl font-bold">Doanh số</h1><p className="mt-4 text-amber-300">{UI_STRINGS.payoutNotImplemented}</p>{error && <p className="mt-6 text-rose-300">{error}</p>}<div className="mt-10 divide-y divide-[#232328] rounded-2xl border border-[#232328] bg-[#121215] p-6">{sales.map((sale) => <div key={sale.id} className="flex justify-between py-4"><span>{sale.id}</span><span>{sale.totalVnd.toLocaleString('vi-VN')}₫</span></div>)}{!sales.length && !error && <p className="text-[#8E8E93]">Chưa có doanh số.</p>}</div></section></main>;
}

export default function SellerSalesPage() { return <RequireAuth><SalesContent /></RequireAuth>; }
