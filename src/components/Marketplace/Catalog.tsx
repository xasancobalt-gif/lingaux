"use client";

import { useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { ProductCard } from "./ProductCard";
import { useReveal } from "./useReveal";

export function Catalog() {
  const { products, categories, isLoading } = useStore();
  const [active, setActive] = useState<string | null>(null);
  const headRef = useReveal<HTMLDivElement>();
  const gridRef = useReveal<HTMLDivElement>();

  const shown = active ? products.filter((p) => p.category === active) : products;

  return (
    <section id="catalog" className="container mx-auto max-w-6xl scroll-mt-24 px-4 py-16" aria-labelledby="catalog-heading">
      <div ref={headRef} className="reveal mb-8">
        <p className="text-xs font-extrabold uppercase tracking-[0.3em] text-amber-300/70">Everything we make</p>
        <h2 id="catalog-heading" className="mt-2 text-3xl font-bold text-white md:text-4xl" style={{ fontFamily: "var(--font-cormorant)" }}>
          Printable worksheets & learning bundles
        </h2>
      </div>

      {categories.length > 1 && (
        <div className="mb-8 flex flex-wrap gap-2" role="tablist" aria-label="Product categories">
          <button
            onClick={() => setActive(null)}
            role="tab"
            aria-selected={active === null}
            className={`cursor-pointer rounded-full px-4 py-2 text-sm font-bold transition ${active === null ? "bg-amber-400 text-slate-900" : "border border-white/10 bg-white/[0.03] text-white/60 hover:text-white"}`}
          >
            All ({products.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.category}
              onClick={() => setActive(c.category)}
              role="tab"
              aria-selected={active === c.category}
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-bold transition ${active === c.category ? "bg-amber-400 text-slate-900" : "border border-white/10 bg-white/[0.03] text-white/60 hover:text-white"}`}
            >
              {c.category}
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-3xl border border-white/10">
              <div className="aspect-[4/3] animate-pulse bg-white/5" />
              <div className="space-y-3 p-5">
                <div className="h-5 w-3/4 animate-pulse rounded bg-white/5" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      ) : shown.length === 0 ? (
        <p className="py-12 text-center text-white/40">Nothing here yet — new products are on the way.</p>
      ) : (
        <div ref={gridRef} className="reveal grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </section>
  );
}