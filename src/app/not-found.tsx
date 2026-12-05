import Link from 'next/link';

export default function NotFound() {
  return <main className="flex min-h-screen items-center justify-center bg-[#08080A] px-6 text-center text-white"><div><p className="font-mono text-sm tracking-[0.4em] text-[#06B6D4]">404</p><h1 className="mt-5 font-serif text-5xl font-bold">Không tìm thấy tài nguyên</h1><p className="mt-4 text-[#8E8E93]">Trang bạn tìm kiếm không tồn tại hoặc đã được chuyển đi.</p><div className="mt-8 flex justify-center gap-3"><Link href="/" className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-black">Về trang chủ</Link><Link href="/explore" className="rounded-full border border-[#232328] px-5 py-3 text-sm">Khám phá tài nguyên</Link></div></div></main>;
}
