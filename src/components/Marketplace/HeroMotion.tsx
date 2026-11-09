"use client";

import { useEffect, useRef } from "react";

// Hero motion layer: 1-bit dither texture + glyph particles that lift off the
// headline and fade (dashes + letters, like words leaving the page).
// Transform/opacity only; pauses when hidden; respects prefers-reduced-motion.
export function HeroMotion() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // --- dither tile: 8x8 Bayer pattern as a repeating background ---
    const dither = document.createElement("canvas");
    dither.width = 8; dither.height = 8;
    const dctx = dither.getContext("2d");
    if (dctx) {
      const bayer = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
      dctx.fillStyle = "rgba(255,255,255,0.55)";
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        if (bayer[y * 8 + x] < 20) dctx.fillRect(x, y, 1, 1);
      }
    }
    canvas.parentElement
      ?.querySelector<HTMLElement>(".hero-dither")
      ?.style.setProperty("background-image", `url(${dither.toDataURL()})`);

    // --- glyph particles ---
    const GLYPHS = "keeping forever—–-eakpngforv".split("");
    let W = 0, H = 0, dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = rect.width; H = rect.height;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    interface P { x: number; y: number; vx: number; vy: number; life: number; ttl: number; ch: string; size: number; gold: boolean; }
    const parts: P[] = [];
    let raf = 0;
    let hidden = false;
    const onVis = () => { hidden = document.hidden; };
    document.addEventListener("visibilitychange", onVis);

    const spawn = () => {
      if (parts.length > 70) return;
      const gold = Math.random() < 0.35;
      parts.push({
        x: W * (0.18 + Math.random() * 0.64),
        y: H * (0.32 + Math.random() * 0.3),
        vx: (Math.random() - 0.5) * 10,
        vy: -(12 + Math.random() * 22),
        life: 0,
        ttl: 3200 + Math.random() * 2600,
        ch: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        size: 11 + Math.random() * 13,
        gold,
      });
    };
    const spawner = window.setInterval(() => { if (!hidden) spawn(); }, 210);
    spawn(); spawn(); spawn();

    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last); last = now;
      ctx.clearRect(0, 0, W, H);
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        if (p.life > p.ttl) { parts.splice(i, 1); continue; }
        p.x += (p.vx * dt) / 1000;
        p.y += (p.vy * dt) / 1000;
        p.vy -= (2.5 * dt) / 1000; // gentle lift
        const t = p.life / p.ttl;
        const fade = t < 0.15 ? t / 0.15 : 1 - Math.pow((t - 0.15) / 0.85, 1.6);
        ctx.globalAlpha = Math.max(0, fade) * 0.5;
        ctx.fillStyle = p.gold ? "#D4AF37" : "#F4F4F8";
        ctx.font = `${p.gold ? 600 : 400} ${p.size}px "Courier New", monospace`;
        ctx.fillText(p.ch, p.x, p.y);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearInterval(spawner);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="hero-dither absolute inset-0 opacity-[0.05]" style={{ backgroundSize: "8px 8px" }} />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}