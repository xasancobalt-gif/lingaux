"use client";

import { useEffect } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import posthog from "posthog-js";
import { PostHogProvider } from "posthog-js/react";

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

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PostHogProvider client={posthog}>
      <SessionProvider>
        <AnalyticsIdentity />
        {children}
      </SessionProvider>
    </PostHogProvider>
  );
}
