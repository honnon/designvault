import { notFound } from 'next/navigation';
import { findPublicProduct, listPublicRelatedProducts, toPublicProduct } from '@/data-access/catalog';
import ProductDetailClient from './ProductDetailClient';
import type { Metadata } from 'next';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = await findPublicProduct(id);
  return product
    ? {
        title: `${product.title} | DESIGNVAULT`,
        description: product.description,
        openGraph: { title: product.title, description: product.description, images: [product.thumbnail] },
      }
    : { title: 'Product not found | DESIGNVAULT' };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rawProduct = await findPublicProduct(id);
  if (!rawProduct) notFound();
  const product = toPublicProduct(rawProduct);
  const related = (await listPublicRelatedProducts(rawProduct, 3)).map(toPublicProduct);
  return <ProductDetailClient key={product.id} product={product} relatedProducts={related} />;
}

