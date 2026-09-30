import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { activatePendingSubscription } from "@/lib/subscriptions";
import { entitlementsFor, normalizeAccessTier } from "@/lib/plans";
import Link from "next/link";

async function verifyCashfree(orderId: string): Promise<boolean> {
  const appId = process.env.CASHFREE_APP_ID;
  const secret = process.env.CASHFREE_SECRET_KEY;
  if (!appId || !secret) return false;
  const base = process.env.CASHFREE_ENV === "production" ? "https://api.cashfree.com" : "https://sandbox.cashfree.com";
  try {
    const res = await fetch(`${base}/pg/orders/${orderId}`, {
      headers: { "x-client-id": appId, "x-client-secret": secret, "x-api-version": "2023-08-01" },
      cache: "no-store",
    });
    if (!res.ok) return false;
    const j = await res.json();
    return j?.order_status === "PAID";
  } catch {
    return false;
  }
}

function tierLabel(plan: string) {
  if (plan === "pro_max") return "Pro Max";
  if (plan === "lifetime") return "Pro Lifetime";
  if (plan === "plus") return "Plus";
  if (plan === "pro") return "Pro";
  return "Free";
}

export default async function Success({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const params = await searchParams;
  const session = await auth();
  const provider = params.provider || "cashfree";
  const providerRef = params.order_id || params.orderId || null;

  let verified = false;
  let activePlan = "free";
  let billingPeriod = "";

  if (session?.user?.email) {
    const user = await prisma.user.findUnique({
      where: { email: session.user.email.toLowerCase() },
      select: { id: true, plan: true },
    });

    if (user) {
      activePlan = normalizeAccessTier(user.plan);

      if (provider === "cashfree" && providerRef && (await verifyCashfree(providerRef))) {
        try {
          const pending = await prisma.subscription.findUnique({
            where: { provider_providerId: { provider: "cashfree", providerId: providerRef } },
            select: { userId: true },
          });
          if (pending?.userId === user.id) {
            const sub = await activatePendingSubscription("cashfree", providerRef);
            if (sub.status === "active") {
              verified = true;
              activePlan = normalizeAccessTier(sub.plan);
              billingPeriod = sub.billingPeriod;
            }
          }
        } catch (e) {
          console.error("[subscription/success cashfree]", e);
        }
      } else if (providerRef) {
        const sub = await prisma.subscription.findUnique({
          where: { provider_providerId: { provider, providerId: providerRef } },
        }).catch(() => null);

        if (sub?.userId === user.id && sub.status === "active") {
          verified = true;
          activePlan = normalizeAccessTier(sub.plan);
          billingPeriod = sub.billingPeriod;
        }
      } else {
        const sub = await prisma.subscription.findFirst({
          where: { userId: user.id, provider, status: "active" },
          orderBy: { createdAt: "desc" },
        }).catch(() => null);

        if (sub) {
          verified = true;
          activePlan = normalizeAccessTier(sub.plan);
          billingPeriod = sub.billingPeriod;
        }
      }
    }
  }

  const entitlements = entitlementsFor(activePlan);
  const peerText = entitlements.peerSecondsPerDay === null
    ? "Unlimited peer speaking"
    : `${Math.floor(entitlements.peerSecondsPerDay / 60)} min/day peer speaking`;

  return (
    <div className="min-h-screen bg-mesh grid place-items-center p-6">
      <div className="glass-card rounded-[28px] p-8 max-w-[560px] w-full text-center">
        <div className={`w-16 h-16 rounded-full text-white grid place-items-center mx-auto text-2xl ${verified ? "bg-emerald-500" : "bg-amber-500"}`}>
          {verified ? "✓" : "…"}
        </div>

        <h1 className="mt-4 font-serif text-3xl font-bold">
          {verified ? <>You’re now <span className="text-gradient-gold">LINGAUX {tierLabel(activePlan)}</span></> : "Payment pending"}
        </h1>

        <p className="mt-2 text-white/60 text-sm">
          Provider: <b className="text-white">{provider}</b>
          {verified ? <> • Plan: <b className="text-white">{tierLabel(activePlan)}</b>{billingPeriod ? <> • <b className="text-white">{billingPeriod}</b></> : null} • Payment confirmed.</> : " • Confirmation may still be processing. Refresh after the gateway confirms payment."}
        </p>

        {verified && (
          <div className="mt-6 grid gap-3 text-left glass rounded-2xl p-4 text-sm">
            <div>✓ {entitlements.tripleScansPerMonth} full Triple Scans / month</div>
            <div>✓ {peerText}{entitlements.peerChat ? " + peer/private chat" : ""}</div>
            <div>✓ Academy access: {entitlements.academyLevel}</div>
            <div>✓ AI coaching depth: {entitlements.aiCoachDepth}</div>
          </div>
        )}

        <div className="mt-6 flex gap-3 justify-center">
          <Link href="/?tab=studio" className="px-6 py-3 rounded-full bg-white text-black font-bold">Go to Studio →</Link>
          <Link href="/" className="px-6 py-3 rounded-full glass">Dashboard</Link>
        </div>

        <div className="mt-4 text-xs text-white/40">Need help? lingauxofficial@gmail.com</div>
      </div>
    </div>
  );
}
