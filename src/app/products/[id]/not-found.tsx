import Link from 'next/link';

export default function ProductNotFound() {
  return <main className="flex min-h-screen items-center justify-center bg-[#08080A] px-6 text-center text-white"><div><p className="text-sm uppercase tracking-widest text-[#06B6D4]">404</p><h1 className="mt-4 font-serif text-5xl font-bold">Không tìm thấy sản phẩm</h1><Link href="/explore" className="mt-8 inline-block rounded-full bg-white px-6 py-3 text-sm font-bold text-black">Khám phá tài nguyên</Link></div></main>;
}
