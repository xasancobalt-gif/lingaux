"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CountUp } from "./CountUp";
import dynamic from "next/dynamic";

const stats = [
  { value: "3,000+", label: "Pages of content" },
  { value: "10,000+", label: "Learners" },
  { value: "4.9/5", label: "Average rating" },
];

const FINAL_A = "Lose your ";
const STRIKED = "self";
const FINAL_B = "head";
const TAIL = " in a good book.";

// Typewriter with the strike-and-replace gag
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
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 min-h-[700px]">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="orb-a absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-amber-400/[0.08] blur-3xl" />
        <div className="orb-b absolute bottom-0 right-0 h-80 w-80 rounded-full bg-amber-400/[0.06] blur-3xl" />
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
      </div>

      <div className="relative">
        {/* Floating gold glow layer */}
        <div className="absolute -top-4 -left-4 rounded-full blur-3xl opacity-20 bg-amber-500/30 animate-[pulse_2s_infinite]" />
        {/* drifting ice crystals CSS animation */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full border border-amber-500/15 opacity-20 animate-[float_3s_ease-in-out_infinite]" />
      </div>
    </section>
  );
}