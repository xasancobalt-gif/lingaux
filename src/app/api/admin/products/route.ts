export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function requireAdmin() {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session?.user?.email || !(role === "admin" || role === "super_admin")) return null;
  return session;
}

// Legacy NOT NULL columns mirror the marketplace fields so the raw table stays valid.
function withLegacyMirror(data: Record<string, any>, existing?: Record<string, any>) {
  const merged = { ...existing, ...data };
  const out = { ...data };
  if (data.shortDesc !== undefined || data.fullDesc !== undefined) out.description = merged.shortDesc || merged.fullDesc || "";
  if (data.regularPrice !== undefined || data.salePrice !== undefined) out.price = merged.salePrice ?? merged.regularPrice ?? 0;
  if (data.status !== undefined) out.isActive = merged.status === "published";
  out.currency = "INR";
  return out;
}

// GET /api/admin/products — all products incl. drafts
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const products = await prisma.product.findMany({ orderBy: { updatedAt: "desc" } });
  return NextResponse.json({ products });
}

// POST /api/admin/products — create (starts as draft)
export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!body?.name || !body?.slug) return NextResponse.json({ error: "name and slug required" }, { status: 400 });
  const slug = String(body.slug).trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
  const exists = await prisma.product.findUnique({ where: { slug } });
  if (exists) return NextResponse.json({ error: "A product with this slug already exists" }, { status: 409 });

  const data = withLegacyMirror({
    slug,
    name: String(body.name).trim(),
    shortDesc: String(body.shortDesc ?? ""),
    fullDesc: String(body.fullDesc ?? ""),
    category: String(body.category || "general"),
    subcategory: body.subcategory || null,
    image: body.image || null,
    gallery: body.gallery || null,
    filePath: body.filePath || null,
    fileName: body.fileName || null,
    regularPrice: Math.max(0, Math.round(Number(body.regularPrice ?? 0))),
    salePrice: body.salePrice ? Math.max(0, Math.round(Number(body.salePrice))) : null,
    format: String(body.format || "PDF"),
    whatsIncluded: String(body.whatsIncluded ?? ""),
    targetAudience: String(body.targetAudience ?? ""),
    benefits: String(body.benefits ?? ""),
    requirements: String(body.requirements ?? ""),
    license: String(body.license || "Personal use"),
    relatedSlugs: body.relatedSlugs || null,
    bumpSlug: body.bumpSlug || null,
    ctaType: body.ctaType === "access" ? "access" : "buy",
    ctaLabel: body.ctaLabel || null,
    urgencyNote: body.urgencyNote || null,
    socialProofNote: body.socialProofNote || null,
    guaranteeNote: body.guaranteeNote || null,
    seoTitle: body.seoTitle || null,
    seoDescription: body.seoDescription || null,
    status: body.status === "published" ? "published" : "draft",
    featured: !!body.featured,
  });
  const product = await prisma.product.create({ data: data as any });
  return NextResponse.json({ product }, { status: 201 });
}

// PATCH /api/admin/products — update any field by id
export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!body?.id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const existing = await prisma.product.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: Record<string, any> = {};
  if (body.slug !== undefined) data.slug = String(body.slug).trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
  if (body.name !== undefined) data.name = String(body.name).trim();
  if (body.shortDesc !== undefined) data.shortDesc = String(body.shortDesc);
  if (body.fullDesc !== undefined) data.fullDesc = String(body.fullDesc);
  if (body.category !== undefined) data.category = String(body.category);
  if (body.subcategory !== undefined) data.subcategory = body.subcategory || null;
  if (body.image !== undefined) data.image = body.image || null;
  if (body.gallery !== undefined) data.gallery = body.gallery || null;
  if (body.filePath !== undefined) data.filePath = body.filePath || null;
  if (body.fileName !== undefined) data.fileName = body.fileName || null;
  if (body.regularPrice !== undefined) data.regularPrice = Math.max(0, Math.round(Number(body.regularPrice) || 0));
  if (body.salePrice !== undefined) data.salePrice = body.salePrice ? Math.max(0, Math.round(Number(body.salePrice))) : null;
  if (body.format !== undefined) data.format = String(body.format || "PDF");
  if (body.whatsIncluded !== undefined) data.whatsIncluded = String(body.whatsIncluded);
  if (body.targetAudience !== undefined) data.targetAudience = String(body.targetAudience);
  if (body.benefits !== undefined) data.benefits = String(body.benefits);
  if (body.requirements !== undefined) data.requirements = String(body.requirements);
  if (body.license !== undefined) data.license = String(body.license);
  if (body.relatedSlugs !== undefined) data.relatedSlugs = body.relatedSlugs || null;
  if (body.bumpSlug !== undefined) data.bumpSlug = body.bumpSlug || null;
  if (body.ctaType !== undefined) data.ctaType = body.ctaType === "access" ? "access" : "buy";
  if (body.ctaLabel !== undefined) data.ctaLabel = body.ctaLabel || null;
  if (body.urgencyNote !== undefined) data.urgencyNote = body.urgencyNote || null;
  if (body.socialProofNote !== undefined) data.socialProofNote = body.socialProofNote || null;
  if (body.guaranteeNote !== undefined) data.guaranteeNote = body.guaranteeNote || null;
  if (body.seoTitle !== undefined) data.seoTitle = body.seoTitle || null;
  if (body.seoDescription !== undefined) data.seoDescription = body.seoDescription || null;
  if (body.status !== undefined) data.status = body.status === "published" ? "published" : "draft";
  if (body.featured !== undefined) data.featured = !!body.featured;

  const product = await prisma.product.update({
    where: { id: body.id },
    data: withLegacyMirror(data, existing as any) as any,
  });
  return NextResponse.json({ product });
}

// DELETE /api/admin/products?id=... — deletes draft/failed orders with it; paid products are unpublished instead.
export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const paid = await prisma.productOrder.count({ where: { productId: id, status: "paid" } });
  if (paid > 0) {
    await prisma.product.update({ where: { id }, data: { status: "draft", isActive: false } });
    return NextResponse.json({ ok: true, unpublished: true, note: "Product has paid orders — unpublished instead of deleted." });
  }
  await prisma.productOrder.deleteMany({ where: { productId: id } });
  await prisma.product.delete({ where: { id } });
  return NextResponse.json({ ok: true, deleted: true });
}