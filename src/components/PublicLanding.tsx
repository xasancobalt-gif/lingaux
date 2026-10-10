
"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { ANALYTICS_EVENTS, captureProductEvent } from "@/lib/analytics";

export function PublicLanding() {
  const [showAuth, setShowAuth] = useState(false);
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openAuth = (nextMode: "signup" | "signin") => {
    setMode(nextMode);
    setError(null);
    setShowAuth(true);
  };

  const submit = async () => {
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const r = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const body = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(body.error || "Could not create your account.");
      }

      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl: "/",
      });

      if (result?.error) throw new Error("Email or password is incorrect.");
      window.location.href = "/";
    } catch (e: any) {
      setError(e?.message || "Could not continue. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const startDiagnostic = () => {
    captureProductEvent(ANALYTICS_EVENTS.diagnosticStarted, { source: "public_landing" });
    openAuth("signup");
  };

  return (
    <div className="min-h-screen bg-mesh text-white flex flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#06060A]/85 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/brand/lingaux-logo.png" alt="LINGAUX" className="w-9 h-9 rounded-xl object-contain" />
            <div>
              <div className="font-serif font-bold tracking-[0.18em] text-[16px] leading-none">LINGAUX</div>
              <div className="text-[9px] tracking-[0.2em] text-white/45 mt-1">ADAPTIVE COMMUNICATION TRAINING</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => openAuth("signin")} className="px-4 py-2 text-sm font-bold text-white/75 hover:text-white">Log in</button>
            <button onClick={() => openAuth("signup")} className="px-4 py-2 rounded-full bg-white text-black text-sm font-black">Start free</button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-5 pt-16 md:pt-24 pb-16">
          <div className="grid lg:grid-cols-[1.08fr_0.92fr] gap-10 lg:gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-300/20 bg-violet-500/10 px-3 py-1.5 text-xs font-bold text-violet-100">
                <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse" /> DIAGNOSE → TRAIN → PROVE
              </div>

              <h1 className="mt-6 font-serif text-5xl md:text-7xl font-bold leading-[0.92] tracking-tight">
                Stop guessing why you don&apos;t sound
                <span className="text-gradient-gold"> as confident as you think.</span>
              </h1>

              <p className="mt-6 max-w-2xl text-base md:text-lg leading-relaxed text-white/62">
                Speak for 90 seconds. LINGAUX reads your <strong className="text-white">voice, body, and message</strong>, finds the one behavior limiting your communication most, then gives you focused practice and a matched reassessment to prove whether it improved.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <button onClick={startDiagnostic} className="inline-flex items-center gap-3 px-6 py-3.5 rounded-full bg-white text-black text-sm font-black hover:bg-zinc-100 transition">
                  <span className="w-7 h-7 rounded-full bg-black text-white grid place-items-center">▶</span>
                  Start my 90-second diagnostic
                </button>
                <a href="#method" className="px-6 py-3.5 rounded-full border border-white/10 bg-white/[0.05] text-sm font-bold hover:bg-white/[0.08] transition">
                  See how Triple Scan works
                </a>
              </div>

              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/45">
                <span>✓ Free to start</span>
                <span>✓ No card required</span>
                <span>✓ One priority weakness, not twenty random scores</span>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-10 bg-gradient-to-br from-violet-500/20 via-transparent to-amber-400/15 blur-3xl rounded-full" />
              <div className="relative glass-card rounded-[30px] p-6 md:p-7 border-violet-300/20">
                <div className="flex items-center justify-between gap-4">
                  <div className="text-[10px] tracking-[0.22em] font-black text-white/40">COACHING LOOP • ILLUSTRATIVE EXAMPLE</div>
                  <div className="px-3 py-1 rounded-full bg-amber-300 text-black text-[10px] font-black">PRIORITY FOUND</div>
                </div>

                <h2 className="mt-5 font-serif text-3xl md:text-4xl font-bold">Hesitation under cognitive load</h2>
                <p className="mt-3 text-sm text-white/55 leading-relaxed">
                  Your main idea is useful, but frequent fillers and an unclear opening make it harder to follow. Transcript coaching can suggest a clearer structure; replay helps you judge delivery yourself.
                </p>

                <div className="mt-6 grid sm:grid-cols-3 gap-3">
                  {[
                    ["FLUENCY", "Pace estimate", "Based on transcript length and speaking duration"],
                    ["VIDEO", "Self-review", "Replay muted video to evaluate your own eye contact"],
                    ["MESSAGE", "Opening needs focus", "State the point before adding examples"],
                  ].map(([k, title, detail]) => (
                    <div key={k} className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                      <div className="text-[9px] tracking-[0.2em] font-black text-white/35">{k}</div>
                      <div className="mt-2 text-sm font-black">{title}</div>
                      <div className="mt-1 text-xs leading-relaxed text-white/45">{detail}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-5 rounded-2xl border border-emerald-300/20 bg-emerald-500/[0.06] p-4">
                  <div className="text-[10px] tracking-[0.2em] font-black text-emerald-200">NEXT TRAINING TARGET</div>
                  <div className="mt-2 text-sm font-bold">Lead with one clear point, pause deliberately, and replay your take.</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="method" className="border-y border-white/8 bg-white/[0.02]">
          <div className="max-w-6xl mx-auto px-5 py-16 md:py-20">
            <div className="max-w-3xl">
              <div className="text-[10px] tracking-[0.24em] font-black text-amber-200">THE LINGAUX METHOD</div>
              <h2 className="mt-3 font-serif text-4xl md:text-5xl font-bold">One complete improvement loop. Then adapt.</h2>
              <p className="mt-4 text-white/55 leading-relaxed">
                Most speaking apps score everything and leave you with a report. LINGAUX chooses the highest-leverage weakness, trains it, then compares a matched reassessment so progress is evidence—not a feeling.
              </p>
            </div>

            <div className="mt-10 grid md:grid-cols-5 gap-3">
              {[
                ["01", "Diagnose", "90-second baseline"],
                ["02", "Reveal", "Voice + Body + Message"],
                ["03", "Train", "Three focused rounds"],
                ["04", "Reassess", "Matched pressure task"],
                ["05", "Prove", "Before vs after evidence"],
              ].map(([n, title, detail]) => (
                <div key={n} className="glass-card rounded-2xl p-5">
                  <div className="text-xs font-black text-amber-200">{n}</div>
                  <div className="mt-3 font-black">{title}</div>
                  <div className="mt-1 text-xs text-white/45">{detail}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-5 py-16 md:py-20">
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="glass-card rounded-[28px] p-7 md:p-9">
              <div className="text-[10px] tracking-[0.22em] font-black text-violet-200">ADAPTIVE TO YOUR CONTEXT</div>
              <h3 className="mt-3 font-serif text-3xl font-bold">Train for the conversations that actually matter.</h3>
              <div className="mt-6 grid sm:grid-cols-2 gap-3">
                {[
                  ["Career", "Interviews, presentations, executive presence"],
                  ["Social", "Confidence, networking, difficult conversations"],
                  ["Creator", "Camera presence, hooks, storytelling"],
                  ["Leadership", "Meetings, feedback, project updates"],
                ].map(([title, detail]) => (
                  <div key={title} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
                    <div className="font-black">{title}</div>
                    <div className="mt-1 text-xs text-white/45 leading-relaxed">{detail}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[28px] border border-amber-300/20 bg-gradient-to-br from-amber-400/[0.10] to-violet-500/[0.08] p-7 md:p-9">
              <div className="text-[10px] tracking-[0.22em] font-black text-amber-200">START WITH EVIDENCE</div>
              <h3 className="mt-3 font-serif text-3xl font-bold">Your first goal is not a perfect score.</h3>
              <p className="mt-4 text-white/55 leading-relaxed">
                Finish one full loop and see one behavior improve. That gives LINGAUX the evidence it needs to choose your next priority intelligently.
              </p>
              <button onClick={() => openAuth("signup")} className="mt-7 w-full sm:w-auto px-6 py-3.5 rounded-full bg-white text-black text-sm font-black">
                Create my free account →
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/8">
        <div className="max-w-6xl mx-auto px-5 py-7 flex flex-wrap items-center justify-between gap-4 text-xs text-white/40">
          <span>© 2026 LINGAUX Labs • Adaptive communication training</span>
          <span className="flex flex-wrap gap-x-4 gap-y-2">
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
            <Link href="/refund" className="hover:text-white">No-Refund Policy</Link>
            <a href="mailto:xasancobalt@gmail.com" className="hover:text-white">Connect to Administrator</a>
          </span>
        </div>
      </footer>

      {showAuth && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setShowAuth(false)} />
          <div className="relative w-full max-w-[430px] rounded-[26px] border border-white/15 bg-[#0A0A10]/95 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[10px] tracking-[0.22em] font-black text-amber-200">LINGAUX</div>
                <h3 className="mt-2 font-serif text-3xl font-bold">{mode === "signup" ? "Create your account" : "Welcome back"}</h3>
                <p className="mt-1 text-sm text-white/50">{mode === "signup" ? "Start your first diagnostic free." : "Continue your adaptive training."}</p>
              </div>
              <button onClick={() => setShowAuth(false)} className="w-9 h-9 rounded-full border border-white/10 bg-white/[0.05]">✕</button>
            </div>

            <button onClick={() => signIn("google", { callbackUrl: "/" })} className="mt-6 w-full rounded-xl bg-white text-black py-3 font-black">
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-[11px] text-white/35">or use email</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>

            <div className="space-y-3">
              {mode === "signup" && (
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm outline-none" />
              )}
              <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm outline-none" />
              <input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password • min 8 chars" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} className="w-full rounded-xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm outline-none" />
              {error && <div className="rounded-xl border border-rose-400/20 bg-rose-500/10 px-3 py-2 text-xs text-rose-100">{error}</div>}
              <button disabled={busy} onClick={submit} className="w-full rounded-xl bg-white text-black py-3 font-black disabled:opacity-60">
                {busy ? "Please wait..." : mode === "signup" ? "Create account →" : "Sign in →"}
              </button>
            </div>

            <div className="mt-4 text-center text-xs text-white/45">
              {mode === "signup" ? "Already have an account?" : "New to LINGAUX?"}{" "}
              <button onClick={() => setMode(mode === "signup" ? "signin" : "signup")} className="font-bold text-white hover:underline">
                {mode === "signup" ? "Log in" : "Create one"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
