"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CountUp } from "./CountUp";
import dynamic from "next/dynamic";

const ReaderScene = dynamic(() => import("./ReaderScene").then((m) => ({ default: m.ReaderScene })), {
  ssr: false,
  loading: () => <div className="aspect-[0.71] w-full shimmer rounded-3xl" />,
});

const stats = [
  { value: "3,000+", label: "Pages of content" },
  { value: "10,000+", label: "Learners" },
  { value: "4.9/5", label: "Average rating" },
];

const FINAL_A = "Lose your ";
const STRIKED = "self";
const FINAL_B = "head";
const TAIL = " in a good book.";

// Typewriter with the strike-and-replace gag: types "renting", crosses it
// out, backspaces, then commits "keeping". Server renders the final headline
// for SEO/LCP; the replay runs on mount (skipped for reduced motion).
function TypewriterHeadline() {
  const [text, setText] = useState(`${FINAL_A}${FINAL_B}${TAIL}`);
  const [striked, setStriked] = useState(false);
  const [done, setDone] = useState(true);
  const [caret, setCaret] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timers: ReturnType<typeof setTimeout>[] = [];
    const at = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

    setDone(false);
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
    at(t + 450, () => setDone(true));

    return () => timers.forEach(clearTimeout);
  }, []);

  const mid = text.length > FINAL_A.length && text.startsWith(FINAL_A)
    ? text.slice(FINAL_A.length, Math.max(FINAL_A.length, text.length - TAIL.length))
    : "";
  const pre = text.slice(0, FINAL_A.length);
  const tail = text.length > FINAL_A.length + mid.length ? text.slice(FINAL_A.length + mid.length) : "";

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

export function Hero() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="orb-a absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-amber-400/[0.08] blur-3xl" />
        <div className="orb-b absolute bottom-0 right-0 h-80 w-80 rounded-full bg-amber-400/[0.06] blur-3xl" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
      </div>

      <div className="container relative mx-auto max-w-7xl px-4 pb-20 pt-16 md:pt-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          {/* Text column */}
          <div className="max-w-2xl">
            <p className="hero-rise font-mono text-xs tracking-[0.3em] text-amber-300/80" style={{ animationDelay: "0ms" }}>
              [ A reading room for growing minds ]
            </p>
            {mounted ? <TypewriterHeadline /> : (
              <h1 className="hero-rise mt-5 font-mono text-4xl leading-[1.14] font-bold tracking-tight text-white md:text-5xl xl:text-6xl" style={{ fontFamily: '"Courier New", monospace' }}>
                Lose your head in a good book.
              </h1>
            )}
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

          {/* Corner sculpture — absolutely positioned top-right of hero container */}
          <div className="absolute top-0 right-0 mt-8 mr-8 md:mt-12 md:mr-12 flex items-center">
            {mounted ? (
              <ReaderScene className="h-64 w-64" />
            ) : (
              <div className="aspect-[380/400] w-48 rounded-3xl shimmer" />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}