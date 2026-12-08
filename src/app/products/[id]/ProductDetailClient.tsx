'use client';

import Link from 'next/link';
import Image from 'next/image';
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
  const gallery = Array.from(new Set([product.thumbnail, ...product.gallery].filter(Boolean)));
  const [activeImage, setActiveImage] = useState(gallery[0] ?? '');
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [imageFailed, setImageFailed] = useState(false);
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
      <section className="mx-auto max-w-7xl px-4 pb-24 pt-28 sm:px-6 sm:pt-32 md:px-10 lg:pt-36">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-[#858590]">
          <Link href="/explore" className="transition-colors hover:text-white">Khám phá</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/explore?category=${encodeURIComponent(product.category)}`} className="transition-colors hover:text-white">{product.category}</Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[45vw] truncate text-[#C4C4CC]" aria-current="page">{product.title}</span>
        </nav>
        <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)] xl:gap-12">
          <div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121215] shadow-[0_30px_90px_-56px_rgba(99,102,241,0.5)] sm:aspect-video">
              {imageFailed || !activeImage ? (
                <div role="img" aria-label={`Ảnh xem trước ${product.title} không khả dụng`} className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#26264a] via-[#15151f] to-[#09090c] p-6 text-center">
                  <span className="font-display text-5xl font-semibold text-white/80">DV</span><span className="text-[10px] uppercase tracking-[0.22em] text-white/45">{product.category}</span>
                </div>
              ) : <Image src={activeImage} alt={product.title} fill preload sizes="(max-width: 1023px) 100vw, (max-width: 1279px) 60vw, 720px" onError={() => {
                const nextImage = gallery.find((image) => image !== activeImage && !failedImages.includes(image));
                setFailedImages((current) => [...current, activeImage]);
                if (nextImage) setActiveImage(nextImage);
                else setImageFailed(true);
              }} className="object-cover" />}
              <span className="absolute bottom-4 left-4 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-white/75 backdrop-blur">Ảnh xem trước</span>
            </div>
            <p className="mt-3 text-xs leading-5 text-[#858590]">{UI_STRINGS.previewOnly}</p>
            {gallery.length > 1 && <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
              {gallery.map((image, index) => <button key={image} type="button" aria-label={`Xem ảnh ${index + 1} của ${product.title}`} aria-pressed={activeImage === image} onClick={() => { setActiveImage(image); setImageFailed(failedImages.includes(image)); }} className={`relative aspect-video overflow-hidden rounded-lg border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#818CF8] ${activeImage === image ? 'border-[#A5B4FC]' : 'border-white/10 hover:border-white/30'}`}><Image src={image} alt="" fill sizes="(max-width: 639px) 23vw, 140px" className="object-cover" /></button>)}
            </div>
            }
          </div>
          <div className="lg:sticky lg:top-28">
            <div className="rounded-2xl border border-white/[0.09] bg-[#111115] p-5 sm:p-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#67D9E8]">{product.category}</p>
              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl xl:text-[2.75rem]">{product.title}</h1>
              <p className="mt-4 text-base leading-7 text-[#A1A1AA]">{product.tagline}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#A1A1AA]">
                <span className="inline-flex items-center gap-1.5 text-amber-300"><span aria-hidden="true">★</span> {product.rating.toFixed(1)} <span className="text-[#858590]">({product.reviewCount} đánh giá)</span></span>
                <span className="h-1 w-1 rounded-full bg-white/25" aria-hidden="true" />
                <span>{new Intl.NumberFormat('vi-VN').format(product.downloads)} lượt tải</span>
              </div>
              <div className="mt-6 flex items-end justify-between gap-3 border-t border-white/[0.08] pt-5">
                <div><p className="text-[10px] uppercase tracking-[0.16em] text-[#858590]">Giá tài nguyên</p><div className="mt-1 text-3xl font-semibold tracking-tight text-white">{currency === 'vnd' ? product.price.vnd : product.price.usd}</div></div>
                <button type="button" onClick={() => setCurrency((value) => value === 'vnd' ? 'usd' : 'vnd')} className="mb-1 rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-[#C4C4CC] transition-colors hover:border-white/25 hover:text-white lg:hidden" aria-label={`Đổi giá sang ${currency === 'vnd' ? 'USD' : 'VND'}`}>Đổi sang {currency === 'vnd' ? 'USD' : 'VND'}</button>
              </div>
              <div className="mt-6 grid gap-2.5 sm:grid-cols-[minmax(0,1fr)_auto]">
                {product.isFree ? <button type="button" disabled={claimingFree} onClick={claimFreeProduct} className="min-h-12 rounded-full bg-white px-5 text-sm font-semibold text-[#08080A] transition-colors hover:bg-[#C7D2FE] disabled:opacity-50 sm:col-span-2">{claimingFree ? 'Đang nhận tài nguyên...' : 'Nhận tài nguyên miễn phí'}</button> : <><button type="button" onClick={() => addToCart(product)} className="min-h-12 rounded-full bg-white px-5 text-sm font-semibold text-[#08080A] transition-colors hover:bg-[#C7D2FE]">Thêm vào giỏ</button><button type="button" onClick={() => { addToCart(product); router.push('/checkout'); }} className="min-h-12 rounded-full border border-white/15 px-5 text-sm font-semibold text-white transition-colors hover:border-white/35 hover:bg-white/[0.06]">Tạo đơn</button></>}
                <button type="button" aria-pressed={isInWishlist(product.id)} onClick={() => toggleWishlist(product)} className={`min-h-12 rounded-full border px-5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#818CF8] sm:col-span-2 ${isInWishlist(product.id) ? 'border-[#818CF8]/60 bg-[#818CF8]/10 text-[#C7D2FE]' : 'border-white/10 text-[#C4C4CC] hover:border-white/25 hover:text-white'}`}>{isInWishlist(product.id) ? '♥ Đã lưu vào yêu thích' : '♡ Lưu vào yêu thích'}</button>
              </div>
              {freeClaimMessage && <p role="alert" className="mt-3 text-sm text-rose-300">{freeClaimMessage}</p>}
              <div className="mt-6 grid grid-cols-2 gap-x-5 gap-y-4 border-t border-white/[0.08] pt-5 text-sm">
                <Meta label="Nhà sáng tạo" value={product.creator.name} /><Meta label="Phiên bản" value={product.version} /><Meta label="Dung lượng" value={product.fileSize} /><Meta label="Giấy phép" value={product.license === 'Commercial License' ? 'Bản quyền thương mại' : product.license} />
              </div>
            </div>
          </div>
        </div>
        <div className="mt-16 max-w-4xl rounded-2xl border border-white/[0.08] bg-[#111115] p-5 sm:mt-20 sm:p-8">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#67D9E8]">TỔNG QUAN</p>
          <h2 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">Về tài nguyên này</h2>
          <p className="mt-5 whitespace-pre-line text-sm leading-7 text-[#A1A1AA] sm:text-base sm:leading-8">{product.description}</p>
          <div className="mt-7 flex flex-wrap gap-2">{product.formats.concat(product.software).map((item) => <span key={item} className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.08em] text-[#C4C4CC]">{item}</span>)}</div>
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
