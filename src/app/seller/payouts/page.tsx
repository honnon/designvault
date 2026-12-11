'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import RequireSeller from '@/components/RequireSeller';
import SellerStudioShell from '@/components/SellerStudioShell';

type DemoRequest = {
  id: string;
  amount: number;
  date: string;
  status: 'Đang xử lý' | 'Đã chi trả';
};

const formatVnd = (amount: number) => `${amount.toLocaleString('vi-VN')} ₫`;

export default function SellerPayoutsPage() {
  return <RequireSeller><PayoutsDemo /></RequireSeller>;
}

function PayoutsDemo() {
  const [available, setAvailable] = useState(4_820_000);
  const [pending, setPending] = useState(1_250_000);
  const [amount, setAmount] = useState('1000000');
  const [message, setMessage] = useState('');
  const [requests, setRequests] = useState<DemoRequest[]>([
    { id: 'DEMO-2408', amount: 1_250_000, date: '10/12/2026', status: 'Đang xử lý' },
    { id: 'DEMO-2311', amount: 2_400_000, date: '02/12/2026', status: 'Đã chi trả' },
    { id: 'DEMO-2196', amount: 1_800_000, date: '18/11/2026', status: 'Đã chi trả' },
  ]);

  function createDemoRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const requestedAmount = Number(amount);
    if (!Number.isFinite(requestedAmount) || requestedAmount < 100_000) {
      setMessage('Số tiền rút tối thiểu trong bản mô phỏng là 100.000 ₫.');
      return;
    }
    if (requestedAmount > available) {
      setMessage('Số tiền mô phỏng vượt quá số dư khả dụng.');
      return;
    }

    setAvailable((current) => current - requestedAmount);
    setPending((current) => current + requestedAmount);
    setRequests((current) => [{
      id: `DEMO-${Date.now().toString().slice(-4)}`,
      amount: requestedAmount,
      date: new Date().toLocaleDateString('vi-VN'),
      status: 'Đang xử lý',
    }, ...current]);
    setMessage('Đã tạo yêu cầu mô phỏng trên màn hình. Không có lệnh chuyển tiền nào được gửi.');
  }

  return (
    <SellerStudioShell
      title="Chi trả cho Seller"
      description="Bản xem trước giao diện số dư và yêu cầu rút tiền. Chức năng thanh toán thật chưa được triển khai."
    >
      <div role="note" className="mb-5 flex items-start gap-3 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.06] p-4 text-sm leading-6 text-cyan-50">
        <span aria-hidden="true" className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-cyan-200/30 text-xs font-bold text-cyan-100">i</span>
        <p><strong className="font-semibold text-white">Dữ liệu demo.</strong> Số dư, tài khoản nhận và lịch sử bên dưới chỉ là mẫu trên giao diện. Yêu cầu không được lưu vào database và không chuyển tiền.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Metric label="Số dư khả dụng · demo" value={formatVnd(available)} tone="bright" />
        <Metric label="Đang chờ xử lý · demo" value={formatVnd(pending)} />
        <Metric label="Đã chi trả · demo" value={formatVnd(4_200_000)} />
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,.9fr)]">
        <section className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#121215]">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 p-4 sm:p-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E8E93]">LỊCH SỬ MINH HỌA</p>
              <h2 className="mt-1 font-serif text-xl font-semibold sm:text-2xl">Yêu cầu chi trả</h2>
            </div>
            <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-1 text-[10px] text-[#A1A1AA]">{requests.length} mẫu</span>
          </div>
          <ul className="divide-y divide-white/[0.07]">
            {requests.map((request) => (
              <li key={request.id} className="flex min-w-0 items-center justify-between gap-3 p-4 sm:p-5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[#A1A1AA]">{request.id} <span className="mx-1 text-white/20">·</span> {request.date}</p>
                  <p className="mt-1.5 text-base font-semibold text-white">{formatVnd(request.amount)}</p>
                </div>
                <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-medium ${request.status === 'Đã chi trả' ? 'border-emerald-300/20 bg-emerald-300/[0.06] text-emerald-200' : 'border-amber-200/20 bg-amber-200/[0.06] text-amber-100'}`}>
                  {request.status}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-4">
          <form onSubmit={createDemoRequest} className="rounded-2xl border border-white/10 bg-[#121215] p-4 sm:p-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D4A373]">THAO TÁC MÔ PHỎNG</p>
              <h2 className="mt-1 font-serif text-xl font-semibold sm:text-2xl">Tạo yêu cầu rút</h2>
            </div>

            <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-white">Vietcombank</p>
                <span className="rounded-full bg-white/[0.07] px-2 py-1 text-[9px] font-semibold uppercase tracking-wide text-[#A1A1AA]">Tài khoản mẫu</span>
              </div>
              <p className="mt-2 text-sm tracking-[0.12em] text-[#C4C4CC]">•••• •••• 8271</p>
              <p className="mt-1 text-[10px] uppercase tracking-wide text-[#777780]">NGUYEN VAN DEMO</p>
            </div>

            <label htmlFor="demo-payout-amount" className="mt-5 block text-sm font-medium text-[#E4E4E7]">Số tiền muốn rút</label>
            <div className="relative mt-2">
              <input
                id="demo-payout-amount"
                type="number"
                min="100000"
                max={available}
                step="100000"
                inputMode="numeric"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="field pr-12 tabular-nums"
                aria-describedby="demo-payout-help"
              />
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-4 flex items-center text-xs font-medium text-[#8E8E93]">₫</span>
            </div>
            <p id="demo-payout-help" className="mt-2 text-xs leading-5 text-[#8E8E93]">Tối thiểu 100.000 ₫ · Khả dụng {formatVnd(available)}</p>
            <button type="submit" disabled={available < 100_000} className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#D4A373] px-5 text-sm font-semibold text-[#17120D] transition-colors hover:bg-[#E6C7A5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6C7A5] disabled:cursor-not-allowed disabled:opacity-50">
              Tạo yêu cầu demo
            </button>
            {message && <p role="status" className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-xs leading-5 text-[#C4D7FF]">{message}</p>}
          </form>

          <Link href="/seller/sales" className="inline-flex min-h-11 items-center text-sm text-[#C4C4CC] underline decoration-white/20 underline-offset-4 hover:text-white">Xem đơn bán và doanh thu →</Link>
        </div>
      </div>
    </SellerStudioShell>
  );
}

function Metric({ label, value, tone = 'default' }: { label: string; value: string; tone?: 'default' | 'bright' }) {
  return (
    <div className="min-w-0 rounded-2xl border border-white/10 bg-[#121215] p-4 sm:p-5">
      <p className="text-xs leading-5 text-[#A1A1AA]">{label}</p>
      <p className={`mt-2 break-words font-serif text-2xl font-semibold tabular-nums sm:text-3xl ${tone === 'bright' ? 'text-[#E6C7A5]' : 'text-white'}`}>{value}</p>
    </div>
  );
}
