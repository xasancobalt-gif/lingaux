"use client";

import { StoreProvider } from "@/components/StoreProvider";
import { MarketplaceHeader } from "@/components/Marketplace/MarketplaceHeader";
import { Hero } from "@/components/Marketplace/Hero";
import { Catalog } from "@/components/Marketplace/Catalog";
import { Footer } from "@/components/Marketplace/Footer";
import { useReveal } from "@/components/Marketplace/useReveal";

export default function HomePage() {
  return (
    <StoreProvider>
      <MarketplaceHeader />
      <main className="min-h-screen bg-[#0B0B0F] text-white">
        <Hero />
        <Catalog />
        <TrustBlock />
        <Footer />
      </main>
    </StoreProvider>
  );
}

function TrustBlock() {
  const ref = useReveal<HTMLDivElement>();
  return (
    <section ref={ref} className="reveal container mx-auto max-w-6xl px-4 pb-20">
      <div className="grid gap-4 rounded-3xl border border-white/10 bg-[#161622] p-6 sm:grid-cols-3">
        {[
          { title: "Instant delivery", body: "Files land in your account seconds after payment — download or re-download anytime." },
          { title: "One payment, forever", body: "No subscriptions. Buy once, keep it for life, including every future update." },
          { title: "Real human support", body: "Questions answered by a person within 12 hours, every day of the week." },
        ].map((f) => (
          <div key={f.title} className="rounded-2xl p-2">
            <h3 className="font-bold text-white">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-white/50">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}