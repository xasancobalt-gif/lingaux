"use client";

import { ProductDetailClient } from "./ProductDetailClient";

export const dynamicParams = false;

export default function ProductDetailPage({ params }: { params: { slug: string } }) {
  return <ProductDetailClient slug={params.slug} />;
}