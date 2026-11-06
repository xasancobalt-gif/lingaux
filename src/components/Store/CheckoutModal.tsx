"use client";

import { useState } from "react";
import { useStore } from "./StoreProvider";
import { Product } from "@/components/StoreProvider";

export function CheckoutModal({
  product,
  open,
  onClose,
  coins,
}: {
  product: Product;
  open: boolean;
  onClose: () => void;
  coins: number;
}) {
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState<"checkout" | "paytm" | "razorpay" | "success">("checkout");
  const [orderParams, setOrderParams] = useState<any>(null);

  if (!open) return null;

  const handleCheckout = async (provider: "razorpay" | "paytm") => {
    setLoading(true);
    try {
      const res = await fetch("/api/store/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: product.slug, provider }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      setOrderParams(data);
      if (provider === "paytm") setStage("paytm");
      else setStage("razorpay");
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (stage === "success") {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="glass-card mx-4 w-full max-w-md rounded-2xl p-6 text-center">
          <div className="mb-4 text-4xl">✅</div>
          <h3 className="text-xl font-bold text-white">Payment Complete!</h3>
          <p className="mt-2 text-amber-200/80">Your download is ready.</p>
          <button
            onClick={() => { onClose(); window.location.reload(); }}
            className="mt-4 rounded-xl bg-amber-400 px-6 py-2 font-bold text-slate-900 hover:bg-amber-300"
          >
            Go to Downloads
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="glass-card mx-4 w-full max-w-md rounded-2xl p-6">
        <button onClick={onClose} className="absolute top-4 right-4 text-2xl font-bold text-amber-200/60 hover:text-amber-300">×</button>

        <h3 className="mb-4 text-xl font-bold text-white">Complete Purchase</h3>
        <div className="mb-6 flex items-center gap-4">
          <div className="h-20 w-20 rounded-lg bg-amber-400/20"></div>
          <div>
            <p className="font-semibold text-white">{product.name}</p>
            <p className="text-amber-200/80">{(orderParams?.amount || product.salePrice || product.regularPrice) / 100} ₹</p>
          </div>
        </div>

        <CoinsSelector
          coins={coins}
          selectedCoins={0}
          onUseCoins={() => {}}
          disabled={!coins}
        />

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            onClick={() => handleCheckout("paytm")}
            disabled={loading}
            className="rounded-xl bg-yellow-400 px-4 py-2 font-bold text-slate-900 hover:bg-yellow-300 disabled:opacity-50"
          >
            PayTM
          </button>
          <button
            onClick={() => handleCheckout("razorpay")}
            disabled={loading}
            className="rounded-xl bg-red-400/20 border border-red-400/40 px-4 py-2 font-bold text-red-300 hover:bg-red-400/30 disabled:opacity-50"
          >
            Razorpay
          </button>
        </div>
      </div>
    </div>
  );
}

function CoinsSelector({ coins, selectedCoins, onUseCoins, disabled }: any) {
  if (coins <= 0) return null;
  return (
    <div className="flex items-center justify-between rounded-xl border border-amber-300/20 bg-black/20 p-3">
      <div className="text-sm text-amber-200/80">
        💰 Coins: <span className="font-bold text-amber-300">{coins}</span>
      </div>
      <button
        onClick={onUseCoins}
        disabled={disabled || selectedCoins === 0}
        className="rounded-full bg-amber-400 px-3 py-1 text-xs font-bold text-slate-900 hover:bg-amber-300 disabled:opacity-50"
      >
        Use Coins
      </button>
    </div>
  );
}