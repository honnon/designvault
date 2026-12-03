import { NextResponse } from 'next/server';
import { currentUser } from '@/server/auth';
import { store } from '@/server/store';
import { savePrivateUpload } from '@/server/storage';
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || !['seller', 'admin'].includes(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const form = await request.formData();
  const productId = String(form.get('productId') ?? '');
  const product = store.getProduct(productId);
  if (!product || (user.role !== 'admin' && product.sellerId !== user.id)) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'File is required' }, { status: 422 });
  try { return NextResponse.json({ file: await savePrivateUpload(file) }, { status: 201 }); } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : 'Upload rejected' }, { status: 422 }); }
}
