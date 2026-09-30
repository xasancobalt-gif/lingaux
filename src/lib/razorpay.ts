import Razorpay from "razorpay";
import crypto from "crypto";
import { priceInr, isValidCheckout, type BillingPeriod, type CheckoutTier } from "@/lib/plans";

export const razorpay = process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
  ? new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! })
  : null;

export function getRazorpayPlan(tier: CheckoutTier, billingPeriod: BillingPeriod) {
  if (!isValidCheckout(tier, billingPeriod)) throw new Error("INVALID_CHECKOUT");
  const rupees = priceInr(tier, billingPeriod);
  const label = tier === "lifetime"
    ? "LINGAUX Pro Lifetime"
    : `LINGAUX ${tier === "pro_max" ? "Pro Max" : tier[0].toUpperCase() + tier.slice(1)} ${billingPeriod === "annual" ? "Annual" : "Monthly"}`;
  return { amount: rupees * 100, currency: "INR" as const, name: label };
}

export function isRazorpayConfigured() {
  return !!razorpay && !!process.env.RAZORPAY_KEY_ID;
}

export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string, secret: string) {
  const body = orderId + "|" + paymentId;
  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayWebhookSignature(payload: string, signature: string, secret: string) {
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
