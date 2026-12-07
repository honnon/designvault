'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import AssetCard from '@/components/AssetCard';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import type { Product, Review } from '@/types';
import { rememberProduct } from '@/services/recentlyViewed';
import { UI_STRINGS } from '@/constants/ui-strings';

export default function ProductDetailClient({
  product,
  relatedProducts = [],
}: {
  product: Product;
  relatedProducts?: Product[];
}) {
  const [activeImage, setActiveImage] = useState(product.gallery[0] ?? product.thumbnail);
  const [currency, setCurrency] = useState<'vnd' | 'usd'>('vnd');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewLoading, setReviewLoading] = useState(true);
  const [reviewLoadError, setReviewLoadError] = useState('');
  const [claimingFree, setClaimingFree] = useState(false);
  const [freeClaimMessage, setFreeClaimMessage] = useState('');
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { user, isLoading: authLoading } = useAuth();
  const [canReview, setCanReview] = useState(false);
  const [reviewEligibilityLoading, setReviewEligibilityLoading] = useState(true);
  const router = useRouter();
  const related = relatedProducts;

  useEffect(() => {
    let active = true;
    fetch(`/api/reviews?productId=${product.id}`)
      .then((response) => {
        if (!response.ok) throw new Error('Không thể tải đánh giá.');
        return response.json();
      })
      .then((data) => {
        if (active) setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      })
      .catch((error: unknown) => {
        if (active) setReviewLoadError(error instanceof Error ? error.message : 'Không thể tải đánh giá.');
      })
      .finally(() => {
        if (active) setReviewLoading(false);
      });
    return () => { active = false; };
  }, [product.id]);

  useEffect(() => {
    let active = true;
    if (authLoading) return () => { active = false; };
    if (!user) {
      return () => { active = false; };
    }

    fetch('/api/entitlements', { credentials: 'include' })
      .then((response) => {
        if (!response.ok) throw new Error('Không thể xác nhận quyền sở hữu tài nguyên.');
        return response.json();
      })
      .then((data) => {
        if (active) setCanReview(Array.isArray(data.entitlements) && data.entitlements.some((item: { productId?: string }) => item.productId === product.id));
      })
      .catch(() => { if (active) setCanReview(false); })
      .finally(() => { if (active) setReviewEligibilityLoading(false); });

    return () => { active = false; };
  }, [authLoading, product.id, user]);

  useEffect(() => {
    rememberProduct(product.id);
  }, [product.id]);

  async function submitReview() {
    setReviewSubmitting(true);
    setReviewMessage('');
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ productId: product.id, rating: reviewRating, comment: reviewText }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setReviewMessage('Đánh giá của bạn đã được gửi và đang chờ kiểm duyệt.');
        setReviewText('');
      } else {
        const error = data?.error ?? '';
        if (error.includes('entitlement')) {
          setReviewMessage('Bạn cần sở hữu tài nguyên này trước khi gửi đánh giá.');
        } else if (error.includes('Duplicate')) {
          setReviewMessage('Bạn đã gửi đánh giá cho tài nguyên này rồi.');
        } else {
          setReviewMessage(error || 'Không thể gửi đánh giá.');
        }
      }
    } catch {
      setReviewMessage('Không thể kết nối máy chủ để gửi đánh giá.');
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function claimFreeProduct() {
    if (!user) {
      router.push(`/login?returnTo=${encodeURIComponent(`/products/${product.id}`)}`);
      return;
    }
    setClaimingFree(true);
    setFreeClaimMessage('');
    try {
      const response = await fetch(`/api/entitlements/${product.id}`, { method: 'POST', credentials: 'include' });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setFreeClaimMessage(data.error ?? 'Không thể nhận tài nguyên miễn phí.');
        return;
      }
      router.push('/account/downloads');
    } catch {
      setFreeClaimMessage('Không thể kết nối máy chủ để nhận tài nguyên.');
    } finally {
      setClaimingFree(false);
    }
  }


  return (
    <main className="min-h-screen bg-[#08080A] text-[#FAFAFA]">
      <Header currency={currency} onCurrencyToggle={() => setCurrency((value) => value === 'vnd' ? 'usd' : 'vnd')} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-7xl px-6 pb-24 pt-36 md:px-12">
        <Link href="/explore" className="text-xs uppercase tracking-widest text-[#8E8E93] hover:text-white">← Tất cả tài nguyên</Link>
        <div className="mt-8 grid gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="aspect-video overflow-hidden rounded-2xl border border-[#232328] bg-[#121215]">
              <img src={activeImage} alt={product.title} className="h-full w-full object-cover" />
            </div>
            <p className="mt-3 text-xs uppercase tracking-widest text-[#8E8E93]">{UI_STRINGS.previewOnly}</p>
            <div className="mt-4 grid grid-cols-4 gap-3">
              {product.gallery.map((image) => <button key={image} onClick={() => setActiveImage(image)} className={`aspect-video overflow-hidden rounded-lg border ${activeImage === image ? 'border-[#6366F1]' : 'border-[#232328]'}`}><img src={image} alt="" className="h-full w-full object-cover" /></button>)}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#06B6D4]">{product.category}</p>
            <h1 className="mt-4 font-serif text-4xl font-bold md:text-6xl">{product.title}</h1>
            <p className="mt-5 text-xl leading-relaxed text-[#8E8E93]">{product.tagline}</p>
            <div className="mt-8 text-4xl font-bold text-[#6366F1]">{currency === 'vnd' ? product.price.vnd : product.price.usd}</div>
            <div className="mt-8 flex flex-wrap gap-3">
              {product.isFree ? <button disabled={claimingFree} onClick={claimFreeProduct} className="rounded-full bg-white px-6 py-3 text-sm font-bold uppercase tracking-widest text-[#08080A] hover:bg-[#6366F1] hover:text-white disabled:opacity-50">{claimingFree ? 'Đang nhận...' : 'Nhận tài nguyên miễn phí'}</button> : <><button onClick={() => addToCart(product)} className="rounded-full bg-white px-6 py-3 text-sm font-bold uppercase tracking-widest text-[#08080A] hover:bg-[#6366F1] hover:text-white">Thêm vào giỏ</button><button onClick={() => { addToCart(product); router.push('/checkout'); }} className="rounded-full border border-[#6366F1] px-6 py-3 text-sm font-bold uppercase tracking-widest text-[#A5B4FC] hover:bg-[#6366F1] hover:text-white">Mua ngay</button></>}
              <button onClick={() => toggleWishlist(product)} className="rounded-full border border-[#232328] px-6 py-3 text-sm font-bold uppercase tracking-widest hover:border-[#6366F1]">{isInWishlist(product.id) ? 'Bỏ yêu thích' : 'Yêu thích'}</button>
            </div>
            {freeClaimMessage && <p role="alert" className="mt-3 text-sm text-rose-400">{freeClaimMessage}</p>}
            <div className="mt-10 grid grid-cols-2 gap-5 border-t border-[#232328] pt-6 text-sm">
              <Meta label="Nhà sáng tạo" value={product.creator.name} /><Meta label="Phiên bản" value={product.version} /><Meta label="Dung lượng" value={product.fileSize} /><Meta label="Giấy phép" value={product.license === 'Commercial License' ? 'Bản quyền thương mại' : product.license} />
            </div>
          </div>
        </div>
        <div className="mt-20 max-w-4xl">
          <h2 className="font-serif text-3xl font-bold">Mô tả sản phẩm</h2>
          <p className="mt-5 leading-8 text-[#8E8E93]">{product.description}</p>
          <div className="mt-8 flex flex-wrap gap-2">{product.formats.concat(product.software).map((item) => <span key={item} className="rounded-full border border-[#232328] px-3 py-1 text-xs text-[#8E8E93]">{item}</span>)}</div>
        </div>
        <section className="mt-20 max-w-4xl">
          <h2 className="font-serif text-3xl font-bold">Đánh giá ({reviews.length})</h2>
          <div className="mt-6 space-y-4">{reviewLoading ? <p className="text-[#8E8E93]">Đang tải đánh giá...</p> : reviewLoadError ? <p role="alert" className="text-rose-400">{reviewLoadError}</p> : reviews.map((review) => <article key={review.id} className="rounded-2xl border border-[#232328] bg-[#121215] p-5"><div className="flex justify-between"><strong>{review.userName}</strong><span className="text-amber-300">{'★'.repeat(review.rating)}</span></div><p className="mt-3 text-[#8E8E93]">{review.comment}</p></article>)}{!reviewLoading && !reviewLoadError && !reviews.length && <p className="text-[#8E8E93]">Chưa có đánh giá được duyệt.</p>}</div>
            {authLoading || (Boolean(user) && reviewEligibilityLoading) ? (
              <p className="mt-8 text-sm text-[#8E8E93]" role="status">Đang kiểm tra quyền gửi đánh giá...</p>
            ) : user && canReview ? (
              <div className="mt-8 rounded-2xl border border-[#232328] bg-[#121215] p-5">
                <label className="block text-sm">
                  Đánh giá của bạn
                  <select value={reviewRating} onChange={(event) => setReviewRating(Number(event.target.value))} className="field mt-2">
                    <option value="5">5 — Tuyệt vời</option>
                    <option value="4">4 — Tốt</option>
                    <option value="3">3 — Ổn</option>
                    <option value="2">2 — Chưa tốt</option>
                    <option value="1">1 — Tệ</option>
                  </select>
                </label>
                <textarea value={reviewText} onChange={(event) => setReviewText(event.target.value)} required aria-label="Nội dung đánh giá" placeholder="Chia sẻ trải nghiệm của bạn" className="field mt-4 min-h-24" />
                {reviewMessage && <p className="mt-3 text-sm text-[#A5B4FC]">{reviewMessage}</p>}
                <button onClick={submitReview} disabled={reviewSubmitting || !reviewText.trim()} className="primary mt-4">
                  {reviewSubmitting ? 'Đang gửi...' : 'Gửi đánh giá'}
                </button>
              </div>
            ) : (
              <p className="mt-8 rounded-xl border border-[#232328] bg-[#121215] p-4 text-sm text-[#A1A1AA]">
                {user ? 'Bạn cần sở hữu tài nguyên này để gửi đánh giá.' : <> <Link className="text-white underline underline-offset-4" href={`/login?returnTo=${encodeURIComponent(`/products/${product.id}`)}`}>Đăng nhập</Link> và sở hữu tài nguyên này để gửi đánh giá.</>}
              </p>
            )}

        </section>
        {related.length > 0 && <div className="mt-24"><h2 className="mb-8 font-serif text-3xl font-bold">Có thể bạn cũng thích</h2><div className="grid gap-6 md:grid-cols-3">{related.map((item) => <AssetCard key={item.id} asset={item} />)}</div></div>}
      </section>
      <Footer />
    </main>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs uppercase tracking-widest text-[#8E8E93]">{label}</p><p className="mt-1 font-medium">{value}</p></div>;
}
