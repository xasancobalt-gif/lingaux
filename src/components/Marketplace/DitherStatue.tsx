"use client";

import { useEffect, useRef } from "react";

// A marble reader rendered in 1-bit Bayer dither. Two living zones:
//   · head — dissolves top-down into dashes and Courier letters
//   · book — whole words lift off the open pages and fade
// The Lacuna mechanic, rebuilt with plain canvas (no WebGL).
// Image: Pietro Magni, "The Reading Girl (La Leggitrice)", 1861 — CC0 (NGA).
const SRC = "/brand/reader.jpg";
const HEAD_GLYPHS = "aeionrstm—–-".split("");
const BOOK_WORDS = ["once", "upon", "the", "a", "and", "story", "word", "page", "tale", "line", "of", "in"];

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
      // --- 1-bit dither pass (Bayer 8x8) ---
      const W = 400;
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
      const dot = new Uint8Array(W * H);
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

      // --- zones (fractions of image height; tuned for La Leggitrice) ---
      const headTop = Math.round(H * 0.03);
      const headBottom = Math.round(H * 0.30);
      const bookTop = Math.round(H * 0.38);
      const bookBottom = Math.round(H * 0.56);

      interface P { x: number; y: number; vx: number; vy: number; life: number; ttl: number; text: string; size: number; word: boolean; }
      const parts: P[] = [];

      let raf = 0;
      let frontier = reduced ? headBottom : headTop;
      let phase: "rest" | "dissolve" | "hold" | "restore" = "rest";
      let phaseT = 0;
      let bookSpawned = 0;
      let last = performance.now();
      let hidden = false;
      const onVis = () => { hidden = document.hidden; };
      document.addEventListener("visibilitychange", onVis);

      const spawnGlyph = (row: number) => {
        if (parts.length > 130 || row < 0 || row >= H) return;
        for (let tries = 0; tries < 8; tries++) {
          const x = Math.floor(Math.random() * W);
          if (dot[row * W + x]) {
            parts.push({
              x, y: row,
              vx: (Math.random() - 0.5) * 14,
              vy: -(28 + Math.random() * 42),
              life: 0, ttl: 1700 + Math.random() * 1400,
              text: HEAD_GLYPHS[Math.floor(Math.random() * HEAD_GLYPHS.length)],
              size: 8 + Math.random() * 8, word: false,
            });
            return;
          }
        }
      };
      const spawnWord = () => {
        if (parts.length > 130) return;
        for (let tries = 0; tries < 10; tries++) {
          const x = Math.floor(Math.random() * W);
          const y = Math.floor(bookTop + Math.random() * (bookBottom - bookTop));
          if (dot[y * W + x]) {
            parts.push({
              x, y,
              vx: (Math.random() - 0.5) * 6,
              vy: -(14 + Math.random() * 20),
              life: 0, ttl: 2600 + Math.random() * 1800,
              text: BOOK_WORDS[Math.floor(Math.random() * BOOK_WORDS.length)],
              size: 9 + Math.random() * 6, word: true,
            });
            return;
          }
        }
      };

      const fit = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.width * dpr * (H / W)));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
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
          const pxPerMs = (headBottom - headTop) / 14000;

          if (phase === "rest" && phaseT > 2400) { phase = "dissolve"; phaseT = 0; }
          else if (phase === "dissolve") {
            frontier = Math.min(headBottom, headTop + phaseT * pxPerMs);
            const rows = Math.max(1, Math.round((pxPerMs * dt) / 2));
            for (let r = 0; r < rows; r++) spawnGlyph(Math.round(frontier - Math.random() * 6));
            if (frontier >= headBottom) { phase = "hold"; phaseT = 0; }
          } else if (phase === "hold" && phaseT > 2000) { phase = "restore"; phaseT = 0; }
          else if (phase === "restore") {
            frontier = Math.max(headTop, headBottom - (phaseT / 2400) * (headBottom - headTop));
            if (frontier <= headTop) { phase = "rest"; phaseT = 0; parts.length = 0; }
          }

          // words lift off the book throughout the active phases
          if (phase !== "rest") {
            bookSpawned += dt;
            if (bookSpawned > 620) { bookSpawned = 0; spawnWord(); }
          }

          ctx.clearRect(0, 0, W, H);
          ctx.drawImage(ditherCanvas, 0, 0);
          if (frontier > headTop) {
            ctx.save();
            ctx.globalCompositeOperation = "destination-out";
            ctx.fillRect(0, headTop, W, frontier - headTop);
            ctx.restore();
          }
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
            ctx.font = p.word
              ? `400 ${p.size}px "Courier New", monospace`
              : `600 ${p.size}px "Courier New", monospace`;
            ctx.fillText(p.text, p.x, p.y);
          }
          ctx.globalAlpha = 1;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => {
        cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", onVis);
      };
    };

    return () => {};
  }, []);

  return <canvas ref={canvasRef} className={`w-full ${className}`} aria-label="A marble reader whose head dissolves into letters while words lift off her book" role="img" />;
}