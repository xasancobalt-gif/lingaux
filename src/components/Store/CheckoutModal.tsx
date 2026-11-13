"use client";

import { useState } from "react";
import Link from "next/link";
import { Product } from "@/components/StoreProvider";
import { useCurrency, paiseToUsdCents } from "@/lib/currency";

interface BumpProduct {
  slug: string; name: string; shortDesc: string; salePrice?: number; regularPrice: number; image?: string;
}

export function CheckoutModal({
  product,
  open,
  onClose,
  coins,
  bump,
  totalPaise,
  initialCoupon,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
  coins: number;
  bump?: BumpProduct | null;
  totalPaise?: number;
  initialCoupon?: string;
}) {
  const { currency, fmt } = useCurrency();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addBump, setAddBump] = useState(false);
  const [useCoins, setUseCoins] = useState(false);
  const [stage, setStage] = useState<"select" | "success">("select");
  const [activated, setActivated] = useState(false);
  const [needEmail, setNeedEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [coupon, setCoupon] = useState(initialCoupon || "");
  const [couponApplied, setCouponApplied] = useState(!!initialCoupon);
  const [couponError, setCouponError] = useState<string | null>(null);
  if (!open) return null;

  const productPaise = product.salePrice ?? product.regularPrice;
  const bumpPaise = addBump && bump ? (bump.salePrice ?? bump.regularPrice) : 0;
  const basePaise = totalPaise ?? productPaise + bumpPaise;
  const coinsApplied = useCoins ? Math.min(coins, Math.round(basePaise / 100)) : 0;
  const payablePaise = couponApplied ? 0 : Math.max(100, basePaise - coinsApplied * 100);
  const payable = payablePaise / 100;

  const applyCoupon = () => {
    const code = coupon.trim().toUpperCase();
    if (code === "LINGAUX100") {
      setCouponApplied(true);
      setCouponError(null);
    } else {
      setCouponError("Invalid coupon code");
    }
  };

  // Shared checkout POST — guests just supply the email that receives the purchase.
  const beginCheckout = async (provider: "razorpay" | "paytm" | "paypal" | "payu"): Promise<any | null> => {
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNeedEmail(true);
      setError("Enter a valid email — your receipt and download link are sent there.");
      setLoading(false);
      return null;
    }
    const res = await fetch("/api/store/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        slug: product.slug,
        provider,
        useCoins,
        bumpSlug: addBump && bump ? bump.slug : undefined,
        email: trimmed,
        coupon: couponApplied ? "LINGAUX100" : undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Checkout failed");
    return data;
  };

  // PayPal: redirect flow — the browser return goes to /api/store/paypal/capture,
  // which captures server-side and activates the order.
  const startPayPal = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await beginCheckout("paypal");
      if (!data) return;
      if (data.free) {
        setStage("success");
        setActivated(true);
        setLoading(false);
        return;
      }
      window.location.href = data.approveUrl;
    } catch (e: any) {
      setError(e.message || "Checkout failed");
      setLoading(false);
    }
  };

  // PayU: hash-signed form POST from the browser; the callback verifies server-side.
  const startPayU = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await beginCheckout("payu");
      if (!data) return;
      if (data.free) {
        setStage("success");
        setActivated(true);
        setLoading(false);
        return;
      }
      const form = document.createElement("form");
      form.method = "POST";
      form.action = data.payuUrl;
      for (const [k, v] of Object.entries(data.params as Record<string, string>)) {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = k;
        input.value = String(v);
        form.appendChild(input);
      }
      document.body.appendChild(form);
      form.submit();
    } catch (e: any) {
      setError(e.message || "Checkout failed");
      setLoading(false);
    }
  };

  if (stage === "success") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Payment result">
        <div className="glass-card w-full max-w-md rounded-3xl p-8 text-center">
          {activated ? (
            <>
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-400/15">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-8 w-8 text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h3 className="mt-5 text-2xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>Payment confirmed</h3>
              <p className="mt-2 text-white/65">Your download is ready in My Account → Purchases.</p>
              <Link
                href="/account"
                className="mt-6 inline-block w-full rounded-2xl bg-amber-400 px-6 py-3.5 font-extrabold text-slate-900 transition hover:bg-amber-300"
              >
                Open my download
              </Link>
            </>
          ) : (
            <>
              <h3 className="text-2xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>Almost there</h3>
              <p className="mt-2 text-white/65">Payment is being confirmed. Your purchase will appear in My Account → Purchases within a minute.</p>
              <Link href="/account" className="mt-6 inline-block w-full rounded-2xl bg-amber-400 px-6 py-3.5 font-extrabold text-slate-900 transition hover:bg-amber-300">Go to My Account</Link>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Checkout">
      <div className="glass-card relative w-full max-w-md rounded-3xl p-6">
        <button onClick={onClose} aria-label="Close checkout" className="absolute right-4 top-4 cursor-pointer rounded-full p-1.5 text-xl text-white/50 transition hover:bg-white/10 hover:text-white">×</button>

        <h3 className="text-xl font-bold text-white" style={{ fontFamily: "var(--font-cormorant)" }}>Complete your purchase</h3>

        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-white">{product.name}</p>
            <p suppressHydrationWarning className="shrink-0 font-bold text-white">{fmt(product.salePrice ?? product.regularPrice)}</p>
          </div>
          {bump && (
            <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border border-amber-300/25 bg-amber-400/5 p-3">
              <input type="checkbox" checked={addBump} onChange={(e) => setAddBump(e.target.checked)} className="mt-0.5 h-4 w-4 accent-amber-400" />
              <span>
                <span className="block text-sm font-semibold text-amber-200">{bump.name} — {fmt(bump.salePrice ?? bump.regularPrice)}</span>
                <span className="block text-xs text-white/55">{bump.shortDesc}</span>
              </span>
            </label>
          )}
          {coins > 0 && (
            <label className="mt-3 flex cursor-pointer items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm text-white/70">
                <input type="checkbox" checked={useCoins} onChange={(e) => setUseCoins(e.target.checked)} className="h-4 w-4 accent-amber-400" />
                Use coins ({coins} available)
              </span>
              {useCoins && coinsApplied > 0 && <span className="text-sm font-semibold text-emerald-400">− ₹{coinsApplied.toLocaleString("en-IN")}</span>}
            </label>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-sm text-white/60">Total</span>
            <span suppressHydrationWarning className="text-2xl font-extrabold text-white">{currency === "USD" ? `${
              (paiseToUsdCents(payablePaise) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
            }` : fmt(payablePaise)}</span>
          </div>
          {couponApplied && (
            <div className="mt-2 flex items-center justify-between rounded-xl bg-emerald-500/10 p-3 border border-emerald-500/20">
              <span className="text-xs font-bold text-emerald-400">Coupon applied</span>
              <span className="text-xs font-bold text-white">100% OFF — FREE</span>
            </div>
          )}
          {!couponApplied && (
            <label className="mt-3 block">
              <span className="text-xs font-bold uppercase tracking-wider text-white/50">Coupon code</span>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  type="text"
                  value={coupon}
                  onChange={(e) => { setCoupon(e.target.value.toUpperCase()); if (couponError) setCouponError(null); }}
                  placeholder="LINGAUX100"
                  autoComplete="off"
                  className="flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-amber-300/40"
                />
                <button
                  onClick={applyCoupon}
                  disabled={couponApplied}
                  className="cursor-pointer rounded-xl bg-amber-400 px-3.5 py-3 text-sm font-extrabold text-slate-900 transition hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="mt-1 text-xs text-red-300">{couponError}</p>}
            </label>
          )}
        </div>

        <label className="mt-4 block">
          <span className="text-xs font-bold uppercase tracking-wider text-white/50">Email for delivery</span>
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); if (needEmail) setNeedEmail(false); }}
            placeholder="you@example.com"
            autoComplete="email"
            aria-invalid={needEmail}
            className={`mt-1.5 w-full rounded-xl border bg-white/[0.05] px-4 py-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-amber-300/40 ${needEmail ? "border-red-400/60" : "border-white/10"}`}
          />
        </label>

        {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/10 px-4 py-2.5 text-sm text-red-300">{error}</p>}

        <div className="mt-5 grid gap-3">
          {currency === "USD" ? (
            <>
              <button
                onClick={startPayPal}
                disabled={loading}
                className="w-full cursor-pointer rounded-2xl bg-amber-400 px-6 py-3.5 font-extrabold text-slate-900 shadow-[0_8px_24px_rgba(251,191,36,0.25)] transition hover:-translate-y-0.5 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Starting…" : "Pay with PayPal"}
              </button>
              <p className="text-center text-xs text-white/40">Prices convert from ₹ at checkout — the total you see is what you pay.</p>
            </>
          ) : (
            <>
              <button
                onClick={startPayU}
                disabled={loading}
                className="w-full cursor-pointer rounded-2xl bg-amber-400 px-6 py-3.5 font-extrabold text-slate-900 shadow-[0_8px_24px_rgba(251,191,36,0.25)] transition hover:-translate-y-0.5 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Starting…" : "Pay with PayU (UPI / Cards / NetBanking)"}
              </button>
              <button
                onClick={startPayPal}
                disabled={loading}
                className="w-full cursor-pointer rounded-2xl border border-white/15 bg-white/5 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Pay with PayPal
              </button>
            </>
          )}
        </div>

        <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-white/45">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
          </svg>
          Secure payment · Instant delivery · Lifetime access
        </p>
      </div>
    </div>
  );
}