"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { captureProductEvent } from "@/lib/analytics";

type Reveal = {
  priority: { key: string; label: string; drill: string };
  headline: string;
  explanation: string;
  drill: string;
  successCriteria: string[];
  reassessmentTarget: string;
};

type ApiShape = {
  ready: boolean;
  stage: string;
  track?: string;
  reveal?: Reveal;
  message?: string;
  error?: string;
};

type Round = {
  title: string;
  duration: number;
  instruction: string;
  goal: string;
};

const SCENARIO_BY_TRACK: Record<string, string> = {
  career: "Answer: Why should we hire you? Lead with one clear claim, support it with one proof point, then close in one sentence.",
  social: "Tell a 60-second story about a moment that changed your mind. Set the scene fast, show the turning point, and land one clear ending.",
  creator: "Explain one useful idea from your niche in 60 seconds. Use one hook, one example, and one takeaway.",
  leadership: "Give a difficult project update in 60 seconds. State reality early, explain the next step, and finish with what you need from the team.",
};

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = (seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function PriorityTrainingPage() {
  const { status } = useSession();
  const [data, setData] = useState<ApiShape | null>(null);
  const [loading, setLoading] = useState(true);
  const [roundIndex, setRoundIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState<boolean[]>([false, false, false]);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/coaching-reveal", { cache: "no-store" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || "Could not load training priority");
        return body;
      })
      .then((body) => {
        if (cancelled) return;
        setData(body);
      })
      .catch((e) => !cancelled && setData({ ready: false, stage: "error", error: e.message }))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [status]);

  const rounds = useMemo<Round[]>(() => {
    if (!data?.reveal) return [];
    const track = data.track || "career";
    const scenario = SCENARIO_BY_TRACK[track] || SCENARIO_BY_TRACK.career;
    return [
      {
        title: "Round 1 · Isolate",
        duration: 45,
        instruction: data.reveal.drill,
        goal: `Ignore every other weakness. Focus only on ${data.reveal.priority.label.toLowerCase()}.`,
      },
      {
        title: "Round 2 · Apply",
        duration: 60,
        instruction: scenario,
        goal: `Keep ${data.reveal.priority.label.toLowerCase()} active while speaking under realistic pressure.`,
      },
      {
        title: "Round 3 · Transfer",
        duration: 60,
        instruction: "Answer the same scenario again without reading the prompt word-for-word. Keep the improvement while sounding natural.",
        goal: data.reveal.reassessmentTarget,
      },
    ];
  }, [data]);

  useEffect(() => {
    if (!rounds.length) return;
    setSecondsLeft(rounds[roundIndex].duration);
    setRunning(false);
  }, [roundIndex, rounds]);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const t = window.setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearInterval(t);
  }, [running, secondsLeft]);

  useEffect(() => {
    if (!running || secondsLeft > 0) return;
    setRunning(false);
    setCompleted((prev) => prev.map((v, i) => i === roundIndex ? true : v));
    captureProductEvent("priority_training_round_completed", {
      round: roundIndex + 1,
      priority_key: data?.reveal?.priority.key,
      track: data?.track || "career",
    });
  }, [secondsLeft, running, roundIndex, data]);

  if (status === "loading") {
    return <main className="min-h-screen bg-mesh text-white grid place-items-center"><div className="text-sm text-white/55">Restoring your coaching session...</div></main>;
  }

  if (status !== "authenticated") {
    return (
      <main className="min-h-screen bg-mesh text-white px-5 py-12 grid place-items-center">
        <section className="glass max-w-xl rounded-[28px] p-8 text-center">
          <div className="text-[10px] tracking-[0.24em] uppercase text-amber-200/70">LINGAUX coaching session</div>
          <h1 className="mt-4 font-serif text-3xl font-bold">Sign in to continue where you left off.</h1>
          <p className="mt-3 text-sm text-white/55">Your session is required to continue this coaching loop and keep your diagnostic, training, and progress evidence connected to the right profile.</p>
          <Link href="/" className="inline-flex mt-6 px-6 py-3 rounded-full bg-white text-black text-sm font-black">Return to LINGAUX to sign in</Link>
        </section>
      </main>
    );
  }

  if (loading) {
    return <main className="min-h-screen bg-mesh text-white grid place-items-center"><div className="text-sm text-white/55">Preparing your training session…</div></main>;
  }

  if (!data?.ready || !data.reveal) {
    return (
      <main className="min-h-screen bg-mesh text-white px-5 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/scan" className="text-xs text-white/50 hover:text-white">← Back to Triple Scan</Link>
          <section className="mt-20 glass-card rounded-[30px] p-8 md:p-12 text-center">
            <div className="text-[11px] tracking-[0.24em] uppercase text-violet-300 font-black">Priority Training</div>
            <h1 className="mt-4 font-serif text-4xl md:text-5xl font-bold">Your priority has to unlock first.</h1>
            <p className="mt-5 text-white/60 leading-relaxed max-w-xl mx-auto">{data?.error || data?.message || "Complete your diagnostic and reveal before starting targeted training."}</p>
            <Link href="/scan" className="inline-flex mt-8 px-6 py-3 rounded-full bg-white text-black text-sm font-black">Open Triple Scan reveal →</Link>
          </section>
        </div>
      </main>
    );
  }

  const reveal = data.reveal;
  const round = rounds[roundIndex];
  const allDone = completed.every(Boolean);

  const startRound = () => {
    if (secondsLeft <= 0) setSecondsLeft(round.duration);
    setRunning(true);
    captureProductEvent("priority_training_round_started", {
      round: roundIndex + 1,
      priority_key: reveal.priority.key,
      track: data.track || "career",
    });
  };

  const nextRound = () => {
    if (roundIndex < rounds.length - 1) setRoundIndex((i) => i + 1);
  };

  return (
    <main className="min-h-screen bg-mesh text-white px-5 py-8 md:py-12">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/scan" className="text-xs text-white/50 hover:text-white">← Triple Scan reveal</Link>
          <div className="text-[10px] tracking-[0.24em] uppercase text-white/40">LINGAUX • Priority Training</div>
        </div>

        <section className="glass-card rounded-[32px] p-7 md:p-10 relative overflow-hidden">
          <div className="absolute -right-28 -top-24 w-80 h-80 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative grid lg:grid-cols-[1.1fr_0.9fr] gap-8 items-end">
            <div>
              <div className="inline-flex rounded-full bg-amber-300 text-black px-3 py-1.5 text-[10px] tracking-[0.17em] font-black">TRAIN ONE THING</div>
              <h1 className="mt-5 font-serif text-4xl md:text-6xl leading-[0.98] font-bold">{reveal.priority.label}</h1>
              <p className="mt-5 text-white/65 leading-relaxed max-w-2xl">Three short rounds: isolate the behavior, apply it under pressure, then prove you can keep it while sounding natural.</p>
            </div>
            <div className="glass rounded-3xl p-6 border-white/10">
              <div className="text-[11px] tracking-[0.18em] uppercase text-white/40">Success target</div>
              <p className="mt-3 text-sm text-white/75 leading-relaxed">{reveal.reassessmentTarget}</p>
            </div>
          </div>
        </section>

        <section className="grid lg:grid-cols-[0.72fr_1.28fr] gap-6">
          <aside className="glass-card rounded-[28px] p-5 md:p-6 h-fit">
            <div className="text-[11px] tracking-[0.2em] uppercase text-white/40">Session map</div>
            <div className="mt-4 space-y-3">
              {rounds.map((item, i) => (
                <button key={item.title} onClick={() => setRoundIndex(i)} className={`w-full text-left rounded-2xl p-4 border transition ${roundIndex === i ? "border-amber-300/40 bg-amber-300/[0.08]" : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-black">{item.title}</div>
                    <div className={`text-[10px] font-black ${completed[i] ? "text-emerald-300" : "text-white/35"}`}>{completed[i] ? "DONE" : `${item.duration}s`}</div>
                  </div>
                  <p className="mt-2 text-xs text-white/50 leading-relaxed">{item.goal}</p>
                </button>
              ))}
            </div>
          </aside>

          <section className="glass-card rounded-[28px] p-6 md:p-8">
            <div className="flex items-start justify-between gap-5">
              <div>
                <div className="text-[11px] tracking-[0.2em] uppercase text-violet-300 font-black">{round.title}</div>
                <h2 className="mt-2 font-serif text-3xl font-bold">Speak with one job.</h2>
              </div>
              <div className="text-4xl md:text-5xl font-black tabular-nums text-amber-200">{formatTime(secondsLeft)}</div>
            </div>

            <div className="mt-6 rounded-3xl border border-white/10 bg-black/20 p-5 md:p-6">
              <div className="text-[10px] font-black tracking-[0.18em] text-white/35">PROMPT</div>
              <p className="mt-3 text-lg leading-relaxed text-white/85">{round.instruction}</p>
              <div className="mt-5 border-t border-white/10 pt-5">
                <div className="text-[10px] font-black tracking-[0.18em] text-emerald-300">ONLY MEASURE THIS</div>
                <p className="mt-2 text-sm text-white/65">{round.goal}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button onClick={() => running ? setRunning(false) : startRound()} className="px-6 py-3 rounded-full bg-white text-black text-sm font-black">{running ? "Pause" : completed[roundIndex] ? "Repeat round" : "Start round"}</button>
              <button onClick={() => { setRunning(false); setSecondsLeft(round.duration); }} className="px-5 py-3 rounded-full glass text-sm font-bold text-white/70 hover:text-white">Reset</button>
              {completed[roundIndex] && roundIndex < rounds.length - 1 && <button onClick={nextRound} className="px-5 py-3 rounded-full bg-amber-300 text-black text-sm font-black">Next round →</button>}
            </div>

            <div className="mt-8 grid sm:grid-cols-3 gap-3">
              {reveal.successCriteria.slice(0, 3).map((criterion, i) => (
                <div key={criterion} className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="text-[10px] font-black text-emerald-300">0{i + 1}</div>
                  <div className="mt-2 text-xs font-bold leading-relaxed text-white/75">{criterion}</div>
                </div>
              ))}
            </div>
          </section>
        </section>

        {allDone && (
          <section className="glass-card rounded-[28px] p-7 md:p-8 border-emerald-300/20">
            <div className="text-[11px] tracking-[0.2em] uppercase text-emerald-300 font-black">Training block complete</div>
            <h2 className="mt-2 font-serif text-3xl font-bold">Now prove it transferred.</h2>
            <p className="mt-3 text-sm text-white/60 max-w-2xl leading-relaxed">Do a fresh reassessment under matched pressure. LINGAUX will compare it against your previous reviewed take and decide whether this weakness is still your bottleneck.</p>
            <Link href="/reassess" onClick={() => captureProductEvent("reassessment_started_from_training", { priority_key: reveal.priority.key, track: data.track || "career" })} className="inline-flex mt-6 px-6 py-3 rounded-full bg-emerald-300 text-black text-sm font-black">Record reassessment →</Link>
          </section>
        )}
      </div>
    </main>
  );
}
