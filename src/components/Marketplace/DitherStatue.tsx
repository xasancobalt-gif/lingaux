"use client";

import { useEffect, useRef } from "react";

// A classical marble bust rendered in 1-bit Bayer dither, whose head
// progressively dissolves into Courier glyph particles that stream upward —
// the Lacuna mechanic, rebuilt with plain canvas (no WebGL).
// Image: "Realistic bust of an unknown citizen, 1st century BC" — Gautier
// Poupeau, CC BY 2.5 (via Wikimedia Commons).
const SRC = "/brand/statue.jpg";
const GLYPHS = "aeionrstm—–-".split("");

export function DitherStatue({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

    const img = new Image();
    img.src = SRC;
    img.onload = () => {
      // --- 1-bit dither pass (Bayer 8x8) at logical resolution ---
      const W = 380;
      const H = Math.round(W * (img.height / img.width));
      const off = document.createElement("canvas");
      off.width = W; off.height = H;
      const octx = off.getContext("2d")!;
      octx.drawImage(img, 0, 0, W, H);
      const data = octx.getImageData(0, 0, W, H).data;

      const BAYER = [
        [0,32,8,40,2,34,10,42],[48,16,56,24,50,18,58,26],[12,44,4,36,14,46,6,38],[60,28,52,20,62,30,54,22],
        [3,35,11,43,1,33,9,41],[51,19,59,27,49,17,57,25],[15,47,7,39,13,45,5,37],[63,31,55,23,61,29,53,21],
      ];
      const dot = new Uint8Array(W * H); // 1 = white dot
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          dot[y * W + x] = lum > (BAYER[y & 7][x & 7] / 64) * 235 ? 1 : 0;
        }
      }
      const ditherCanvas = document.createElement("canvas");
      ditherCanvas.width = W; ditherCanvas.height = H;
      const dctx = ditherCanvas.getContext("2d")!;
      const out = dctx.createImageData(W, H);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          if (dot[y * W + x]) { out.data[i] = 244; out.data[i + 1] = 244; out.data[i + 2] = 248; out.data[i + 3] = 255; }
        }
      }
      dctx.putImageData(out, 0, 0);

      // canvas fits container width; dither pixels draw 1:1 into a W x H backing store
      const fit = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.width * dpr * (H / W)));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return rect;
      };

      // dissolve region: the head (top portion of the bust)
      const regionTop = Math.round(H * 0.02);
      const regionBottom = Math.round(H * 0.5);

      interface P { x: number; y: number; vx: number; vy: number; life: number; ttl: number; ch: string; size: number; }
      const parts: P[] = [];

      let raf = 0;
      let frontier = reduced ? regionBottom : regionTop;
      let phase: "dissolve" | "hold" | "restore" | "rest" = reduced ? "rest" : "rest";
      let phaseT = 0;
      let last = performance.now();
      let hidden = false;
      const onVis = () => { hidden = document.hidden; };
      document.addEventListener("visibilitychange", onVis);

      const spawnFromRow = (row: number) => {
        if (parts.length > 130 || row < 0 || row >= H) return;
        let tries = 8;
        while (tries-- > 0) {
          const x = Math.floor(Math.random() * W);
          if (dot[row * W + x]) {
            parts.push({
              x, y: row,
              vx: (Math.random() - 0.5) * 14,
              vy: -(26 + Math.random() * 40),
              life: 0,
              ttl: 1700 + Math.random() * 1500,
              ch: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
              size: 8 + Math.random() * 8,
            });
            return;
          }
        }
      };

      const drawStatic = () => {
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(ditherCanvas, 0, 0);
      };

      if (reduced) {
        fit();
        drawStatic();
        const ro = new ResizeObserver(() => { fit(); drawStatic(); });
        ro.observe(canvas);
        return () => ro.disconnect();
      }

      const tick = (now: number) => {
        const dt = Math.min(50, now - last); last = now;
        if (!hidden) {
          phaseT += dt;
          const rect = fit(); void rect;
          const pxPerMs = (regionBottom - regionTop) / 14000; // 14s dissolve

          if (phase === "rest" && phaseT > 2600) { phase = "dissolve"; phaseT = 0; }
          else if (phase === "dissolve") {
            frontier = Math.min(regionBottom, regionTop + phaseT * pxPerMs);
            // spawn particles along the frontier
            const rows = Math.max(1, Math.round((pxPerMs * dt) / 2));
            for (let r = 0; r < rows; r++) {
              const row = Math.round(frontier - Math.random() * 6);
              if (Math.random() < 0.9) spawnFromRow(row);
            }
            if (frontier >= regionBottom) { phase = "hold"; phaseT = 0; }
          } else if (phase === "hold" && phaseT > 2200) { phase = "restore"; phaseT = 0; }
          else if (phase === "restore") {
            frontier = Math.max(regionTop, regionBottom - (phaseT / 2600) * (regionBottom - regionTop));
            if (frontier <= regionTop) { phase = "rest"; phaseT = 0; parts.length = 0; }
          }

          ctx.clearRect(0, 0, W, H);
          ctx.drawImage(ditherCanvas, 0, 0);
          // punch out dissolved head rows (transparent → hero bg shows)
          if (frontier > regionTop) {
            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            ctx.fillRect(0, regionTop, W, frontier - regionTop);
            ctx.restore();
          }
          // glyphs
          ctx.font = '600 11px "Courier New", monospace';
          for (let i = parts.length - 1; i >= 0; i--) {
            const p = parts[i];
            p.life += dt;
            if (p.life > p.ttl) { parts.splice(i, 1); continue; }
            p.x += (p.vx * dt) / 1000;
            p.y += (p.vy * dt) / 1000;
            const t = p.life / p.ttl;
            const fade = t < 0.12 ? t / 0.12 : 1 - Math.pow((t - 0.12) / 0.88, 1.5);
            ctx.globalAlpha = Math.max(0, fade) * 0.85;
            ctx.fillStyle = "#F4F4F8";
            ctx.fillText(p.ch, p.x, p.y);
          }
          ctx.globalAlpha = 1;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      const ro = new ResizeObserver(() => { /* fit() runs each frame; nothing needed */ });
      ro.observe(canvas);

      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVis);
      };
    };

    return () => {};
  }, []);

  return (
    <div className={`relative ${className}`}>
      <canvas ref={canvasRef} className="w-full" aria-label="A marble bust dissolving into letters" role="img" />
      <p className="mt-2 text-center text-[9px] tracking-wider text-white/25">
        bust: gautier poupeau · cc by 2.5
      </p>
    </div>
  );
}