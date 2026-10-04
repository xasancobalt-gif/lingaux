"use client";

import posthog from "posthog-js";

export const ANALYTICS_EVENTS = {
  diagnosticStarted: "diagnostic_started",
  tripleScanExplored: "triple_scan_explored",
  productAreaViewed: "product_area_viewed",
  paywallOpened: "paywall_opened",
  simulationStarted: "simulation_started",
  priorityTrainingOpened: "priority_training_opened",
} as const;

export function captureProductEvent(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined" || !process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  posthog.capture(event, properties);
}
