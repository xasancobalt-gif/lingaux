"use client";

import { useEffect, useState } from "react";

export type Currency = "INR" | "USD";

// Must match the server-side conversion in the PayPal checkout (PAYPAL_USD_RATE).
export function usdRate(): number {
  const rate = Number(process.env.NEXT_PUBLIC_USD_RATE);
  return Number.isFinite(rate) && rate > 0 ? rate : 90;
}

export function paiseToUsdCents(paise: number): number {
  return Math.max(99, Math.round((paise / 100 / usdRate()) * 100));
}

// Cookie (set by middleware from Vercel geo) -> timezone fallback for local dev.
export function detectCurrency(): Currency {
  if (typeof document !== "undefined") {
    const match = document.cookie.match(/(?:^|;\s*)currency=(INR|USD)/);
    if (match) return match[1] as Currency;
  }
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "INR";
  } catch {}
  return "INR"; // prices are natively INR — default until detected otherwise
}

export function formatMoney(paise: number, currency: Currency): string {
  if (currency === "USD") {
    const cents = paiseToUsdCents(paise);
    return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

// Hydration-safe: renders INR on the server, swaps after mount when the
// visitor's detected currency is USD.
export function useCurrency(): { currency: Currency; fmt: (paise: number) => string; ready: boolean } {
  const [currency, setCurrency] = useState<Currency>("INR");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setCurrency(detectCurrency());
    setReady(true);
  }, []);

  return { currency, fmt: (paise: number) => formatMoney(paise, currency), ready };
}