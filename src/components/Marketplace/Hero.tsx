"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CountUp } from "./CountUp";

const stats = [
  { value: "3,000+", label: "Pages of content" },
  { value: "10,000+", label: "Learners" },
  { value: "4.9/5", label: "Average rating" },
];

const FINAL_A = "Lose your ";
const STRIKED = "self";
const FINAL_B = "head";
const TAIL = " in a good book.";

// Typewriter with the strike-and-replace gag: types "self", crosses it out,
// backspaces, then commits "head". Server renders the final headline for
// SEO/LCP; the replay runs on mount (skipped for reduced motion).
function TypewriterHeadline() {
  const [text, setText] = useState(`${FINAL_A}${FINAL_B}${TAIL}`);
  const [striked, setStriked] = useState(false);
  const [caret, setCaret] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    setCaret(true);

    const full = `${FINAL_A}${STRIKED}${TAIL}`;
    let t = 500;
    for (let i = 1; i <= full.length; i++) {
      at(t, () => setText(full.slice(0, i)));
      t += 34;
    }
    t += 650;
    at(t, () => setStriked(true));
    t += 900;
    for (let i = full.length; i >= FINAL_A.length; i--) {
      at(t, () => { setStriked(false); setText(full.slice(0, i)); });
      t += 26;
    }
    for (let i = FINAL_A.length + 1; i <= FINAL_A.length + FINAL_B.length; i++) {
      at(t, () => setText(`${FINAL_A}${FINAL_B.slice(0, i - FINAL_A.length)}${TAIL}`));
      t += 42;
    }
    at(t + 400, () => setCaret(false));

    return () => timers.forEach(clearTimeout);
  }, []);

  const body = text.endsWith(TAIL)
    ? text.slice(FINAL_A.length, text.length - TAIL.length)
    : text.slice(FINAL_A.length);
  const mid = body;
  const pre = text.slice(0, FINAL_A.length);
  const tail = text.endsWith(TAIL) ? TAIL : "";

  return (
    <h1
      className="hero-rise mt-5 font-mono text-4xl leading-[1.14] font-bold tracking-tight text-white md:text-5xl xl:text-6xl"
      style={{ fontFamily: '"Courier New", monospace' }}
      aria-label="Lose your head in a good book"
    >
      {pre}
      <span className="relative inline-block">
        <span className={striked ? "text-white/35 transition-opacity duration-300" : "text-gradient-gold"}>{mid}</span>
        <span aria-hidden="true" className="absolute left-[-2%] top-[54%] h-[3px] w-[104%] origin-left bg-white/70" style={{ transform: striked ? "scaleX(1)" : "scaleX(0)", transition: "transform 450ms cubic-bezier(.7,0,.3,1)" }} />
      </span>
      {tail}
      {caret && <span aria-hidden="true" className="ml-1 inline-block h-[0.9em] w-[3px] translate-y-[0.08em] animate-pulse bg-amber-300" />}
    </h1>
  );
}

// Floating letters that drift around the book panel (Frostpaw-style ambient layer)
const FLOATERS = [
  { ch: "a", top: "8%", left: "12%", delay: "0s", dur: "7s" },
  { ch: "e", top: "18%", left: "78%", delay: "1.2s", dur: "8s" },
  { ch: "—", top: "58%", left: "8%", delay: "2.1s", dur: "9s" },
  { ch: "s", top: "70%", left: "85%", delay: "0.6s", dur: "7.5s" },
  { ch: "·", top: "38%", left: "92%", delay: "1.8s", dur: "6.5s" },
  { ch: "t", top: "84%", left: "30%", delay: "2.7s", dur: "8.5s" },
];

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  // Pointer parallax: drives --px/--py consumed by the ambient layers.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      el.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
    };
    el.addEventListener("pointermove", onMove);
    return () => el.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <section ref={sectionRef} className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Ambient layers — drift with the pointer via --px/--py */}
      <div aria-hidden="true" className="absolute inset-0">
        <div className="orb-a absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-amber-400/[0.08] blur-3xl" />
        <div className="orb-b absolute bottom-0 right-0 h-80 w-80 rounded-full bg-amber-400/[0.06] blur-3xl" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
      </div>

      <div className="container relative mx-auto max-w-7xl px-4 pb-20 pt-16 md:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          {/* Text column */}
          <div className="max-w-2xl">
            <p className="hero-rise font-mono text-xs tracking-[0.3em] text-amber-300/80" style={{ animationDelay: "0ms" }}>
              [ A reading room for growing minds ]
            </p>
            <TypewriterHeadline />
            <p className="hero-rise mx-auto mt-6 max-w-xl text-lg leading-relaxed text-white/60 lg:mx-0" style={{ animationDelay: "180ms" }}>
              Premium worksheets and our complete AI communication academy. One payment, instant download, lifetime access — no subscriptions, ever.
            </p>

            <div className="hero-rise mt-9 flex flex-col items-center gap-3 sm:flex-row lg:justify-start sm:justify-center" style={{ animationDelay: "270ms" }}>
              <Link
                href="/#catalog"
                className="btn-gold w-full rounded-2xl bg-amber-400 px-8 py-4 text-base font-extrabold text-slate-900 shadow-[0_8px_30px_rgba(251,191,36,0.25)] transition hover:-translate-y-0.5 hover:bg-amber-300 sm:w-auto"
              >
                Shop bestsellers
              </Link>
              <Link
                href="/store/products/lingaux-platform"
                className="w-full rounded-2xl border border-white/15 bg-white/[0.04] px-8 py-4 text-base font-bold text-white transition hover:bg-white/10 sm:w-auto"
              >
                Explore the Academy
              </Link>
            </div>

            <dl className="hero-rise mx-auto mt-12 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-8 lg:mx-0 sm:mx-auto" style={{ animationDelay: "360ms" }}>
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="text-2xl font-extrabold text-white md:text-3xl"><CountUp value={s.value} /></dd>
                  <dd className="mt-1 text-xs uppercase tracking-wider text-white/40">{s.label}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Book panel — pure CSS visual: open book + drifting letters, no WebGL, no images */}
          <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
            <div className="relative aspect-square rounded-3xl border border-white/10 bg-white/[0.03] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]">
              {/* glass sheen */}
              <div aria-hidden="true" className="absolute inset-0 rounded-3xl bg-gradient-to-br from-white/[0.06] via-transparent to-transparent" />

              {/* the open book */}
              <div
                className="absolute left-1/2 top-1/2 flex w-[62%]"
                style={{ transform: "translate(calc(-50% + var(--px, 0) * 14px), calc(-50% + var(--py, 0) * 14px))", transition: "transform 400ms cubic-bezier(.2,.6,.3,1)" }}
              >
                <div className="h-36 flex-1 rounded-l-lg bg-gradient-to-r from-slate-200 to-slate-100 shadow-inner" />
                <div className="h-36 w-1 bg-slate-400/70" />
                <div className="h-36 flex-1 rounded-r-lg bg-gradient-to-l from-slate-200 to-slate-100 shadow-inner" />
                {/* text lines on pages */}
                <div aria-hidden="true" className="absolute inset-x-6 top-6 space-y-2.5">
                  <div className="h-1.5 w-4/5 rounded bg-slate-400/50" />
                  <div className="h-1.5 w-3/5 rounded bg-slate-400/40" />
                  <div className="h-1.5 w-2/3 rounded bg-slate-400/30" />
                </div>
              </div>

              {/* drifting Courier letters */}
              {FLOATERS.map((f) => (
                <span
                  key={`${f.ch}-${f.top}-${f.left}`}
                  aria-hidden="true"
                  className="absolute select-none font-mono text-2xl font-bold text-amber-300/50"
                  style={{
                    top: f.top,
                    left: f.left,
                    fontFamily: '"Courier New", monospace',
                    animation: `heroFloat ${f.dur} ease-in-out ${f.delay} infinite alternate`,
                  }}
                >
                  {f.ch}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
