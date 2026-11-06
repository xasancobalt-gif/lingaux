"use client";

import { useStore } from "@/components/StoreProvider";
import Link from "next/link";

export function CategoryGrid() {
  const { categories, isLoading } = useStore();

  if (isLoading) {
    return (
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="grid gap-6 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="glass-card animate-pulse rounded-2xl p-6 text-center">
                <div className="mb-4 h-16 rounded-full bg-slate-600" />
                <div className="mb-2 h-4 rounded bg-slate-600" />
                <div className="h-3 rounded bg-slate-600/50" />
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (categories.length === 0) return null;

  return (
    <section className="py-20 border-t border-amber-300/10">
      <div className="container mx-auto px-4">
        <h2 className="mb-12 text-center text-4xl font-bold text-white">Browse by Category</h2>

        <div className="grid gap-6 md:grid-cols-4">
          {categories.map(c => (
            <Link
              key={c.category}
              href={`/store?category=${encodeURIComponent(c.category)}`}
              className="glass-card rounded-2xl p-6 text-center transition hover:scale-105"
            >
              <div className="mb-4 flex justify-center">
                <span className="text-3xl">📚</span>
              </div>
              <h3 className="text-lg font-bold text-white">{c.category}</h3>
              <p className="mt-1 text-sm text-amber-200/60">({c.count} products)</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}