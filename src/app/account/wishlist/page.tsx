'use client';

import Link from 'next/link';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import AssetCard from '@/components/AssetCard';
import { useWishlist } from '@/context/WishlistContext';

export default function WishlistPage() {
  return (
    <RequireAuth>
      <main className="min-h-screen bg-[#08080A] text-white">
        <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
        <section className="mx-auto max-w-7xl px-6 pb-24 pt-36">
          <h1 className="font-serif text-5xl font-bold">Yêu thích</h1>
          <WishlistContent />
        </section>
      </main>
    </RequireAuth>
  );
}

function WishlistContent() {
  const { wishlist, isLoading, error, reload } = useWishlist();
  if (isLoading) return <p className="mt-10 text-[#8E8E93]">Đang tải danh sách yêu thích...</p>;
  if (error) {
    return (
      <div className="mt-10 rounded-2xl border border-rose-500/20 bg-[#121215] p-10 text-center">
        <p role="alert" className="text-rose-400">{error}</p>
        <button onClick={() => void reload()} className="mt-4 text-sm text-[#A5B4FC] underline">Thử lại</button>
      </div>
    );
  }
  if (!wishlist.length) {
    return <div className="mt-10 rounded-2xl border border-[#232328] p-16 text-center text-[#8E8E93]">Chưa có sản phẩm yêu thích. <Link href="/explore" className="text-white underline">Khám phá ngay</Link></div>;
  }
  return <div className="mt-10 grid gap-6 md:grid-cols-3">{wishlist.map((product) => <AssetCard key={product.id} asset={product} />)}</div>;
}
