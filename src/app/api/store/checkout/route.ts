export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { availableCoins } from "@/lib/subscriptions";
import { activateProductOrder } from "@/lib/store-orders";
import { z } from "zod";

const schema = z.object({
  slug: z.string().min(1),
  bumpSlug: z.string().optional(),
  provider: z.enum(["razorpay", "paytm", "paypal", "payu"]),
  useCoins: z.boolean().optional(),
  email: z.string().email().optional(),
  coupon: z.string().optional(),
});

const COUPON_100_OFF = "LINGAUX100";

function baseUrl(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto") || "https";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "lingaux.online";
  return `${proto}://${host}`;
}

// POST /api/store/checkout — one-time product purchase (order bumps supported).
// Creates a pending ProductOrder and a gateway order; webhooks/capture activate.
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });

  // No sign-in wall: the email typed at checkout IS the delivery account.
  // Signed-in users keep their existing account (and coins); guests get a
  // lightweight passwordless user row so the order FK holds and the SMTP
  // purchase email can be delivered.
  const session = await auth();
  let user = session?.user?.email
    ? await prisma.user.findUnique({ where: { email: session.user.email.toLowerCase() } })
    : null;
  if (!user) {
    if (!parsed.data.email) {
      return NextResponse.json({ error: "Enter your email so we can deliver your purchase." }, { status: 400 });
    }
    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    user = existing ?? (await prisma.user.create({
      data: { email, name: email.split("@")[0].slice(0, 30) },
    }));
  }

  const product = await prisma.product.findUnique({ where: { slug: parsed.data.slug } });
  if (!product || product.status !== "published") return NextResponse.json({ error: "Product not available" }, { status: 404 });
  if (product.ctaType === "access") return NextResponse.json({ error: "This product is free to access — no payment needed." }, { status: 409 });
  if (!product.filePath) return NextResponse.json({ error: "File not ready — contact support." }, { status: 409 });

  // Order bump: optional complementary product, added at the customer's choice.
  let bump: typeof product | null = null;
  if (parsed.data.bumpSlug) {
    const b = await prisma.product.findUnique({ where: { slug: parsed.data.bumpSlug } });
    if (b && b.status === "published" && product.bumpSlug === b.slug) bump = b;
  }

  const basePrice = (product.salePrice ?? product.regularPrice) + (bump ? (bump.salePrice ?? bump.regularPrice) : 0);

  // Coins: genuine balance, capped at the total, deducted server-side on activation.
  // Guests (no verified session) never spend coins — coins require being signed in.
  const spendableCoins = session?.user?.email ? await availableCoins(user.id, user.coins) : 0;
  const coinsApplied = parsed.data.useCoins ? Math.min(spendableCoins, Math.round(basePrice / 100)) : 0;
  let payablePaise = Math.max(100, basePrice - coinsApplied * 100); // min ₹1 charge when coins don't fully cover

  // Coupon: 100% off
  if (parsed.data.coupon === COUPON_100_OFF) {
    payablePaise = 0;
  }

  const orderId = `LP_${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

  // 100% off coupon → free order, skip payment gateway, mark paid directly.
  if (payablePaise === 0) {
    await prisma.productOrder.create({
      data: {
        userId: user.id,
        productId: product.id,
        amount: 0,
        currency: "INR",
        status: "paid",
        provider: "coupon",
        providerId: orderId,
        coinsApplied: 0,
      },
    });
    await activateProductOrder("coupon", orderId).catch((e: any) =>
      console.error("[store coupon activate]", e?.message || e),
    );
    return NextResponse.json({ free: true, orderId, amount: 0 });
  }

  // PayPal uses its own order id as the ProductOrder providerId (like subscriptions).
  // PayPal cannot settle INR — charge USD via PAYPAL_USD_RATE (INR per 1 USD).
  if (parsed.data.provider === "paypal") {
    const { isPayPalConfigured, createPayPalProductOrder } = await import("@/lib/paypal");
    if (!isPayPalConfigured()) return NextResponse.json({ error: "PayPal not configured.", code: "NOT_CONFIGURED" }, { status: 503 });
    const rate = Math.max(1, Number(process.env.PAYPAL_USD_RATE) || 90);
    const amountUsd = Math.max(0.99, Math.round(((payablePaise / 100) / rate) * 100) / 100);
    const usdCents = Math.round(amountUsd * 100);
    let pp: { approveUrl: string; orderId: string };
    try {
      pp = await createPayPalProductOrder({
        name: bump ? `${product.name} + ${bump.name}` : product.name,
        amountUsd,
        userId: user.id,
        email: user.email!,
        origin: baseUrl(req),
      });
    } catch (e: any) {
      console.error("[store paypal create]", e?.message || e);
      return NextResponse.json({ error: "PayPal checkout could not start — try again." }, { status: 502 });
    }
    // amount = actually-charged value in the order's own currency (USD cents),
    // so capture verification compares like against like.
    await prisma.productOrder.create({
      data: { userId: user.id, productId: product.id, amount: usdCents, currency: "USD", status: "pending", provider: "paypal", providerId: pp.orderId, coinsApplied },
    });
    return NextResponse.json({ approveUrl: pp.approveUrl, orderId: pp.orderId });
  }

  // PayU: hash-signed form POST from the browser; callback verifies server-side.
  if (parsed.data.provider === "payu") {
    const { isPayUConfigured, getPayUPaymentUrl, createPayURequestHash } = await import("@/lib/payu");
    if (!isPayUConfigured()) return NextResponse.json({ error: "PayU not configured.", code: "NOT_CONFIGURED" }, { status: 503 });
    await prisma.productOrder.create({
      data: { userId: user.id, productId: product.id, amount: payablePaise, currency: "INR", status: "pending", provider: "payu", providerId: orderId, coinsApplied },
    });
    const amount = (payablePaise / 100).toFixed(2);
    const firstname = (user.name || "LINGAUX").split(" ")[0].slice(0, 30);
    const productinfo = (bump ? `${product.name} + ${bump.name}` : product.name).slice(0, 90);
    const params: Record<string, string> = {
      key: process.env.PAYU_KEY!,
      txnid: orderId,
      amount,
      productinfo: productinfo,
      firstname,
      email: user.email!,
      udf1: orderId,
      surl: `${baseUrl(req)}/api/store/payu/callback`,
      furl: `${baseUrl(req)}/account?checkout=failed`,
    };
    params.hash = createPayURequestHash({
      txnid: params.txnid, amount: params.amount, productinfo: params.productinfo,
      firstname: params.firstname, email: params.email, udf1: params.udf1,
    });
    return NextResponse.json({ payuUrl: getPayUPaymentUrl(), params, orderId });
  }

  await prisma.productOrder.create({
    data: {
      userId: user.id,
      productId: product.id,
      amount: payablePaise,
      currency: "INR",
      status: "pending",
      provider: parsed.data.provider,
      providerId: orderId,
      coinsApplied,
    },
  });

  const callbackUrl = `${baseUrl(req)}/api/webhooks/paytm`;

  if (parsed.data.provider === "paytm") {
    const { initiatePaytmTransaction, isPaytmConfigured, paytmMid, paytmMode, paytmBase } = await import("@/lib/paytm");
    if (!isPaytmConfigured()) return NextResponse.json({ error: "Paytm not configured.", code: "NOT_CONFIGURED" }, { status: 503 });
    const init = await initiatePaytmTransaction(orderId, payablePaise / 100, user.id, callbackUrl, user.phone || undefined);
    if (!init?.txnToken) return NextResponse.json({ error: "Paytm order failed — try again." }, { status: 502 });
    return NextResponse.json({ txnToken: init.txnToken, orderId, mid: paytmMid(), amount: payablePaise / 100, mode: paytmMode(), scriptBase: paytmBase() });
  }

  // razorpay
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return NextResponse.json({ error: "Razorpay not configured.", code: "NOT_CONFIGURED" }, { status: 503 });
  const auth2 = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  const r = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth2}`, "Content-Type": "application/json" },
    body: JSON.stringify({ amount: payablePaise, currency: "INR", receipt: orderId, notes: { userId: user.id, product: product.slug, bump: bump?.slug || "" } }),
  });
  const rj = await r.json().catch(() => ({}));
  if (!r.ok || !rj?.id) {
    console.error("[store razorpay] order failed", r.status, rj);
    return NextResponse.json({ error: "Payment order failed" }, { status: 502 });
  }
  return NextResponse.json({ razorpayOrderId: rj.id, amount: rj.amount, currency: rj.currency, keyId, orderId });
}