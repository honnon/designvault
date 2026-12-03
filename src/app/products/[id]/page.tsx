import { notFound } from 'next/navigation';
import { getCatalogProduct, publishedProducts, getRelatedProducts, toPublicProduct } from '@/data-access/catalog';
import ProductDetailClient from './ProductDetailClient';
import type { Metadata } from 'next';

export function generateStaticParams() {
  return publishedProducts().map((product) => ({ id: product.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = getCatalogProduct(id);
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
  const rawProduct = getCatalogProduct(id);
  if (!rawProduct) notFound();
  const product = toPublicProduct(rawProduct);
  const related = getRelatedProducts(rawProduct, 3).map(toPublicProduct);
  return <ProductDetailClient product={product} relatedProducts={related} />;
}

