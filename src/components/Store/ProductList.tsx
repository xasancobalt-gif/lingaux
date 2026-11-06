"use client";

import { useState } from "react";
import { Product, useStore } from "@/components/StoreProvider";
import { ProductCard } from "./ProductCard";
import { CategoryFilter } from "./CategoryFilter";

export function ProductList() {
  const { products, categories, isLoading, error } = useStore();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const filtered = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                          p.shortDesc.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !selectedCategory || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (isLoading) return <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {Array.from({ length: 8 }).map((_, i) => (
      <div key={i} className="glass-card animate-pulse rounded-2xl bg-slate-700/30 p-4">
        <div className="mb-3 aspect-video rounded-lg bg-slate-600" />
        <div className="mb-2 h-5 rounded bg-slate-600" />
        <div className="mb-3 h-4 rounded bg-slate-600/50" />
        <div className="h-4 w-20 rounded bg-slate-600" />
      </div>
    ))}
  </div>;

  if (error) return <div className="p-8 text-center text-red-400">Failed to load products. Try again.</div>;

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full rounded-xl border border-amber-300/20 bg-black/30 px-4 py-2.5 pr-12 text-amber-100 placeholder-amber-300/60 focus:border-amber-400/40 focus:ring-amber-400/20 outline-none"
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-2xl">🔍</span>
        </div>
      </div>

      {categories.length > 0 && (
        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              !selectedCategory
                ? "bg-amber-400 text-slate-900"
                : "bg-black/30 text-amber-200/80 hover:bg-amber-400/10"
            }`}
          >
            All
          </button>
          {categories.map(c => (
            <button
              key={c.category}
              onClick={() => setSelectedCategory(c.category)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                selectedCategory === c.category
                  ? "bg-amber-400 text-slate-900"
                  : "bg-black/30 text-amber-200/80 hover:bg-amber-400/10"
              }`}
            >
              {c.category} ({c.count})
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-amber-200/60">No products found matching your search.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}