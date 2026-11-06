"use client";

import { StoreProvider } from "@/components/StoreProvider";
import { MarketplaceHeader } from "@/components/Marketplace/MarketplaceHeader";
import { Hero } from "@/components/Marketplace/Hero";
import { FeaturedProducts } from "@/components/Marketplace/FeaturedProducts";
import { CategoryGrid } from "@/components/Marketplace/CategoryGrid";

export default function HomePage() {
  return (
    <StoreProvider>
      <MarketplaceHeader />
      <main className="min-h-screen bg-gradient-to-b from-[#06060A] to-[#1e293b] text-white">
        <Hero />
        <div id="featured">
          <FeaturedProducts />
        </div>
        <CategoryGrid />
        <footer className="border-t border-amber-300/10 py-8">
          <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 text-sm text-amber-200/50 sm:flex-row">
            <span>© {new Date().getFullYear()} LINGAUX. All rights reserved.</span>
            <div className="flex gap-4">
              <a href="/privacy" className="hover:text-amber-200">Privacy</a>
              <a href="/terms" className="hover:text-amber-200">Terms</a>
              <a href="/refund" className="hover:text-amber-200">Refunds</a>
            </div>
          </div>
        </footer>
      </main>
    </StoreProvider>
  );
}