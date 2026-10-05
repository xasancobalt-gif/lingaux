"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { captureProductEvent } from "@/lib/analytics";

type Reveal = {
  priority: { key: string; label: string; drill: string };
  headline: string;
  explanation: string;
  evidence: Array<{ label: string; value: string; meaning: string }>;
  drill: string;
  successCriteria: string[];
  reassessmentTarget: string;
};

type ResponseShape = {
  ready: boolean;
  stage: string;
  message?: string;
  hoursLeft?: number;
  analysisComplete?: boolean;
  recording?: { id: string; topic: string; recordedAt: string };
  reveal?: Reveal;
  error?: string;
};

export default function ScanRevealPage() {
  const { status } = useSession();
  const [data, setData] = useState<ResponseShape | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    fetch("/api/coaching-reveal", { cache: "no-store" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || "Could not load Triple Scan reveal");
        return body;
      })
      .then((body) => {
        if (cancelled) return;
        setData(body);
        if (body.ready && body.reveal) {
          captureProductEvent("priority_revealed", {
            priority_key: body.reveal.priority.key,
            source: "triple_scan_reveal",
          });
        }
      })
      .catch((e) => !cancelled && setData({ ready: false, stage: "error", error: e.message }))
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
    return <main className="min-h-screen bg-mesh text-white grid place-items-center"><div className="text-sm text-white/55">Preparing your coaching reveal…</div></main>;
  }

  if (!data?.ready || !data.reveal) {
    const locked = data?.stage === "analysis_locked" || data?.stage === "analysis_pending";
    return (
      <main className="min-h-screen bg-mesh text-white px-5 py-12">
        <div className="max-w-3xl mx-auto">
          <Link href="/" className="text-xs text-white/50 hover:text-white">← Back to LINGAUX</Link>
          <section className="mt-20 glass-card rounded-[30px] p-8 md:p-12 text-center">
            <div className="text-[11px] tracking-[0.24em] uppercase text-violet-300 font-black">Triple Scan Reveal</div>
            <h1 className="mt-4 font-serif text-4xl md:text-5xl font-bold">{locked ? "The analysis is working. The reveal is intentionally delayed." : "We need one real reviewed take."}</h1>
            <p className="mt-5 text-white/60 leading-relaxed max-w-xl mx-auto">{data?.error || data?.message || "Complete your first diagnostic so LINGAUX can identify your real priority."}</p>
            {locked && <div className="mt-6 inline-flex rounded-full glass px-4 py-2 text-sm text-amber-200">{data?.analysisComplete ? "Analysis complete" : "Analysis processing"} • ~{data?.hoursLeft || 24}h</div>}
            <div className="mt-8">
              <Link href={data?.stage === "no_recording" ? "/start" : "/train"} className="inline-flex px-6 py-3 rounded-full bg-white text-black text-sm font-black">{data?.stage === "no_recording" ? "Start diagnostic →" : "Practice while you wait →"}</Link>
            </div>
          </section>
        </div>
      </main>
    );
  }

  const r = data.reveal;
  return (
    <main className="min-h-screen bg-mesh text-white px-5 py-8 md:py-12">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="text-xs text-white/50 hover:text-white">← Dashboard</Link>
          <div className="text-[10px] tracking-[0.24em] uppercase text-white/40">LINGAUX • Triple Scan Reveal</div>
        </div>

        <section className="glass-card rounded-[32px] p-7 md:p-10 relative overflow-hidden">
          <div className="absolute -right-28 -top-24 w-80 h-80 rounded-full bg-violet-500/10 blur-3xl" />
          <div className="relative grid lg:grid-cols-[1.2fr_0.8fr] gap-8 items-end">
            <div>
              <div className="inline-flex rounded-full bg-violet-300 text-black px-3 py-1.5 text-[10px] tracking-[0.17em] font-black">YOUR #1 PRIORITY</div>
              <h1 className="mt-5 font-serif text-4xl md:text-6xl leading-[0.98] font-bold">{r.headline}</h1>
              <p className="mt-5 text-white/65 leading-relaxed max-w-2xl">{r.explanation}</p>
            </div>
            <div className="glass rounded-3xl p-6 border-white/10">
              <div className="text-[11px] tracking-[0.18em] uppercase text-white/40">Train this next</div>
              <div className="mt-2 text-lg font-bold">{r.priority.label}</div>
              <p className="mt-4 text-sm text-white/65 leading-relaxed">{r.drill}</p>
              <Link href="/train" onClick={() => captureProductEvent("priority_training_opened", { priority_key: r.priority.key, source: "triple_scan_reveal" })} className="inline-flex mt-6 px-5 py-2.5 rounded-full bg-white text-black text-sm font-black">Start today’s drill →</Link>
            </div>
          </div>
        </section>

        <section className="grid lg:grid-cols-[1fr_0.9fr] gap-6">
          <div className="glass-card rounded-[28px] p-6 md:p-8">
            <div className="text-[11px] tracking-[0.2em] uppercase text-white/40">Why LINGAUX chose this</div>
            <h2 className="mt-2 font-serif text-3xl font-bold">Evidence, not a personality guess.</h2>
            <div className="mt-6 grid gap-4">
              {r.evidence.map((e) => (
                <div key={e.label} className="glass rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-4"><div className="text-sm font-bold">{e.label}</div><div className="text-lg font-black text-amber-200">{e.value}</div></div>
                  <p className="mt-2 text-sm text-white/55 leading-relaxed">{e.meaning}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="glass-card rounded-[28px] p-6 md:p-8">
              <div className="text-[11px] tracking-[0.2em] uppercase text-emerald-300 font-black">What better looks like</div>
              <h2 className="mt-2 font-serif text-3xl font-bold">You’ll know the drill worked when…</h2>
              <div className="mt-5 space-y-3">
                {r.successCriteria.map((c, i) => <div key={c} className="flex gap-3 text-sm text-white/70"><span className="text-emerald-300 font-black">0{i+1}</span><span>{c}</span></div>)}
              </div>
            </div>

            <div className="glass-card rounded-[28px] p-6">
              <div className="text-[11px] tracking-[0.18em] uppercase text-white/40">Reassessment target</div>
              <p className="mt-3 text-sm text-white/75 leading-relaxed">{r.reassessmentTarget}</p>
              <Link href="/train" onClick={() => captureProductEvent("reassessment_planned", { priority_key: r.priority.key, source: "triple_scan_reveal" })} className="inline-flex mt-5 text-sm font-black text-amber-200 hover:text-amber-100">Train before reassessment →</Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
