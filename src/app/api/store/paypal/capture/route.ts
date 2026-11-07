export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { capturePayPalOrder, verifyPayPalCapturedOrder } from "@/lib/paypal";
import { prisma } from "@/lib/prisma";
import { activateProductOrder } from "@/lib/store-orders";
import { auth } from "@/lib/auth";
import { appOrigin } from "@/lib/app-origin";

// GET — PayPal browser return. The session identifies the buyer; PayPal's API
// is the only proof of payment. Webhooks remain the fallback.
export async function GET(req: NextRequest) {
  const origin = appOrigin();
  const session = await auth();
  if (!session?.user?.email || !(session.user as any).id) {
    return NextResponse.redirect(`${origin}/platform?auth=signin`, 303);
  }

  const paypalOrderId = req.nextUrl.searchParams.get("token") || "";
  if (!paypalOrderId || paypalOrderId.length > 180 || !/^[A-Za-z0-9_-]+$/.test(paypalOrderId)) {
    return NextResponse.redirect(`${origin}/account?checkout=invalid`, 303);
  }

  try {
    const order = await prisma.productOrder.findUnique({
      where: { providerId: paypalOrderId },
    });
    if (!order || order.userId !== (session.user as any).id) {
      return NextResponse.redirect(`${origin}/account?checkout=unavailable`, 303);
    }
    if (order.status !== "paid") {
      await capturePayPalOrder(paypalOrderId);
      await verifyPayPalCapturedOrder(paypalOrderId, { userId: order.userId, amount: order.amount, currency: order.currency });
      await activateProductOrder("paypal", paypalOrderId);
    }
    return NextResponse.redirect(`${origin}/account?checkout=success`, 303);
  } catch (e) {
    console.error("[store paypal capture]", e instanceof Error ? e.name : "unknown");
    return NextResponse.redirect(`${origin}/account?checkout=pending`, 303);
  }
}