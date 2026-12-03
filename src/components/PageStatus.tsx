export default function PageStatus({
  title,
  message,
  tone = 'muted',
}: {
  title?: string;
  message: string;
  tone?: 'muted' | 'error';
}) {
  return (
    <div className={`mt-10 rounded-2xl border p-10 text-center ${tone === 'error' ? 'border-rose-500/30 text-rose-300' : 'border-[#232328] text-[#8E8E93]'}`}>
      {title && <h2 className="mb-2 text-lg font-semibold text-white">{title}</h2>}
      <p>{message}</p>
    </div>
  );
}
