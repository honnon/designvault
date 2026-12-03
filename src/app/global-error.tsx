'use client';

export default function GlobalError({ reset }: { reset: () => void }) {
  return <html lang="vi"><body className="bg-[#08080A] text-white"><main className="flex min-h-screen items-center justify-center px-6 text-center"><div><p className="font-mono text-sm tracking-[0.3em] text-rose-300">ERROR</p><h1 className="mt-4 font-serif text-4xl font-bold">Không thể tải trang</h1><p className="mt-3 text-[#8E8E93]">Đã có lỗi bất ngờ. Vui lòng thử lại.</p><button onClick={reset} className="mt-7 rounded-full bg-white px-5 py-3 text-sm font-semibold text-black">Thử lại</button></div></main></body></html>;
}
