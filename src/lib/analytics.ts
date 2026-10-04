"use client";

import posthog from "posthog-js";

export const ANALYTICS_EVENTS = {
  diagnosticStarted: "diagnostic_started",
  diagnosticCompleted: "diagnostic_completed",
  tripleScanExplored: "triple_scan_explored",
  productAreaViewed: "product_area_viewed",
  paywallOpened: "paywall_opened",
  simulationStarted: "simulation_started",
  priorityTrainingOpened: "priority_training_opened",
  progressProofOpened: "progress_proof_opened",
  reassessmentViewed: "reassessment_viewed",
} as const;

export function captureProductEvent(event: string, properties?: Record<string, unknown>) {
  if (typeof window === "undefined" || !process.env.NEXT_PUBLIC_POSTHOG_KEY) return;
  posthog.capture(event, properties);
}
