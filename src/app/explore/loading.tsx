export default function ExploreLoading() {
  return <main className="min-h-screen bg-[#08080A] px-6 pt-40 text-[#8E8E93]"><div className="mx-auto max-w-7xl animate-pulse"><div className="h-16 w-2/3 rounded bg-[#121215]" /><div className="mt-12 h-12 rounded bg-[#121215]" /><div className="mt-8 grid gap-6 md:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-96 rounded-2xl bg-[#121215]" />)}</div></div></main>;
}
