"use client";

import { StoreProvider } from "@/components/StoreProvider";
import { Hero } from "@/components/Marketplace/Hero";
import { FeaturedProducts } from "@/components/Marketplace/FeaturedProducts";
import { CategoryGrid } from "@/components/Marketplace/CategoryGrid";

export default function HomePage() {
  return (
    <StoreProvider>
      <StoreContent />
    </StoreProvider>
  );
}

function StoreContent() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-[#06060A] to-[#1e293b] text-white">
      <Hero />
      <FeaturedProducts />
      <CategoryGrid />
    </main>
  );
}