"use client";

import { useEffect, useRef, useState } from "react";

// Counts up to the numeric part of a stat string ("10,000+" → 10,000 + "+").
// Reduced motion / no-JS: renders the final value immediately.
export function CountUp({ value, className }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const match = value.match(/^([\d,.]+)(.*)$/);
    if (!match) return;
    const target = Number(match[1].replace(/,/g, ""));
    if (!Number.isFinite(target) || target === 0) return;
    const suffix = match[2] || "";
    const decimals = match[1].includes(".") ? 1 : 0;

    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const duration = 1200;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const current = target * eased;
        setDisplay(
          (decimals ? current.toFixed(decimals) : Math.round(current).toLocaleString("en-IN")) + suffix
        );
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);

  return <span ref={ref} className={className}>{display}</span>;
}