import Link from 'next/link';

export default function InteractiveFinder() {
  return (
    <section className="relative z-10 bg-[#08080A] px-4 py-16 text-[#FAFAFA] md:px-8 md:py-20">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-3xl border border-[#232328] bg-[#121215]/70 p-8 backdrop-blur-xl md:flex-row md:items-center md:p-12">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#06B6D4]">TÌM TÀI NGUYÊN</span>
          <h2 className="mt-3 font-display text-3xl font-bold uppercase md:text-5xl">Khám phá kho tài nguyên</h2>
          <p className="mt-4 max-w-2xl text-[#8E8E93]">
            Tìm bộ công cụ phù hợp theo danh mục, phần mềm và nhu cầu dự án.
          </p>
        </div>
        <Link
          href="/explore"
          className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full border border-white px-7 py-3 text-sm font-semibold uppercase tracking-widest transition-colors hover:bg-white hover:text-[#08080A]"
        >
          Khám phá kho tài nguyên →
        </Link>
      </div>
    </section>
  );
}
