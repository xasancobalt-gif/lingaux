"use client";

import { useEffect } from "react";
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

function ProgressShortcut() {
  const { status } = useSession();
  const pathname = usePathname();

  if (status !== "authenticated" || pathname === "/progress") return null;

  return (
    <Link
      href="/progress"
      onClick={() => captureProductEvent(ANALYTICS_EVENTS.progressProofOpened, { source: "global_shortcut" })}
      className="fixed bottom-5 right-5 z-[70] flex items-center gap-2 rounded-full border border-amber-300/30 bg-black/75 px-4 py-2.5 text-xs font-black tracking-[0.12em] text-amber-100 shadow-2xl backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-amber-300/60 hover:bg-black/90"
      aria-label="Open Progress Proof"
    >
      <span className="text-base">↗</span>
      PROGRESS PROOF
    </Link>
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PostHogProvider client={posthog}>
      <SessionProvider>
        <AnalyticsIdentity />
        {children}
        <ProgressShortcut />
      </SessionProvider>
    </PostHogProvider>
  );
}
