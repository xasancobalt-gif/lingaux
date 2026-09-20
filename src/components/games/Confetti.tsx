// LINGAUX Games — confetti overlay (listens for the wp-confetti window event).
"use client";
import { useEffect, useRef } from "react";

export default function Confetti() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const run = () => {
      const c = ref.current;
      if (!c) return;
      c.width = window.innerWidth;
      c.height = window.innerHeight;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const P = Array.from({ length: 150 }, () => ({
        x: Math.random() * c.width, y: -20 - Math.random() * 120, r: 4 + Math.random() * 6,
        dx: (Math.random() - .5) * 2.4, dy: 2 + Math.random() * 3.5,
        rot: Math.random() * 6.28, vr: (Math.random() - .5) * .25,
        col: `hsl(${Math.random() * 360},90%,60%)`, s: Math.random() > .5,
      }));
      let f = 0;
      const anim = () => {
        f++;
        ctx.clearRect(0, 0, c.width, c.height);
        for (const p of P) {
          p.x += p.dx; p.y += p.dy; p.rot += p.vr;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col;
          if (p.s) { ctx.beginPath(); ctx.arc(0, 0, p.r / 2, 0, 6.28); }
          else { ctx.beginPath(); ctx.rect(-p.r / 2, -p.r / 3, p.r, p.r * .66); }
          ctx.fill(); ctx.restore();
        }
        if (f < 250) requestAnimationFrame(anim);
        else { ctx.clearRect(0, 0, c.width, c.height); }
      };
      anim();
    };
    window.addEventListener("wp-confetti", run);
    return () => window.removeEventListener("wp-confetti", run);
  }, []);

  return <canvas ref={ref} className="fixed inset-0 pointer-events-none z-[99]" />;
}