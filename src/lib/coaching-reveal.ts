import { deriveTrainingPriority } from "@/lib/adaptive-training";

export type CoachingEvidence = {
  label: string;
  value: string;
  meaning: string;
};

export type CoachingReveal = {
  priority: ReturnType<typeof deriveTrainingPriority>;
  headline: string;
  explanation: string;
  evidence: CoachingEvidence[];
  drill: string;
  successCriteria: string[];
  reassessmentTarget: string;
};

function n(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function pct(value: number | null) {
  return value === null ? "—" : `${Math.round(value)}%`;
}

function score(value: number | null) {
  return value === null ? "—" : `${Math.round(value * 10) / 10}/10`;
}

export function buildCoachingReveal(review: any): CoachingReveal {
  const priority = deriveTrainingPriority(review, 1);
  const fillerCount = n(review?.fillerCount);
  const paceWpm = n(review?.paceWpm);
  const eyeContactPct = n(review?.eyeContactPct);
  const audioScore = n(review?.audioScore);
  const videoScore = n(review?.videoScore);
  const transcriptScore = n(review?.transcriptScore);

  const evidence: CoachingEvidence[] = [];
  let headline = "Your next communication bottleneck is integration.";
  let explanation = "No single signal dominates strongly enough, so the best next step is keeping your strongest new behavior stable inside a complete response.";
  let successCriteria = [
    "Keep one deliberate improvement stable for the full response.",
    "Do not trade clarity for speed or polish.",
    "Finish with the same control you started with.",
  ];
  let reassessmentTarget = "Protect the improved behavior across a harder full-length response.";

  if (priority.key === "fillers") {
    headline = "Hesitation is leaking into your words instead of your pauses.";
    explanation = "Your listener is hearing the thinking process itself. The fastest win is not speaking faster — it is replacing filler sounds with intentional silence.";
    evidence.push({ label: "Filler words", value: fillerCount === null ? "Detected" : String(fillerCount), meaning: "Repeated fillers reduce perceived control and make ideas feel less settled." });
    if (paceWpm !== null) evidence.push({ label: "Pace", value: `${Math.round(paceWpm)} wpm`, meaning: "We will keep your natural pace while removing verbal hesitation." });
    successCriteria = [
      "Cut filler count by at least 30% on the next comparable take.",
      "Use a 1–2 second pause instead of um/uh/like when searching for the next thought.",
      "Keep sentence meaning intact while pausing.",
    ];
    reassessmentTarget = "Next scan: at least 30% fewer fillers without a major clarity drop.";
  } else if (priority.key === "pace") {
    headline = paceWpm !== null && paceWpm > 175 ? "You are outrunning your own message." : "Your delivery is losing energy because the pace is too slow.";
    explanation = "Pace changes how confident and easy-to-follow a response feels. We want a controlled conversational band, not maximum speed.";
    if (paceWpm !== null) evidence.push({ label: "Speaking pace", value: `${Math.round(paceWpm)} wpm`, meaning: paceWpm > 175 ? "Above the target band; key ideas have less room to land." : "Below the target band; momentum and confidence can fade." });
    if (audioScore !== null) evidence.push({ label: "Voice scan", value: score(audioScore), meaning: "The audio channel confirms delivery should be the current training focus." });
    successCriteria = [
      "Land between roughly 125–165 words per minute on the next comparable take.",
      "Slow down on the main point instead of slowing every sentence.",
      "Finish sentences cleanly without rushing the last few words.",
    ];
    reassessmentTarget = "Next scan: controlled pace inside the conversational band with stable clarity.";
  } else if (priority.key === "body") {
    headline = "Your message is stronger than your on-camera presence.";
    explanation = "The visual channel is currently weakening otherwise useful content. Eye contact, posture and purposeful gesture should support the idea rather than compete with it.";
    if (eyeContactPct !== null) evidence.push({ label: "Eye contact", value: pct(eyeContactPct), meaning: "Consistent lens contact makes the response feel more direct and intentional." });
    if (videoScore !== null) evidence.push({ label: "Video scan", value: score(videoScore), meaning: "Body-language signals are currently the weakest part of the Triple Scan." });
    successCriteria = [
      "Reach at least ~70% camera/lens engagement on the next comparable take.",
      "Keep posture open through complete thoughts.",
      "Use fewer, more purposeful gestures rather than constant movement.",
    ];
    reassessmentTarget = "Next scan: stronger visual presence without making delivery look forced.";
  } else if (priority.key === "structure") {
    headline = "Your listener has to work too hard to find the point.";
    explanation = "The content may be useful, but the structure is making the listener assemble it. Lead with the answer, prove it, then close.";
    if (transcriptScore !== null) evidence.push({ label: "Message scan", value: score(transcriptScore), meaning: "The transcript channel is the clearest source of friction in this take." });
    evidence.push({ label: "Structure", value: "Needs tightening", meaning: "The main point should be obvious in the opening sentence rather than discovered later." });
    successCriteria = [
      "State the main point in the first sentence.",
      "Use one proof/example instead of multiple side paths.",
      "End with a clean conclusion instead of adding another idea.",
    ];
    reassessmentTarget = "Next scan: clearer opening + fewer side paths + stronger transcript score.";
  } else if (priority.key === "voice") {
    headline = "Your words are clear, but your voice is underselling them.";
    explanation = "The audio channel suggests the message needs more deliberate endings, cleaner pauses and contrast. The goal is presence, not theatrical delivery.";
    if (audioScore !== null) evidence.push({ label: "Voice scan", value: score(audioScore), meaning: "Audio is currently lagging behind the other communication channels." });
    if (transcriptScore !== null) evidence.push({ label: "Message scan", value: score(transcriptScore), meaning: "Your content is stronger than the way it is being delivered." });
    successCriteria = [
      "Finish important sentences with a stable ending rather than fading away.",
      "Use contrast on the most important phrase in each answer.",
      "Pause before the main point instead of after it.",
    ];
    reassessmentTarget = "Next scan: voice score closes the gap with your message score.";
  }

  if (evidence.length === 0) {
    if (audioScore !== null) evidence.push({ label: "Voice", value: score(audioScore), meaning: "Audio delivery is being monitored for stability." });
    if (videoScore !== null) evidence.push({ label: "Presence", value: score(videoScore), meaning: "Visual delivery is being monitored for stability." });
    if (transcriptScore !== null) evidence.push({ label: "Message", value: score(transcriptScore), meaning: "Message clarity is being monitored for stability." });
  }

  return {
    priority,
    headline,
    explanation,
    evidence: evidence.slice(0, 3),
    drill: priority.drill,
    successCriteria,
    reassessmentTarget,
  };
}
