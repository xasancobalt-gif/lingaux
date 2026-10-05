"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { captureProductEvent } from "@/lib/analytics";

type Skill = {
  key: string;
  label: string;
  before: number | null;
  after: number | null;
  delta: number | null;
  deltaPct: number | null;
  improved: boolean;
};

type Comparison = {
  baselineAt: string;
  reassessmentAt: string;
  trainedPriority: { key: string; label: string };
  nextPriority: { key: string; label: string; drill: string };
  priorityDelta: Skill;
  skills: Skill[];
  overallBefore: number | null;
  overallAfter: number | null;
  overallDelta: number | null;
  status: "improved" | "stable" | "regressed";
  message: string;
};

type ResponseShape = {
  ready: boolean;
  stage?: string;
  pendingComparison?: boolean;
  hoursLeft?: number;
  reviewedCount?: number;
  needed?: number;
  message?: string;
  comparison?: Comparison;
  error?: string;
};

function value(v: number | null) {
  return v === null ? "—" : Math.round(v).toString();
}

function deltaText(v: number | null) {
  if (v === null) return "No comparable signal";
  if (Math.abs(v) < 0.5) return "No meaningful change";
  return `${v > 0 ? "+" : ""}${v.toFixed(1)} pts`;
}

export default function ProgressPage() {
  const { status } = useSession();
  const [data, setData] = useState<ResponseShape | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/progress", { cache: "no-store" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || "Could not load progress");
        return body;
      })
      .then((body) => {
        if (cancelled) return;
        setData(body);
        if (body.ready && body.comparison) {
          captureProductEvent("progress_proof_viewed", {
            status: body.comparison.status,
            priority_key: body.comparison.trainedPriority.key,
            next_priority_key: body.comparison.nextPriority.key,
          });
        } else if (body.pendingComparison) {
          captureProductEvent("progress_proof_pending", {
            hours_left: body.hoursLeft,
            reviewed_count: body.reviewedCount,
          });
        }
      })
      .catch((e) => !cancelled && setData({ ready: false, error: e.message }))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [status]);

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
    return <main className="min-h-screen bg-mesh text-white grid place-items-center"><div className="text-white/60 text-sm">Building your before-vs-after proof…</div></main>;
  }

  if (!data?.ready || !data.comparison) {
    const pending = Boolean(data?.pendingComparison);
    return (
      <main className="min-h-screen bg-mesh text-white px-5 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/" className="text-xs text-white/50 hover:text-white">← Back to LINGAUX</Link>
          <div className="mt-20 glass-card rounded-[30px] p-8 md:p-12 text-center">
            <div className={`text-[11px] tracking-[0.25em] uppercase font-black ${pending ? "text-emerald-300" : "text-violet-300"}`}>Progress Proof</div>
            <h1 className="mt-4 font-serif text-4xl md:text-5xl font-bold">{pending ? "Your comparison is captured." : "We need a real before and after."}</h1>
            <p className="mt-4 text-white/60 max-w-xl mx-auto leading-relaxed">{data?.error || data?.message || "Complete two unlocked Triple Scans so LINGAUX can measure transfer instead of guessing."}</p>
            {pending ? (
              <div className="mt-6 inline-flex rounded-full glass px-4 py-2 text-sm text-emerald-200">Reassessment saved • comparison unlocks in ~{data?.hoursLeft || 24}h</div>
            ) : (
              <div className="mt-6 text-sm text-white/50">Reviewed recordings: {data?.reviewedCount ?? 0} • Needed: {data?.needed ?? Math.max(0, 2 - (data?.reviewedCount ?? 0))}</div>
            )}
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {pending ? (
                <Link href="/train" className="inline-flex px-6 py-3 rounded-full bg-white text-black font-black text-sm">Keep training while it unlocks →</Link>
              ) : data?.stage === "needs_reassessment" ? (
                <Link href="/reassess" className="inline-flex px-6 py-3 rounded-full bg-white text-black font-black text-sm">Record reassessment →</Link>
              ) : (
                <Link href="/start" className="inline-flex px-6 py-3 rounded-full bg-white text-black font-black text-sm">Start diagnostic →</Link>
              )}
            </div>
          </div>
        </div>
      </main>
    );
  }

  const c = data.comparison;
  const shifted = c.nextPriority.key !== c.trainedPriority.key;
  const statusLabel = c.status === "improved" ? "PROVED IMPROVEMENT" : c.status === "regressed" ? "NEEDS ANOTHER REP" : "TRANSFER NOT PROVEN YET";

  return (
    <main className="min-h-screen bg-mesh text-white px-5 py-8 md:py-12">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="text-xs text-white/50 hover:text-white">← Dashboard</Link>
          <div className="text-[10px] tracking-[0.24em] uppercase text-white/40">LINGAUX • Progress Proof</div>
        </div>

        <section className="glass-card rounded-[32px] p-7 md:p-10 overflow-hidden relative">
          <div className="absolute -top-24 -right-20 w-72 h-72 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative grid lg:grid-cols-[1.25fr_0.75fr] gap-8 items-end">
            <div>
              <div className={`inline-flex px-3 py-1.5 rounded-full text-[10px] tracking-[0.16em] font-black ${c.status === "improved" ? "bg-emerald-400 text-black" : c.status === "regressed" ? "bg-amber-300 text-black" : "glass text-white/70"}`}>{statusLabel}</div>
              <h1 className="mt-5 font-serif text-4xl md:text-6xl font-bold leading-[0.98]">Your practice either transferred—or it didn’t.</h1>
              <p className="mt-5 text-white/65 max-w-2xl leading-relaxed">{c.message}</p>
            </div>
            <div className="glass rounded-3xl p-6 border-white/10">
              <div className="text-[11px] tracking-[0.18em] uppercase text-white/40">Priority skill</div>
              <div className="mt-2 text-lg font-bold">{c.priorityDelta.label}</div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div><div className="text-3xl font-black">{value(c.priorityDelta.before)}</div><div className="text-[10px] text-white/40 mt-1">BEFORE</div></div>
                <div className="text-white/25 text-2xl self-center">→</div>
                <div><div className="text-3xl font-black">{value(c.priorityDelta.after)}</div><div className="text-[10px] text-white/40 mt-1">AFTER</div></div>
              </div>
              <div className={`mt-5 text-sm font-black ${c.priorityDelta.delta !== null && c.priorityDelta.delta > 0 ? "text-emerald-300" : c.priorityDelta.delta !== null && c.priorityDelta.delta < 0 ? "text-amber-300" : "text-white/60"}`}>{deltaText(c.priorityDelta.delta)}</div>
            </div>
          </div>
        </section>

        <section className="grid lg:grid-cols-[1fr_0.75fr] gap-6">
          <div className="glass-card rounded-[28px] p-6 md:p-8">
            <div className="flex items-end justify-between gap-4">
              <div><div className="text-[11px] tracking-[0.2em] uppercase text-white/40">Skill map delta</div><h2 className="mt-2 font-serif text-3xl font-bold">What actually moved</h2></div>
              <div className="text-xs text-white/40">0–100 normalized</div>
            </div>
            <div className="mt-6 space-y-4">
              {c.skills.map((s) => (
                <div key={s.key} className="glass rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-sm font-bold">{s.label}</div>
                    <div className={`text-xs font-black ${s.delta !== null && s.delta > 0 ? "text-emerald-300" : s.delta !== null && s.delta < 0 ? "text-amber-300" : "text-white/40"}`}>{deltaText(s.delta)}</div>
                  </div>
                  <div className="mt-3 grid grid-cols-[44px_1fr_44px] gap-3 items-center text-xs text-white/50">
                    <span>{value(s.before)}</span>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full bg-white/70" style={{ width: `${Math.max(0, Math.min(100, s.after ?? 0))}%` }} /></div>
                    <span className="text-right">{value(s.after)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-card rounded-[28px] p-6 md:p-8">
              <div className="text-[11px] tracking-[0.2em] uppercase text-violet-300 font-black">Next adaptive move</div>
              <h2 className="mt-3 font-serif text-3xl font-bold">{shifted ? "Your bottleneck changed." : "Stay on this skill."}</h2>
              <p className="mt-3 text-sm text-white/60 leading-relaxed">{c.nextPriority.label}</p>
              <p className="mt-4 text-sm text-white/75 leading-relaxed">{c.nextPriority.drill}</p>
              <Link href="/train" onClick={() => captureProductEvent("next_priority_training_started", { priority_key: c.nextPriority.key, previous_priority_key: c.trainedPriority.key })} className="inline-flex mt-6 px-5 py-2.5 rounded-full bg-white text-black font-black text-sm">Train next priority →</Link>
            </div>

            <div className="glass-card rounded-[28px] p-6">
              <div className="text-xs text-white/40">Assessment window</div>
              <div className="mt-3 text-sm font-bold">Baseline</div>
              <div className="text-xs text-white/50 mt-1">{new Date(c.baselineAt).toLocaleString()}</div>
              <div className="mt-4 text-sm font-bold">Reassessment</div>
              <div className="text-xs text-white/50 mt-1">{new Date(c.reassessmentAt).toLocaleString()}</div>
              <div className="mt-5 pt-5 border-t border-white/10 text-xs text-white/45 leading-relaxed">LINGAUX compares the two nearest unlocked reviewed recordings. Scores are normalized for comparison; raw Triple Scan data remains the source of truth.</div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
