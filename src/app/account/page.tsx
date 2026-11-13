"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { MarketplaceHeader } from "@/components/Marketplace/MarketplaceHeader";
import { Footer } from "@/components/Marketplace/Footer";

interface Order {
  id: string;
  status: string;
  amount: number;
  currency: string;
  coinsApplied: number;
  provider: string;
  createdAt: string;
  product: { slug: string; name: string; format: string; image?: string; regularPrice: number; salePrice?: number };
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-[#06060A] text-white/60">Loading…</div>}>
      <AccountInner />
    </Suspense>
  );
}

function AccountInner() {
  const { data: session, status } = useSession();
  const params = useSearchParams();
  const checkoutStatus = params.get("checkout");
  const [orders, setOrders] = useState<Order[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== "authenticated") { setLoading(false); return; }
    Promise.all([
      fetch("/api/account/orders").then((r) => (r.ok ? r.json() : { orders: [] })),
      fetch("/api/profile").then((r) => (r.ok ? r.json() : {})).catch(() => ({})),
    ])
      .then(([o, p]: [any, any]) => { setOrders(o.orders || []); setProfile(p.profile); })
      .catch(() => setError("Could not load your account. Refresh to retry."))
      .finally(() => setLoading(false));
  }, [status]);

  const download = async (orderId: string) => {
    setDownloading(orderId);
    try {
      const res = await fetch(`/api/store/download?orderId=${orderId}`);
      const data = await res.json();
      if (res.ok && data.url) {
        window.open(data.url, "_blank", "noopener");
      } else if (res.status === 302 || res.redirected) {
        // handled by browser
      } else {
        setError(data.error || "Download unavailable");
      }
    } finally {
      setDownloading(null);
    }
  };

  if (status === "loading") return <div className="grid min-h-screen place-items-center bg-[#06060A] text-white/60">Loading…</div>;

  if (status !== "authenticated") {
    // Preserve exactly where the buyer was (e.g. /account?checkout=success) so
    // sign-in drops them straight back onto it.
    const qs = params.toString();
    const backTo = `/account${qs ? `?${qs}` : ""}`;
    return (
    <div className="min-h-screen bg-[#06060A] text-white">
      <MarketplaceHeader />
      <div className="grid place-items-center px-4 py-32">
        <div className="glass-card w-full max-w-md rounded-3xl p-10 text-center">
          <h1 className="text-3xl font-bold" style={{ fontFamily: "var(--font-cormorant)" }}>My Account</h1>
          <p className="mt-3 text-sm text-white/60">Sign in to see your purchases and downloads.</p>
          <Link href={`/signin?callbackUrl=${encodeURIComponent(backTo)}`} className="mt-8 inline-block w-full rounded-2xl bg-amber-400 px-6 py-3.5 font-extrabold text-slate-900 transition hover:bg-amber-300">Sign in</Link>
        </div>
      </div>
      <Footer />
    </div>
    );
  }

  const banner = checkoutStatus === "success"
    ? { tone: "emerald", text: "Payment confirmed — your purchase is ready below." }
    : checkoutStatus === "pending"
      ? { tone: "amber", text: "Payment is still being confirmed. Refresh in a minute — it will appear here automatically." }
      : checkoutStatus === "cancelled" || checkoutStatus === "failed"
        ? { tone: "rose", text: "Checkout was cancelled or failed — nothing was charged. You can try again anytime." }
        : null;

  const paid = orders.filter((o) => o.status === "paid");
  const email = session.user?.email;

  return (
    <div className="min-h-screen bg-[#06060A] text-white">
      <MarketplaceHeader />
      <main className="container mx-auto max-w-5xl px-4 py-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold" style={{ fontFamily: "var(--font-cormorant)" }}>My Account</h1>
            <p className="mt-1 text-sm text-white/50">{email}</p>
          </div>
          <div className="flex items-center gap-2">
            {profile?.coins > 0 && (
              <span className="rounded-full border border-amber-300/25 bg-amber-400/10 px-4 py-2 text-sm font-bold text-amber-200">
                {profile.coins} coins
              </span>
            )}
            <button onClick={() => signOut({ callbackUrl: "/" })} className="cursor-pointer rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-white/60 transition hover:bg-white/5">
              Sign out
            </button>
          </div>
        </div>

        {/* Plan strip */}
        {profile?.plan && (
          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-4">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">Access</span>
            <span className="text-sm font-semibold capitalize text-white">{profile.plan.replace("_", " ")}</span>
            {profile.lifetimeAccess && <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">Lifetime</span>}
          </div>
        )}

        {banner && (
          <div
            role="status"
            className={`mt-6 rounded-2xl border px-5 py-4 text-sm font-semibold ${
              banner.tone === "emerald" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
              : banner.tone === "rose" ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
              : "border-amber-300/30 bg-amber-400/10 text-amber-200"
            }`}
          >
            {banner.text}
          </div>
        )}

        {error && <p role="alert" className="mt-6 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}

        {/* Purchases */}
        <section className="mt-10">
          <h2 className="text-2xl font-bold" style={{ fontFamily: "var(--font-cormorant)" }}>Purchases & downloads</h2>
          {loading ? (
            <div className="mt-6 space-y-3">{Array.from({ length: 2 }).map((_, i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-white/5" />)}</div>
          ) : paid.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center">
              <p className="text-white/60">No purchases yet.</p>
              <Link href="/#featured" className="mt-6 inline-block rounded-2xl bg-amber-400 px-6 py-3 font-extrabold text-slate-900 transition hover:bg-amber-300">Browse products</Link>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {paid.map((o) => (
                <div key={o.id} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center">
                  <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#14141d] to-[#06060A]">
                    {o.product.image ? <img src={o.product.image} alt="" className="h-full w-full object-cover" /> : <span className="text-lg font-bold text-amber-400/40" style={{ fontFamily: "var(--font-cormorant)" }}>{o.product.name.slice(0, 1)}</span>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-white">{o.product.name}</p>
                    <p className="mt-0.5 text-xs text-white/45">
                      {o.currency === "USD"
                        ? `$${(o.amount / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} via PayPal`
                        : `₹${((o.amount + o.coinsApplied * 100) / 100).toLocaleString("en-IN")}`} · {o.product.format} · {new Date(o.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <button
                    onClick={() => download(o.id)}
                    disabled={downloading === o.id}
                    className="shrink-0 cursor-pointer rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-900 transition hover:bg-amber-300 disabled:opacity-60"
                  >
                    {downloading === o.id ? "Preparing…" : "Download"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Other orders */}
        {orders.some((o) => o.status !== "paid") && (
          <section className="mt-10">
            <h2 className="text-lg font-bold text-white/70">Other orders</h2>
            <div className="mt-4 space-y-2">
              {orders.filter((o) => o.status !== "paid").map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm">
                  <span className="text-white/60">{o.product.name}</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white/50">{o.status}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Support note */}
        <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.02] p-5 text-sm text-white/50">
          Downloads stay in your account forever. Trouble with a file? Email lingauxofficial@gmail.com — we reply within 12 hours.
        </div>
      </main>
      <Footer />
    </div>
  );
}