export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/store/products/[slug] — public product detail (published only).
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const product = await prisma.product.findUnique({
    where: { slug },
    select: {
      id: true, slug: true, name: true, shortDesc: true, fullDesc: true, category: true, subcategory: true,
      image: true, gallery: true, regularPrice: true, salePrice: true, format: true,
      whatsIncluded: true, targetAudience: true, benefits: true, requirements: true, license: true,
      relatedSlugs: true, bumpSlug: true, seoTitle: true, seoDescription: true, featured: true, status: true,
      ctaType: true, ctaLabel: true, urgencyNote: true, socialProofNote: true, guaranteeNote: true,
      _count: { select: { orders: { where: { status: "paid" } } } },
    },
  });
  if (!product || product.status !== "published") {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  // Access-type products open their destination link directly — expose it.
  // Buy-type delivery paths stay private (signed URLs only, after payment).
  let accessUrl: string | null = null;
  if (product.ctaType === "access") {
    const row = await prisma.product.findUnique({ where: { slug }, select: { filePath: true } });
    if (row?.filePath && /^https?:\/\//i.test(row.filePath)) accessUrl = row.filePath;
  }

  // Related products (same category, configured slugs first)
  const relatedSlugs = (product.relatedSlugs || "").split(",").map((s) => s.trim()).filter(Boolean);
  const related = relatedSlugs.length
    ? await prisma.product.findMany({ where: { slug: { in: relatedSlugs }, status: "published" }, select: { slug: true, name: true, image: true, salePrice: true, regularPrice: true }, take: 4 })
    : await prisma.product.findMany({ where: { category: product.category, status: "published", slug: { not: slug } }, select: { slug: true, name: true, image: true, salePrice: true, regularPrice: true }, take: 4 });

  const bump = product.bumpSlug
    ? await prisma.product.findUnique({ where: { slug: product.bumpSlug }, select: { slug: true, name: true, shortDesc: true, salePrice: true, regularPrice: true, image: true, status: true } })
    : null;

  return NextResponse.json({
    product: { ...product, price: product.salePrice ?? product.regularPrice, accessUrl, sales: product._count?.orders ?? 0, _count: undefined },
    related,
    bump: bump && bump.status === "published" ? bump : null,
  });
}
