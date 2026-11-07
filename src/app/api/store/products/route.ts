export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/store/products — public catalog: published products with search,
// category filter, sort. No auth required (browsing is open).

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim().slice(0, 80);
  const category = (url.searchParams.get("category") || "").trim().slice(0, 40);
  const sort = url.searchParams.get("sort") || "newest"; // newest | price_asc | price_desc | popular

  const where: Record<string, any> = { status: "published" };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { shortDesc: { contains: q, mode: "insensitive" } },
      { category: { contains: q, mode: "insensitive" } },
    ];
  }
  if (category && category !== "all") where.category = category;

  const orderBy =
    sort === "price_asc" ? [{ salePrice: "asc" }, { regularPrice: "asc" }] :
    sort === "price_desc" ? [{ salePrice: "desc" }, { regularPrice: "desc" }] :
    sort === "popular" ? [{ orders: { _count: "desc" } }] :
    [{ createdAt: "desc" }];

  const products = await prisma.product.findMany({
    where,
    orderBy: orderBy as any,
    take: 60,
    select: {
      id: true, slug: true, name: true, shortDesc: true, category: true, subcategory: true,
      image: true, regularPrice: true, salePrice: true, format: true, featured: true, createdAt: true,
      ctaType: true,
      _count: { select: { orders: { where: { status: "paid" } } } },
    },
  });

  const categories = await prisma.product.groupBy({ by: ["category"], where: { status: "published" }, _count: { _all: true } }).catch(() => []);

  return NextResponse.json({
    products: products.map((p) => ({
      ...p,
      sales: p._count?.orders ?? 0,
      _count: undefined,
      price: p.salePrice ?? p.regularPrice,
    })),
    categories: categories.map((c: any) => ({ category: c.category, count: c._count?._all ?? 0 })),
  });
}
