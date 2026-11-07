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

function slugify(name: string) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

// GET /api/admin/categories — all categories with product usage counts
export async function GET() {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const [categories, grouped] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.product.groupBy({ by: ["category"], _count: { _all: true } }).catch(() => []),
  ]);
  const counts = new Map(grouped.map((g: any) => [g.category, g._count?._all ?? 0]));
  return NextResponse.json({
    categories: categories.map((c) => ({ ...c, productCount: counts.get(c.name) ?? 0 })),
  });
}

// POST /api/admin/categories — create { name, description? }
export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const name = String(body?.name || "").trim();
  if (!name) return NextResponse.json({ error: "Category name is required" }, { status: 400 });
  const slug = slugify(name);
  if (!slug) return NextResponse.json({ error: "Category name must contain letters or numbers" }, { status: 400 });
  const exists = await prisma.category.findUnique({ where: { slug } });
  if (exists) return NextResponse.json({ error: "That category already exists" }, { status: 409 });
  const category = await prisma.category.create({
    data: { name: name.slice(0, 60), slug, description: String(body?.description || "").slice(0, 200) },
  });
  return NextResponse.json({ category }, { status: 201 });
}

// PATCH /api/admin/categories — rename { id, name, description? }
// Renaming updates every product that used the old name so nothing is orphaned.
export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  if (!body?.id || !String(body?.name || "").trim()) return NextResponse.json({ error: "id and name required" }, { status: 400 });
  const existing = await prisma.category.findUnique({ where: { id: body.id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const name = String(body.name).trim().slice(0, 60);
  const slug = slugify(name);
  const clash = await prisma.category.findUnique({ where: { slug } });
  if (clash && clash.id !== existing.id) return NextResponse.json({ error: "That category already exists" }, { status: 409 });

  const [category] = await prisma.$transaction([
    prisma.category.update({ where: { id: existing.id }, data: { name, slug, description: body.description !== undefined ? String(body.description).slice(0, 200) : existing.description } }),
    ...(name !== existing.name
      ? [prisma.product.updateMany({ where: { category: existing.name }, data: { category: name } })]
      : []),
  ]);
  return NextResponse.json({ category });
}

// DELETE /api/admin/categories?id=... — only when no products use it
export async function DELETE(req: NextRequest) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const inUse = await prisma.product.count({ where: { category: category.name } });
  if (inUse > 0) {
    return NextResponse.json({ error: `${inUse} product(s) still use "${category.name}" — reassign them first.` }, { status: 409 });
  }
  await prisma.category.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}