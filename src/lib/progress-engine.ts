import { deriveTrainingPriority, type TrainingPriorityKey } from "@/lib/adaptive-training";

export type SkillDelta = {
  key: TrainingPriorityKey;
  label: string;
  before: number | null;
  after: number | null;
  delta: number | null;
  deltaPct: number | null;
  improved: boolean;
};

export type ProgressComparison = {
  baselineRecordingId: string;
  reassessmentRecordingId: string;
  baselineAt: string;
  reassessmentAt: string;
  trainedPriority: ReturnType<typeof deriveTrainingPriority>;
  nextPriority: ReturnType<typeof deriveTrainingPriority>;
  priorityDelta: SkillDelta;
  skills: SkillDelta[];
  overallBefore: number | null;
  overallAfter: number | null;
  overallDelta: number | null;
  status: "improved" | "stable" | "regressed";
  message: string;
};

const LABELS: Record<TrainingPriorityKey, string> = {
  fillers: "Hesitation control",
  pace: "Pace control",
  body: "Presence",
  structure: "Clarity & structure",
  voice: "Vocal delivery",
  integration: "Overall transfer",
};

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function clamp(v: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, v));
}

function scoreLike(v: unknown): number | null {
  const n = num(v);
  if (n === null) return null;
  return clamp(n <= 10 ? n * 10 : n);
}

function avg(values: Array<number | null>): number | null {
  const clean = values.filter((v): v is number => v !== null);
  return clean.length ? clean.reduce((a, b) => a + b, 0) / clean.length : null;
}

function scoreFor(review: any, key: TrainingPriorityKey): number | null {
  if (!review) return null;

  if (key === "fillers") {
    const fillers = num(review.fillerCount);
    if (fillers === null) return null;
    return clamp(100 - fillers * 7);
  }

  if (key === "pace") {
    const pace = num(review.paceWpm);
    if (pace === null) return null;
    const distance = Math.abs(pace - 145);
    return clamp(100 - distance * 2.2);
  }

  if (key === "body") {
    return avg([
      num(review.eyeContactPct) !== null ? clamp(num(review.eyeContactPct)!) : null,
      scoreLike(review.gestureScore),
      scoreLike(review.postureScore),
      scoreLike(review.videoScore),
    ]);
  }

  if (key === "structure") {
    const transcript = scoreLike(review.transcriptScore);
    const structure = review.structureIssue ? 45 : 90;
    return avg([transcript, structure]);
  }

  if (key === "voice") return scoreLike(review.audioScore);

  return scoreLike(review.overallScore);
}

function round1(v: number | null): number | null {
  return v === null ? null : Math.round(v * 10) / 10;
}

function deltaFor(key: TrainingPriorityKey, beforeReview: any, afterReview: any): SkillDelta {
  const before = scoreFor(beforeReview, key);
  const after = scoreFor(afterReview, key);
  const delta = before !== null && after !== null ? after - before : null;
  const deltaPct = before !== null && after !== null && before > 0 ? ((after - before) / before) * 100 : null;

  return {
    key,
    label: LABELS[key],
    before: round1(before),
    after: round1(after),
    delta: round1(delta),
    deltaPct: round1(deltaPct),
    improved: delta !== null ? delta >= 5 : false,
  };
}

export function compareReviewedRecordings(baseline: any, reassessment: any): ProgressComparison | null {
  if (!baseline?.review || !reassessment?.review) return null;

  const trainedPriority = deriveTrainingPriority(baseline.review, 1);
  const nextPriority = deriveTrainingPriority(reassessment.review, 1);
  const keys: TrainingPriorityKey[] = ["fillers", "pace", "body", "structure", "voice", "integration"];
  const skills = keys.map((key) => deltaFor(key, baseline.review, reassessment.review));
  const priorityDelta = skills.find((s) => s.key === trainedPriority.key) || deltaFor(trainedPriority.key, baseline.review, reassessment.review);

  const overallBefore = scoreLike(baseline.review.overallScore);
  const overallAfter = scoreLike(reassessment.review.overallScore);
  const overallDelta = overallBefore !== null && overallAfter !== null ? overallAfter - overallBefore : null;

  let status: ProgressComparison["status"] = "stable";
  if (priorityDelta.delta !== null && priorityDelta.delta >= 5) status = "improved";
  else if (priorityDelta.delta !== null && priorityDelta.delta <= -5) status = "regressed";

  const priorityShifted = nextPriority.key !== trainedPriority.key;
  const pct = priorityDelta.deltaPct;
  const change = pct !== null ? `${Math.abs(pct).toFixed(0)}%` : priorityDelta.delta !== null ? `${Math.abs(priorityDelta.delta).toFixed(0)} points` : "measurably";

  const message = status === "improved"
    ? priorityShifted
      ? `${priorityDelta.label} improved ${change}. It is no longer your top bottleneck. Next focus: ${nextPriority.label}.`
      : `${priorityDelta.label} improved ${change}. Keep reinforcing it before the system moves you to the next bottleneck.`
    : status === "regressed"
      ? `${priorityDelta.label} slipped ${change} under reassessment. Keep this as your priority and retry after another focused practice block.`
      : `Your ${priorityDelta.label.toLowerCase()} is holding roughly steady. One more focused practice block should give us a clearer transfer signal.`;

  return {
    baselineRecordingId: baseline.id,
    reassessmentRecordingId: reassessment.id,
    baselineAt: new Date(baseline.recordedAt).toISOString(),
    reassessmentAt: new Date(reassessment.recordedAt).toISOString(),
    trainedPriority,
    nextPriority,
    priorityDelta,
    skills,
    overallBefore: round1(overallBefore),
    overallAfter: round1(overallAfter),
    overallDelta: round1(overallDelta),
    status,
    message,
  };
}
