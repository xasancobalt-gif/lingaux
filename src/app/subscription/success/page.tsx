import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { entitlementsFor, normalizeAccessTier } from "@/lib/plans";
import Link from "next/link";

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
  const provider = params.provider || "payment";
  const providerRef = params.order_id || params.orderId || params.txnid || null;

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

      if (providerRef) {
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
          <Link href="/start" className="px-6 py-3 rounded-full bg-white text-black font-bold">Continue training →</Link>
          <Link href="/" className="px-6 py-3 rounded-full glass">Dashboard</Link>
        </div>

        <div className="mt-4 text-xs text-white/40">Need help? xasancobalt@gmail.com</div>
      </div>
    </div>
  );
}
