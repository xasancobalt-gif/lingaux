import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MarketplaceHeader } from "@/components/Marketplace/MarketplaceHeader";
import { ProductDetailClient } from "./ProductDetailClient";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const product = await prisma.product
    .findUnique({
      where: { slug },
      select: { name: true, seoTitle: true, seoDescription: true, shortDesc: true, image: true, status: true },
    })
    .catch(() => null);
  if (!product || product.status !== "published") return { title: "Product" };
  const title = product.seoTitle || `${product.name} — Instant PDF Download`;
  const description = product.seoDescription || product.shortDesc || "Premium educational digital product. Instant download.";
  return {
    title,
    description,
    openGraph: { title, description, images: product.image ? [product.image] : undefined },
  };
}

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const product = await prisma.product
    .findUnique({
      where: { slug },
      select: { status: true },
    })
    .catch(() => null);
  if (!product || product.status !== "published") notFound();

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white">
      <MarketplaceHeader />
      <ProductDetailClient slug={slug} />
    </div>
  );
}