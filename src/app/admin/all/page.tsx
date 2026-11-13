"use client";

import { useSession } from "next-auth/react";
import { useState } from "react";
import Link from "next/link";
import AdminPage from "@/app/admin/page";
import AdminStorePage from "@/app/admin/store/page";

type AdminView = "platform" | "marketplace";

export default function AdminCombinedPage() {
  const { data: session, status } = useSession();
  const role = (session?.user as any)?.role || "user";
  const isAdmin =
    role === "super_admin" ||
    role === "admin" ||
    (session?.user as any)?.isAdmin;
  const [view, setView] = useState<AdminView>("platform");

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-mesh grid place-items-center text-white">
        Loading…
      </div>
    );
  }

  if (status !== "authenticated") {
    return (
      <div className="min-h-screen bg-mesh grid place-items-center p-6">
        <div className="glass-card rounded-2xl p-8 max-w-md w-full text-center text-white">
          <h1 className="font-serif text-2xl font-bold">Admin — Sign in required</h1>
          <p className="text-sm text-white/60 mt-2">
            Sign in with your admin account to continue
          </p>
          <Link
            href="/"
            className="mt-6 inline-block px-6 py-3 rounded-full bg-white text-black font-bold"
          >
            Go to LINGAUX →
          </Link>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-mesh grid place-items-center p-6">
        <div className="glass-card rounded-2xl p-8 max-w-md w-full text-center text-white border-red-500/20">
          <h1 className="font-serif text-2xl font-bold">403 — Admin only</h1>
          <p className="text-sm text-white/60 mt-2">
            Your account{" "}
            <b className="text-white">{session.user?.email}</b>{" "}
            is not admin. Contact support via chatbot.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block px-6 py-3 rounded-full bg-white text-black font-bold"
          >
            Back to app
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mesh text-white">
      <header className="sticky top-0 z-30 glass-strong border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 md:px-6 h-[64px] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-400 text-black grid place-items-center font-black">
              A
            </div>
            <div>
              <div className="font-black tracking-widest text-sm">LINGAUX ADMIN</div>
              <div className="text-xs text-white/50">
                {session.user?.email} • role: {role}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setView("platform")}
              className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition ${
                view === "platform"
                  ? "bg-white text-black"
                  : "glass text-white/70 hover:text-white"
              }`}
            >
              Platform Admin
            </button>
            <button
              onClick={() => setView("marketplace")}
              className={`px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition ${
                view === "marketplace"
                  ? "bg-white text-black"
                  : "glass text-white/70 hover:text-white"
              }`}
            >
              Marketplace Admin
            </button>
          </div>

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

      <main className="max-w-[1400px] mx-auto px-4 md:px-6 py-6 space-y-4">
        {view === "platform" ? <AdminPage /> : <AdminStorePage />}
      </main>
    </div>
  );
}
