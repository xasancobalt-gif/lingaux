"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SessionProvider, useSession } from "next-auth/react";
import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";
import { ANALYTICS_EVENTS, captureProductEvent } from "@/lib/analytics";

const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const posthogHost = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";

if (typeof window !== "undefined" && posthogKey) {
  posthog.init(posthogKey, {
    api_host: posthogHost,
    defaults: "2025-11-30",
    capture_pageview: "history_change",
    capture_pageleave: true,
    autocapture: true,
    person_profiles: "identified_only",
  });
}

function AnalyticsIdentity() {
  const { data: session, status } = useSession();

  useEffect(() => {
    if (!posthogKey) return;
    if (status === "authenticated") {
      const user = session?.user as any;
      if (user?.id) {
        posthog.identify(String(user.id), {
          plan: user.plan || "free",
          role: user.role || "user",
        });
      }
      return;
    }
    if (status === "unauthenticated") posthog.reset();
  }, [session, status]);

  return null;
}

function AdaptiveShortcut() {
  const { status } = useSession();
  const pathname = usePathname();
  const [journey, setJourney] = useState<"new" | "baseline" | "proof">("new");

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/progress", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        const count = Number(j?.reviewedCount || 0);
        if (j?.ready) setJourney("proof");
        else if (count >= 1) setJourney("baseline");
        else setJourney("new");
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [status, pathname]);

  const marketplaceRoute = pathname === "/" || pathname.startsWith("/store") || pathname.startsWith("/account") || pathname.startsWith("/admin/store");
  if (status !== "authenticated" || marketplaceRoute || pathname === "/progress" || pathname === "/start" || pathname === "/scan" || pathname === "/train" || pathname === "/reassess") return null;

  const config = journey === "proof"
    ? { href: "/progress", label: "PROGRESS PROOF", event: ANALYTICS_EVENTS.progressProofOpened, props: { source: "global_shortcut" } }
    : journey === "baseline"
      ? { href: "/scan", label: "REVIEW PRIORITY", event: ANALYTICS_EVENTS.tripleScanExplored, props: { source: "global_shortcut", mode: "first_reveal" } }
      : { href: "/start", label: "START DIAGNOSTIC", event: ANALYTICS_EVENTS.diagnosticStarted, props: { source: "global_shortcut", mode: "first_baseline" } };

  return (
    <Link
      href={config.href}
      onClick={() => captureProductEvent(config.event, config.props)}
      className="fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-full border border-amber-300/30 bg-black/75 px-4 py-2.5 text-xs font-black tracking-[0.12em] text-amber-100 shadow-2xl backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-amber-300/60 hover:bg-black/90"
      aria-label={config.label}
    >
      <span className="text-base">↗</span>
      {config.label}
    </Link>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PostHogProvider client={posthog}>
      <SessionProvider>
        <AnalyticsIdentity />
        {children}
        <AdaptiveShortcut />
      </SessionProvider>
    </PostHogProvider>
  );
}
