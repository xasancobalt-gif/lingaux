import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { MarketplaceHeader } from "@/components/Marketplace/MarketplaceHeader";
import { ProductDetailClient, type DetailProduct, type RelatedProduct, type BumpProduct } from "./ProductDetailClient";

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

// Server-rendered detail: the client component receives everything as props —
// no fetch waterfall before first paint.
export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const row = await prisma.product
    .findUnique({
      where: { slug },
      select: {
        id: true, slug: true, name: true, shortDesc: true, fullDesc: true, category: true, subcategory: true,
        image: true, gallery: true, regularPrice: true, salePrice: true, format: true,
        whatsIncluded: true, targetAudience: true, benefits: true, requirements: true, license: true,
        relatedSlugs: true, bumpSlug: true, featured: true, status: true,
        ctaType: true, ctaLabel: true, urgencyNote: true, socialProofNote: true, guaranteeNote: true,
        filePath: true,
        _count: { select: { orders: { where: { status: "paid" } } } },
      },
    })
    .catch(() => null);
  if (!row || row.status !== "published") notFound();

  // Access-type products expose their destination URL; buy-type delivery stays private.
  let accessUrl: string | null = null;
  if (row.ctaType === "access" && row.filePath && /^https?:\/\//i.test(row.filePath)) accessUrl = row.filePath;

  const relatedSlugs = (row.relatedSlugs || "").split(",").map((s) => s.trim()).filter(Boolean);
  const relatedRows = relatedSlugs.length
    ? await prisma.product.findMany({ where: { slug: { in: relatedSlugs }, status: "published" }, select: { slug: true, name: true, image: true, salePrice: true, regularPrice: true }, take: 4 })
    : await prisma.product.findMany({ where: { category: row.category, status: "published", slug: { not: slug } }, select: { slug: true, name: true, image: true, salePrice: true, regularPrice: true }, take: 4 });

  const bumpRow = row.bumpSlug
    ? await prisma.product.findUnique({ where: { slug: row.bumpSlug }, select: { slug: true, name: true, shortDesc: true, salePrice: true, regularPrice: true, image: true, status: true } })
    : null;

  const product: DetailProduct = {
    id: row.id, slug: row.slug, name: row.name, shortDesc: row.shortDesc, fullDesc: row.fullDesc,
    category: row.category, subcategory: row.subcategory ?? undefined, image: row.image ?? undefined,
    gallery: row.gallery ?? undefined,
    regularPrice: row.regularPrice, salePrice: row.salePrice ?? undefined, format: row.format,
    whatsIncluded: row.whatsIncluded, targetAudience: row.targetAudience, benefits: row.benefits,
    requirements: row.requirements, license: row.license, featured: row.featured,
    ctaType: row.ctaType ?? undefined, ctaLabel: row.ctaLabel ?? undefined,
    urgencyNote: row.urgencyNote ?? undefined, socialProofNote: row.socialProofNote ?? undefined,
    guaranteeNote: row.guaranteeNote ?? undefined,
    sales: row._count?.orders ?? 0, accessUrl,
  };
  const related: RelatedProduct[] = relatedRows.map((r) => ({
    slug: r.slug, name: r.name, image: r.image ?? undefined,
    salePrice: r.salePrice ?? undefined, regularPrice: r.regularPrice,
  }));
  const bump: BumpProduct | null =
    bumpRow && bumpRow.status === "published"
      ? { slug: bumpRow.slug, name: bumpRow.name, shortDesc: bumpRow.shortDesc, salePrice: bumpRow.salePrice ?? undefined, regularPrice: bumpRow.regularPrice, image: bumpRow.image ?? undefined }
      : null;

  return (
    <div className="min-h-screen bg-[#06060A] text-white">
      <MarketplaceHeader />
      <ProductDetailClient slug={slug} product={product} related={related} bump={bump} />
    </div>
  );
}