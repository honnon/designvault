import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { isSupabaseConfigured } from '@/server/supabase-rest';
import { createSupabaseServerClient } from '@/server/supabase-server';

export async function GET() {
  const user = await currentUser();
  if (!user || !['seller', 'admin'].includes(user.role)) {
    return NextResponse.json({ error: 'Cần quyền seller để xem tổng quan.' }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    const products = store.getSellerProducts(user.id);
    const sales = store.getSellerSales(user.id);
    return NextResponse.json({
      products: {
        total: products.length,
        draft: products.filter((product) => product.status === 'draft').length,
        pending: products.filter((product) => product.status === 'pending').length,
        published: products.filter((product) => product.status === 'published').length,
        archived: products.filter((product) => product.status === 'archived').length,
        downloads: products.reduce((total, product) => total + (product.downloads ?? 0), 0),
      },
      sales: summarizeSales(sales),
      recentSales: sales.slice(0, 5),
      recentProducts: products.slice(0, 5),
      source: 'json-store',
    });
  }

  const supabase = await createSupabaseServerClient();
  const [productsResult, itemsResult] = await Promise.all([
    supabase.from('products').select('id,title,status,download_count,created_at').eq('seller_id', user.id).order('created_at', { ascending: false }).limit(500),
    supabase.from('order_items').select('id,order_id,product_id,quantity,title_snapshot,unit_price_vnd,unit_price_usd,created_at').eq('seller_id', user.id).order('created_at', { ascending: false }).limit(500),
  ]);

  if (productsResult.error || itemsResult.error) {
    return NextResponse.json({ error: 'Không thể tải dữ liệu Seller Studio.' }, { status: 503 });
  }

  const items = itemsResult.data ?? [];
  const orderIds = [...new Set(items.map((item) => item.order_id))];
  const ordersResult = orderIds.length
    ? await supabase.from('orders').select('id,status,payment_status,currency,created_at').in('id', orderIds)
    : { data: [], error: null };
  if (ordersResult.error) return NextResponse.json({ error: 'Không thể tải trạng thái đơn bán.' }, { status: 503 });

  const ordersById = new Map((ordersResult.data ?? []).map((order) => [order.id, order]));
  const recentSales = items.map((item) => {
    const order = ordersById.get(item.order_id);
    return {
      id: item.id,
      orderId: item.order_id,
      productId: item.product_id,
      title: item.title_snapshot,
      quantity: item.quantity,
      amountVnd: Number(item.unit_price_vnd) * item.quantity,
      amountUsd: Number(item.unit_price_usd) * item.quantity,
      currency: order?.currency ?? 'VND',
      status: order?.status ?? 'unknown',
      paymentStatus: order?.payment_status ?? 'unknown',
      createdAt: order?.created_at ?? item.created_at,
    };
  });

  const products = productsResult.data ?? [];
  return NextResponse.json({
    products: {
      total: products.length,
      draft: products.filter((product) => product.status === 'draft').length,
      pending: products.filter((product) => product.status === 'pending').length,
      published: products.filter((product) => product.status === 'published').length,
      archived: products.filter((product) => product.status === 'archived').length,
      rejected: products.filter((product) => product.status === 'rejected').length,
      downloads: products.reduce((total, product) => total + Number(product.download_count ?? 0), 0),
    },
    sales: summarizeSales(recentSales),
    recentSales: recentSales.slice(0, 5),
    recentProducts: products.slice(0, 5),
    source: 'supabase',
  });
}

function summarizeSales(sales: Array<{ status?: string; paymentStatus?: string; amountVnd?: number; amountUsd?: number }>) {
  const paid = sales.filter((sale) => sale.status === 'completed' && sale.paymentStatus === 'paid');
  return {
    orderLines: sales.length,
    paidLines: paid.length,
    pendingLines: sales.filter((sale) => sale.status === 'pending' || sale.paymentStatus === 'pending').length,
    grossVnd: paid.reduce((total, sale) => total + (sale.amountVnd ?? 0), 0),
    grossUsd: paid.reduce((total, sale) => total + (sale.amountUsd ?? 0), 0),
  };
}
