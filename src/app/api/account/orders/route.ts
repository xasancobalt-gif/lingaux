export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/account/orders — the caller's product orders with product info.
export async function GET() {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() }, select: { id: true } });
  if (!user) return NextResponse.json({ orders: [] });

  const orders = await prisma.productOrder.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      product: { select: { slug: true, name: true, format: true, image: true, regularPrice: true, salePrice: true } },
    },
  });

  return NextResponse.json({ orders });
}