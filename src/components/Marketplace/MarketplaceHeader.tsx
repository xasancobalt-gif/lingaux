"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

export function MarketplaceHeader() {
  const { data: session } = useSession();
  const user = session?.user as any;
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

        <div className="flex items-center gap-3">
          {user ? (
            <>
              {(user.isAdmin || user.role === "admin" || user.role === "super_admin") && (
                <Link href="/admin/store" className="hidden text-sm font-medium text-amber-200/70 hover:text-amber-200 sm:block">
                  Admin
                </Link>
              )}
              <Link
                href="/account"
                className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-900 transition hover:bg-amber-300"
              >
                My Account
              </Link>
            </>
          ) : (
            <Link
              href="/signin"
              className="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-900 transition hover:bg-amber-300"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}