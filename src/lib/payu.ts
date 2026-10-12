import crypto from "crypto";
import { priceInr, isValidCheckout, type BillingPeriod, type CheckoutTier } from "@/lib/plans";

function sha512(value: string) {
  return crypto.createHash("sha512").update(value).digest("hex");
}

export function isPayUConfigured() {
  return !!process.env.PAYU_KEY && !!process.env.PAYU_SALT;
}

export function getPayUEnvironment() {
  return process.env.PAYU_ENV === "live" ? "live" : "test";
}

export function getPayUPaymentUrl() {
  return getPayUEnvironment() === "live"
    ? "https://secure.payu.in/_payment"
    : "https://test.payu.in/_payment";
}

export function getPayUVerifyUrl() {
  return getPayUEnvironment() === "live"
    ? "https://info.payu.in/merchant/postservice.php?form=2"
    : "https://test.payu.in/merchant/postservice.php?form=2";
}

export function getPayUPlan(tier: CheckoutTier, billingPeriod: BillingPeriod) {
  if (!isValidCheckout(tier, billingPeriod)) throw new Error("INVALID_CHECKOUT");
  const amount = priceInr(tier, billingPeriod);
  const label = tier === "pro_max" ? "Pro Max" : tier === "lifetime" ? "Pro Lifetime" : tier[0].toUpperCase() + tier.slice(1);
  const period = tier === "lifetime" ? "Lifetime" : billingPeriod === "annual" ? "Annual" : "Monthly";
  return { amount, currency: "INR", productInfo: `LINGAUX ${label} ${period}` };
}

export function createPayURequestHash(args: {
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  udf1?: string;
  udf2?: string;
  udf3?: string;
  udf4?: string;
  udf5?: string;
}) {
  const key = process.env.PAYU_KEY!;
  const salt = process.env.PAYU_SALT!;
  const { txnid, amount, productinfo, firstname, email } = args;
  const udf1 = args.udf1 || "";
  const udf2 = args.udf2 || "";
  const udf3 = args.udf3 || "";
  const udf4 = args.udf4 || "";
  const udf5 = args.udf5 || "";
  return sha512(`${key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|${udf1}|${udf2}|${udf3}|${udf4}|${udf5}||||||${salt}`);
}

export function verifyPayUResponseHash(payload: Record<string, string>) {
  const salt = process.env.PAYU_SALT;
  const key = process.env.PAYU_KEY;
  if (!salt || !key || !payload.hash || payload.key !== key) return false;

  const sequence = [
    salt,
    payload.status || "",
    ...(payload.splitInfo ? [payload.splitInfo] : []),
    "",
    "",
    "",
    "",
    "",
    payload.udf5 || "",
    payload.udf4 || "",
    payload.udf3 || "",
    payload.udf2 || "",
    payload.udf1 || "",
    payload.email || "",
    payload.firstname || "",
    payload.productinfo || "",
    payload.amount || "",
    payload.txnid || "",
    payload.key || "",
  ].join("|");

  const additionalCharges = payload.additional_charges || payload.additionalCharges || "";
  const base = additionalCharges
    ? `${additionalCharges}|${sequence}`
    : sequence;

  const calculated = sha512(base);
  const received = payload.hash.toLowerCase();
  if (calculated.length !== received.length) return false;
  return crypto.timingSafeEqual(Buffer.from(calculated), Buffer.from(received));
}

export async function verifyPayUPayment(txnid: string) {
  const key = process.env.PAYU_KEY!;
  const salt = process.env.PAYU_SALT!;
  const command = "verify_payment";
  const hash = sha512(`${key}|${command}|${txnid}|${salt}`);
  const body = new URLSearchParams({ key, command, var1: txnid, hash });

  const res = await fetch(getPayUVerifyUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });

  if (!res.ok) throw new Error(`PAYU_VERIFY_HTTP_${res.status}`);
  const json = await res.json();
  const detail = json?.transaction_details?.[txnid];
  if (!detail) throw new Error("PAYU_TRANSACTION_NOT_FOUND");
  // PayU may return HTTP 200 for an API-level failure. Never treat that as proof.
  if (String(json?.status) !== "1") throw new Error("PAYU_VERIFY_NOT_CONFIRMED");
  return detail as Record<string, any>;
}
