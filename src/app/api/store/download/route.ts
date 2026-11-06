export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { signedProductDownload } from "@/lib/supabase";

// GET /api/store/download?orderId=... — entitlement-checked signed download.
// A customer can ONLY download files for products they actually paid for.
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const orderId = req.nextUrl.searchParams.get("orderId") || "";
  if (!orderId) return NextResponse.json({ error: "orderId required" }, { status: 400 });

  const order = await prisma.productOrder.findUnique({
    where: { id: orderId },
    include: { product: true },
  });
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  // Ownership: the order must belong to the caller AND be paid AND have a file.
  const user = await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() }, select: { id: true } });
  if (!user || order.userId !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (order.status !== "paid") return NextResponse.json({ error: "Payment not confirmed" }, { status: 402 });
  if (!order.product.filePath) return NextResponse.json({ error: "File not available — contact support." }, { status: 404 });

  // External delivery (e.g. Google Drive share link) — redirect the browser.
  if (/^https?:\/\//i.test(order.product.filePath)) {
    const url = new URL(order.product.filePath);
    return NextResponse.redirect(url, 302);
  }

  const url = await signedProductDownload(order.product.filePath, 1800);
  if (!url) return NextResponse.json({ error: "Download unavailable — try again." }, { status: 502 });

  return NextResponse.json({ url, fileName: order.product.fileName || order.product.name });
}
