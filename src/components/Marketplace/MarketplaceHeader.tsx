"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function MarketplaceHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`site-header sticky top-0 z-40 border-b border-amber-300/10 bg-[#06060A]/80 backdrop-blur-xl ${scrolled ? "is-scrolled" : ""}`}>
      <div className="container mx-auto flex items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-black tracking-wide text-white">LINGAUX</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/#catalog" className="text-sm font-medium text-amber-200/70 transition hover:text-amber-200">
            Products
          </Link>
          <Link href="/platform" className="text-sm font-medium text-amber-200/70 transition hover:text-amber-200">
            The Academy
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="px-4 py-2 rounded-full glass text-sm font-semibold"
          >
            ← Back to App
          </Link>
        </div>
      </div>
    </header>
  );
}