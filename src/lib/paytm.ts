// ============================================================================
// LINGAUX — Paytm Payments Gateway (India).
// Env (Vercel): PAYTM_MID, PAYTM_KEY_SECRET (Merchant Key from Dashboard →
//               Developer Settings → API Keys), PAYTM_ENV (sandbox|production).
// Checksum: HMAC-SHA256 of the request-body JSON, base64 — the documented
// server-side signature for Paytm's v3 APIs. Never trust callback payloads;
// always verify via the v3/status API.
// ============================================================================

import crypto from "crypto";

export function isPaytmConfigured(): boolean {
  return !!(process.env.PAYTM_MID || "").trim() && !!(process.env.PAYTM_KEY_SECRET || "").trim();
}

export function paytmMid(): string {
  return (process.env.PAYTM_MID || "").trim();
}

export function paytmBase(): string {
  return process.env.PAYTM_ENV === "production" ? "https://securegw.paytm.in" : "https://securegw-stage.paytm.in";
}

export function paytmMode(): "sandbox" | "production" {
  return process.env.PAYTM_ENV === "production" ? "production" : "sandbox";
}

function merchantKey(): string {
  return (process.env.PAYTM_KEY_SECRET || "").trim();
}

// HMAC-SHA256(bodyJson, merchantKey) → base64
export function paytmChecksum(bodyObj: object): string {
  return crypto.createHmac("sha256", merchantKey()).update(JSON.stringify(bodyObj)).digest("base64");
}

// POST {base}/theia/api/v1/initiateTransaction → txnToken
export async function initiatePaytmTransaction(
  orderId: string,
  amountRupees: number,
  customerId: string,
  callbackUrl: string,
  phone?: string
): Promise<{ txnToken: string } | null> {
  const body: Record<string, any> = {
    mid: paytmMid(),
    orderId,
    amount: amountRupees.toFixed(2), // string, rupees with decimals
    callbackUrl,
    customerId,
  };
  if (phone) body.mobileNo = phone;
  const signature = paytmChecksum(body);
  try {
    const res = await fetch(`${paytmBase()}/theia/api/v1/initiateTransaction?mid=${paytmMid()}&orderId=${orderId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ head: { signature }, body }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[paytm initiate] failed:", res.status, (await res.text()).slice(0, 300));
      return null;
    }
    const j = await res.json();
    if (j?.body?.txnToken && j?.body?.resultInfo?.resultStatus === "S") return { txnToken: j.body.txnToken };
    console.error("[paytm initiate] rejected:", JSON.stringify(j?.body?.resultInfo || j).slice(0, 300));
    return null;
  } catch (e: any) {
    console.error("[paytm initiate]", e?.message || e);
    return null;
  }
}

// POST {base}/v3/status — the ONLY trusted source of payment truth.
export async function paytmOrderStatus(orderId: string): Promise<{ status: string; amount?: string } | null> {
  const body = { mid: paytmMid(), orderId };
  const signature = paytmChecksum(body);
  try {
    const res = await fetch(`${paytmBase()}/v3/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ head: { signature }, body }),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("[paytm status] failed:", res.status);
      return null;
    }
    const j = await res.json();
    return {
      status: j?.body?.resultInfo?.resultStatus || "",
      amount: j?.body?.txnAmount,
    };
  } catch (e: any) {
    console.error("[paytm status]", e?.message || e);
    return null;
  }
}
