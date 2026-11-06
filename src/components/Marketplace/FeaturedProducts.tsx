"use client";

import { Product, useStore } from "@/components/StoreProvider";
import { ProductCard } from "./ProductCard";

export function FeaturedProducts() {
  const { products, isLoading } = useStore();

  const featured = products.filter(p => p.featured).slice(0, 6);

  if (isLoading) {
    return (
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="mb-12 text-center text-4xl font-bold text-white">Featured Products</h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="glass-card animate-pulse rounded-2xl bg-slate-700/30 p-4">
                <div className="mb-3 aspect-video rounded-lg bg-slate-600" />
                <div className="mb-2 h-5 rounded bg-slate-600" />
                <div className="mb-3 h-4 rounded bg-slate-600/50" />
                <div className="h-8 w-20 rounded bg-slate-600" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (featured.length === 0) return null;

  return (
    <section className="py-20">
      <div className="container mx-auto px-4">
        <h2 className="mb-12 text-center text-4xl font-bold text-white">Featured Products</h2>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map(p => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}