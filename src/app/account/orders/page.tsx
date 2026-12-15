'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Header from '@/components/Header';
import RequireAuth from '@/components/RequireAuth';
import { useAuth } from '@/context/AuthContext';
import { getDemoOrders, isDemoOrder, updateDemoOrder } from '@/services/demoOrders';
import type { Order } from '@/types';

export default function OrdersPage() {
  return (
    <RequireAuth>
      <OrdersContent />
    </RequireAuth>
  );
}

function OrdersContent() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingOrderId,setCancellingOrderId]=useState<string|null>(null);

  async function cancelOrder(order:Order){
    setError('');setCancellingOrderId(order.id);
    if (isDemoOrder(order) && user) {
      const updatedOrder = updateDemoOrder(order.id, user.id, 'cancelled');
      if (updatedOrder) setOrders((current) => current.map((item) => item.id === order.id ? updatedOrder : item));
      else setError('Không thể lưu trạng thái demo trong trình duyệt này.');
      setCancellingOrderId(null);
      return;
    }
    try{
      const response=await fetch(`/api/orders/${encodeURIComponent(order.id)}`,{method:'DELETE',credentials:'include'});
      const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error??'Không thể hủy đơn hàng.');
      setOrders((current)=>current.map((item)=>item.id===order.id?{...item,status:'cancelled',paymentStatus:'failed'}:item));
    }catch(cause){setError(cause instanceof Error?cause.message:'Không thể hủy đơn hàng.');}
    finally{setCancellingOrderId(null);}
  }

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    const localOrders = getDemoOrders(user.id);
    fetch('/api/orders', { credentials: 'include', signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Không thể tải danh sách đơn hàng.');
        return response.json();
      })
      .then((data) => {
        setError('');
        setOrders([...(data.orders ?? []), ...localOrders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setOrders(localOrders);
          if (!localOrders.length) setError(err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.');
        }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [user]);

  return (
    <main className="min-h-screen bg-[#08080A] text-white">
      <Header currency="vnd" onCurrencyToggle={() => undefined} onMenuOpen={() => undefined} />
      <section className="mx-auto max-w-5xl px-6 pb-24 pt-36">
        <h1 className="font-serif text-5xl font-bold">Đơn hàng</h1>

        {loading ? (
          <p className="mt-12 text-[#8E8E93]">Đang tải lịch sử đơn hàng...</p>
        ) : error ? (
          <div className="mt-12 rounded-2xl border border-rose-500/20 bg-[#121215] p-8 text-center text-rose-400">
            <p>{error}</p>
          </div>
        ) : !orders.length ? (
          <div className="mt-10 rounded-2xl border border-[#232328] p-16 text-center text-[#8E8E93]">
            Bạn chưa có đơn hàng nào.
          </div>
        ) : (
          <div className="mt-10 space-y-6">
            {orders.map((order) => {
              const paymentState = order.paymentStatus ?? order.status;
              const isDemo = isDemoOrder(order);
              const statusLabel = isDemo
                ? order.status === 'cancelled' ? 'Đã hủy · demo'
                  : order.status === 'failed' || paymentState === 'failed' ? 'Thất bại · demo'
                    : paymentState === 'paid' || paymentState === 'completed' ? 'Hoàn tất · demo' : 'Đang chờ · demo'
                : order.status === 'cancelled' ? 'Đã hủy'
                  : paymentState === 'paid' || paymentState === 'completed' ? 'Thanh toán thành công'
                    : order.status === 'failed' || paymentState === 'failed' ? 'Thanh toán thất bại' : 'Đang chờ thanh toán';
              const statusStyle = order.status === 'cancelled' ? 'border-gray-400/30 bg-gray-400/10 text-gray-300' : paymentState === 'paid' || paymentState === 'completed'
                ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-400'
                : paymentState === 'failed' ? 'border-rose-400/30 bg-rose-400/10 text-rose-400'
                  : 'border-amber-400/30 bg-amber-400/10 text-amber-300';
              return (
              <div key={order.id} className="rounded-2xl border border-[#232328] bg-[#121215] p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232328] pb-4 text-sm">
                  <div>
                    <span className="font-mono font-semibold text-white">{order.id}</span>
                    <span className="ml-3 text-xs text-[#8E8E93]">
                      {new Date(order.createdAt).toLocaleDateString('vi-VN', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold uppercase ${statusStyle}`}>
                      {statusLabel}
                    </span>
                    {!isDemo && <span className="text-xs text-[#8E8E93]">{order.paymentMethod}</span>}
                    {order.status==='pending'&&paymentState==='pending'&&<button disabled={cancellingOrderId===order.id} onClick={()=>void cancelOrder(order)} className="rounded-full border border-rose-400/40 px-3 py-1 text-xs text-rose-300 disabled:opacity-50">{cancellingOrderId===order.id?'Đang hủy...':'Hủy đơn'}</button>}
                  </div>
                </div>
                {order.payments?.length ? (
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#8E8E93]">
                    <span>Nhà cung cấp: {order.payments[0].provider}</span>
                    <span>Trạng thái payment: {order.payments[0].status}</span>
                  </div>
                ) : null}

                <div className="mt-4 divide-y divide-[#232328]/60">
                  {order.items.map((item, index) => (
                    <div key={`${order.id}-${item.productId}-${index}`} className="flex items-center gap-4 py-3">
                      {item.thumbnail ? (
                        <Image src={item.thumbnail} alt={item.title} width={80} height={56} className="h-14 w-20 rounded-lg object-cover" />
                      ) : <span aria-hidden="true" className="h-14 w-20 rounded-lg bg-[#20212a]" />}
                      <div className="min-w-0 flex-1">
                        <h3 className="font-medium text-white">{item.title}{(item.quantity ?? 1) > 1 ? ` × ${item.quantity}` : ''}</h3>
                        <p className="text-xs text-[#8E8E93]">{item.license ?? 'Commercial License'}</p>
                      </div>
                      <div className="text-right text-sm font-semibold text-[#A5B4FC]">
                        {((item.priceVnd ?? 0) * (item.quantity ?? 1)).toLocaleString('vi-VN')}₫
                      </div>
                    </div>
                  ))}
                </div>

                {isDemoOrder(order) && order.status === 'completed' && (
                  <div className="mt-4 flex flex-wrap gap-3 border-t border-[#232328] pt-4">
                    {order.items.map((item, index) => <a key={`${order.id}-download-${index}`} href={item.downloadUrl} download className="inline-flex min-h-11 items-center justify-center rounded-full bg-cyan-200 px-5 py-2 text-sm font-semibold text-[#071116]">Tải file mẫu{order.items.length > 1 ? ` ${index + 1}` : ''}</a>)}
                  </div>
                )}
                {isDemoOrder(order) && order.status !== 'completed' && (
                  <div className="mt-4 border-t border-[#232328] pt-4">
                    <Link href={`/checkout/success?orderId=${encodeURIComponent(order.id)}`} className="inline-flex min-h-11 items-center justify-center rounded-full border border-cyan-200/30 px-5 py-2 text-sm font-semibold text-cyan-100">{order.status === 'pending' ? 'Tiếp tục mô phỏng' : 'Thử lại đơn demo'}</Link>
                  </div>
                )}

                <div className="mt-4 flex flex-col items-end border-t border-[#232328] pt-4 text-sm">
                  {order.discountVnd ? (
                    <>
                      <div className="text-xs text-[#8E8E93]">
                        Tạm tính: {order.subtotalVnd?.toLocaleString('vi-VN')}₫
                      </div>
                      <div className="text-xs text-emerald-400">
                        Giảm giá {order.couponCode ? `(${order.couponCode})` : ''}: -{order.discountVnd?.toLocaleString('vi-VN')}₫
                      </div>
                    </>
                  ) : null}
                  <div className="mt-1 text-base font-bold text-white">
                    Tổng: <span className="text-[#6366F1]">{order.totalVnd.toLocaleString('vi-VN')}₫</span>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
