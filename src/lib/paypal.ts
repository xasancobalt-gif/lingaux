import { PLAN_PRICING, priceUsd, isValidCheckout, type BillingPeriod, type CheckoutTier, type PaidTier } from "@/lib/plans";

export function getPayPalPlan(tier: CheckoutTier, billingPeriod: BillingPeriod) {
  if (!isValidCheckout(tier, billingPeriod)) throw new Error("INVALID_CHECKOUT");
  if (tier === "lifetime") {
    const amount = PLAN_PRICING.lifetime.lifetime.USD;
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("PAYPAL_LIFETIME_PRICE_NOT_CONFIGURED");
    }
    return { amount: amount.toFixed(2), currency: "USD", name: "LINGAUX Pro Lifetime" };
  }
  const usd = priceUsd(tier as PaidTier, billingPeriod as "monthly" | "annual");
  const nameTier = tier === "pro_max" ? "Pro Max" : tier[0].toUpperCase() + tier.slice(1);
  return { amount: usd.toFixed(2), currency: "USD", name: `LINGAUX ${nameTier} ${billingPeriod === "annual" ? "Annual" : "Monthly"}` };
}

export function getPayPalBaseUrl() {
  return process.env.PAYPAL_MODE === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

export function isPayPalConfigured() {
  return !!process.env.PAYPAL_CLIENT_ID && !!process.env.PAYPAL_SECRET;
}

export async function getPayPalAccessToken(): Promise<string> {
  const id = process.env.PAYPAL_CLIENT_ID?.trim();
  const secret = process.env.PAYPAL_SECRET?.trim();
  if (!id || !secret) throw new Error("PAYPAL_CREDENTIALS_MISSING");
  const base = getPayPalBaseUrl();
  const auth = Buffer.from(`${id}:${secret}`).toString("base64");
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) {
    if (res.status === 401) {
      console.error("[paypal oauth diagnostics]", {
        mode: process.env.PAYPAL_MODE === "live" ? "live" : "sandbox",
        clientIdLength: id.length,
        secretLength: secret.length,
        clientIdHasInternalWhitespace: /\s/.test(id),
        secretHasInternalWhitespace: /\s/.test(secret),
      });
    }
    throw new Error(`PayPal auth failed: ${res.status} ${await res.text()}`);
  }
  const j = await res.json();
  return j.access_token as string;
}

export async function createPayPalOrder(tier: CheckoutTier, billingPeriod: BillingPeriod, userId: string, email: string) {
  const cfg = getPayPalPlan(tier, billingPeriod);
  const base = getPayPalBaseUrl();
  const token = await getPayPalAccessToken();
  const origin = process.env.AUTH_URL || "http://localhost:3000";

  const res = await fetch(`${base}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: `LINGAUX_${userId}_${Date.now()}`,
          custom_id: JSON.stringify({ userId, tier, billingPeriod, provider: "paypal" }),
          description: cfg.name,
          amount: { currency_code: cfg.currency, value: cfg.amount },
        },
      ],
      application_context: {
        brand_name: "LINGAUX",
        shipping_preference: "NO_SHIPPING",
        user_action: "PAY_NOW",
        return_url: `${origin}/api/checkout/paypal/capture?tier=${tier}&billingPeriod=${billingPeriod}`,
        cancel_url: `${origin}/subscription/cancel`,
      },
    }),
  });

  if (!res.ok) throw new Error(`PayPal create order failed: ${await res.text()}`);
  const order = await res.json();
  // order.links contains approve
  const approve = order.links?.find((l: any) => l.rel === "approve")?.href as string | undefined;
  return { order, approveUrl: approve, orderId: order.id as string };
}

// One-time product purchase (marketplace). Mirrors createPayPalOrder but for
// arbitrary USD amounts (PayPal cannot settle INR); capture is completed by
// /api/store/paypal/capture.
export async function createPayPalProductOrder(args: {
  name: string; amountUsd: number; userId: string; email: string; origin: string;
}) {
  const base = getPayPalBaseUrl();
  const token = await getPayPalAccessToken();
  const origin = args.origin || process.env.AUTH_URL || "http://localhost:3000";
  const value = args.amountUsd.toFixed(2);

  const res = await fetch(`${base}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: `LINGAUX_PRODUCT_${args.userId}_${Date.now()}`,
          custom_id: JSON.stringify({ userId: args.userId, provider: "paypal", kind: "product" }),
          description: args.name.slice(0, 127),
          amount: { currency_code: "USD", value },
        },
      ],
      application_context: {
        brand_name: "LINGAUX",
        shipping_preference: "NO_SHIPPING",
        user_action: "PAY_NOW",
        return_url: `${origin}/api/store/paypal/capture`,
        cancel_url: `${origin}/account?checkout=cancelled`,
      },
    }),
  });

  if (!res.ok) throw new Error(`PayPal create product order failed: ${await res.text()}`);
  const order = await res.json();
  const approve = order.links?.find((l: any) => l.rel === "approve")?.href as string | undefined;
  if (!approve) throw new Error("PayPal approve URL missing");
  return { approveUrl: approve, orderId: order.id as string };
}

export async function capturePayPalOrder(orderId: string) {
  const base = getPayPalBaseUrl();
  const token = await getPayPalAccessToken();
  const res = await fetch(`${base}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`PayPal capture failed: ${await res.text()}`);
  return res.json();
}

export async function verifyPayPalWebhook(headers: Headers, rawBody: string): Promise<boolean> {
  // Webhooks can grant paid access, so verification is mandatory.
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  if (!webhookId) {
    console.error("[paypal webhook] PAYPAL_WEBHOOK_ID is not configured");
    return false;
  }
  try {
    const base = getPayPalBaseUrl();
    const token = await getPayPalAccessToken();
    const res = await fetch(`${base}/v1/notifications/verify-webhook-signature`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        transmission_id: headers.get("paypal-transmission-id"),
        transmission_time: headers.get("paypal-transmission-time"),
        cert_id: headers.get("paypal-cert-id"),
        auth_algo: headers.get("paypal-auth-algo"),
        transmission_sig: headers.get("paypal-transmission-sig"),
        webhook_id: webhookId,
        webhook_event: JSON.parse(rawBody),
      }),
    });
    const j = await res.json();
    return j.verification_status === "SUCCESS";
  } catch (e) {
    console.error("[paypal webhook verify]", e);
    return false;
  }
}

/** Reconcile with PayPal's API; redirects and webhook event metadata are not payment proof. */
export async function verifyPayPalCapturedOrder(orderId: string, expected: {
  userId: string; amount: number | null; currency: string | null;
}) {
  if (!expected.currency || expected.amount === null) throw new Error("PAYPAL_EXPECTED_PAYMENT_MISSING");
  const token = await getPayPalAccessToken();
  const res = await fetch(`${getPayPalBaseUrl()}/v2/checkout/orders/${encodeURIComponent(orderId)}`, {
    headers: { Authorization: `Bearer ${token}` }, cache: "no-store",
  });
  if (!res.ok) throw new Error(`PAYPAL_ORDER_VERIFY_HTTP_${res.status}`);
  const order = await res.json();
  if (order.id !== orderId || order.status !== "COMPLETED") throw new Error("PAYPAL_ORDER_NOT_COMPLETED");
  const units = order.purchase_units;
  if (!Array.isArray(units) || units.length !== 1) throw new Error("PAYPAL_PURCHASE_UNITS_INVALID");
  const unit = units[0];
  let custom: { userId?: string; provider?: string } = {};
  try { custom = JSON.parse(unit.custom_id || "{}"); } catch {}
  if (custom.userId !== expected.userId || custom.provider !== "paypal") throw new Error("PAYPAL_OWNER_MISMATCH");
  const captures = unit.payments?.captures;
  if (!Array.isArray(captures) || captures.length !== 1 || captures[0].status !== "COMPLETED") {
    throw new Error("PAYPAL_CAPTURE_NOT_COMPLETED");
  }
  const paid = captures[0].amount;
  if (paid?.currency_code !== expected.currency ||
      !/^\d+\.\d{2}$/.test(String(paid?.value || "")) ||
      Math.round(Number(paid.value) * 100) !== expected.amount) {
    throw new Error("PAYPAL_AMOUNT_MISMATCH");
  }
  return true;
}
