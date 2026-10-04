export type TrainingPriorityKey = "fillers" | "pace" | "body" | "structure" | "voice" | "integration";

export type TrainingPriority = {
  key: TrainingPriorityKey;
  label: string;
  drill: string;
};

const PRIORITIES: Record<TrainingPriorityKey, TrainingPriority> = {
  fillers: {
    key: "fillers",
    label: "Fillers — replace hesitation with silence",
    drill: "Every filler becomes a deliberate 1–2 second pause. Keep the thought; remove the verbal clutter. Record three short takes and make the silence feel intentional.",
  },
  pace: {
    key: "pace",
    label: "Pace — control speed under pressure",
    drill: "Deliver the same idea at slow, conversational, and energetic speed. Keep your meaning clear while aiming for a natural speaking band instead of rushing or dragging.",
  },
  body: {
    key: "body",
    label: "Presence — eyes, posture and purposeful gestures",
    drill: "Speak in complete thoughts while holding the lens, keeping your posture open and using gestures only when they support meaning. Watch one take muted before retrying.",
  },
  structure: {
    key: "structure",
    label: "Clarity — say the point before the explanation",
    drill: "Use a simple answer shape: point → proof/example → close. Remove side paths. Your listener should know the main point within the first sentence.",
  },
  voice: {
    key: "voice",
    label: "Voice — sound deliberate, not tentative",
    drill: "Repeat one answer with stronger sentence endings, cleaner pauses and more vocal contrast. Avoid letting important statements fade at the end.",
  },
  integration: {
    key: "integration",
    label: "Integration — transfer the skill into a full response",
    drill: "Give a complete real-world response while protecting the skill you improved earlier. Do not chase every metric; keep the new behavior stable under a harder prompt.",
  },
};

function includesAny(value: unknown, terms: string[]) {
  const text = String(value || "").toLowerCase();
  return terms.some((term) => text.includes(term));
}

function numeric(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function deriveTrainingPriority(review: any, fallbackWeek = 1): TrainingPriority {
  if (!review) {
    return [PRIORITIES.fillers, PRIORITIES.pace, PRIORITIES.body, PRIORITIES.integration][Math.max(0, Math.min(3, fallbackWeek - 1))];
  }

  const weaknessText = `${review.weaknesses || ""} ${review.aiFeedback || ""}`;

  if ((numeric(review.fillerCount) ?? 0) >= 5 || includesAny(weaknessText, ["filler", "umm", "um ", "uh "])) {
    return PRIORITIES.fillers;
  }

  const pace = numeric(review.paceWpm);
  if ((pace !== null && (pace < 120 || pace > 175)) || includesAny(weaknessText, ["pace", "too fast", "too slow", "rushing"])) {
    return PRIORITIES.pace;
  }

  if (review.structureIssue || includesAny(weaknessText, ["structure", "rambl", "concise", "clarity", "main point", "organization"])) {
    return PRIORITIES.structure;
  }

  if (
    (numeric(review.eyeContactPct) !== null && numeric(review.eyeContactPct)! < 60) ||
    includesAny(weaknessText, ["eye contact", "gesture", "posture", "body language", "camera"])
  ) {
    return PRIORITIES.body;
  }

  const scored = [
    { key: "voice" as const, value: numeric(review.audioScore) },
    { key: "body" as const, value: numeric(review.videoScore) },
    { key: "structure" as const, value: numeric(review.transcriptScore) },
  ].filter((item) => item.value !== null) as Array<{ key: "voice" | "body" | "structure"; value: number }>;

  if (scored.length >= 2) {
    scored.sort((a, b) => a.value - b.value);
    const weakest = scored[0];
    const next = scored[1];
    if (weakest.value + 0.5 <= next.value) return PRIORITIES[weakest.key];
  }

  return PRIORITIES.integration;
}
