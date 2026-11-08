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
    <header className={`site-header sticky top-0 z-40 border-b border-[#8B5CF6]/15 bg-[#0B0B0F]/80 backdrop-blur-xl ${scrolled ? "is-scrolled" : ""}`}>
      <div className="container mx-auto flex items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-xl font-bold tracking-wide text-white" style={{ fontFamily: "var(--font-grotesk)" }}>LINGAUX</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/#catalog" className="text-sm font-medium text-[#E9C766]/80 transition hover:text-[#E9C766]">
            Products
          </Link>
          <Link href="/platform" className="text-sm font-medium text-[#E9C766]/80 transition hover:text-[#E9C766]">
            The Academy
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              {(user.isAdmin || user.role === "admin" || user.role === "super_admin") && (
                <Link href="/admin/store" className="hidden text-sm font-medium text-[#E9C766]/80 hover:text-[#E9C766] sm:block">
                  Admin
                </Link>
              )}
              <Link
                href="/account"
                className="rounded-xl bg-[#8B5CF6] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#9b74f8]"
              >
                My Account
              </Link>
            </>
          ) : (
            <Link
              href="/signin"
              className="rounded-xl bg-[#8B5CF6] px-4 py-2 text-sm font-bold text-white transition hover:bg-[#9b74f8]"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}