import { Suspense } from "react";
import Link from "next/link";
import { MarketplaceHeader } from "@/components/Marketplace/MarketplaceHeader";
import { Footer } from "@/components/Marketplace/Footer";
import { AuthCard } from "@/components/AuthCard";

export const metadata = {
  title: "Sign in — LINGAUX",
  robots: { index: false, follow: false },
};

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#06060A] text-white">
      <MarketplaceHeader />
      <main className="grid flex-1 place-items-center px-4 py-16">
        <div className="w-full max-w-md">
          <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-white/5" />}>
            <AuthCard />
          </Suspense>
          <p className="mt-6 text-center text-xs text-white/40">
            <Link href="/" className="transition hover:text-amber-200">← Back to the marketplace</Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}