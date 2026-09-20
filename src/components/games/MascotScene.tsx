// LINGAUX Games — canvas component wrapping the software 3D engine + mascot.
"use client";
import { useEffect, useRef } from "react";
import { useGameVersion, getState, registerScene } from "@/components/games/store";
import { animateGems, addGems, aniM, makeScene, BUILDS, tagBases, poseState, buildRing } from "@/lib/gamesEngine";
import type { Mascot } from "@/lib/gameData";

export default function MascotScene({
  role, gems = true, tilt = 0.2, camZ = 9, zoom = 560, className = "",
}: {
  role: "home" | "mini";
  gems?: boolean;
  tilt?: number;
  camZ?: number;
  zoom?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lookRef = useRef(0);
  useGameVersion();

  const kind: Mascot = getState().settings.mascot || "owl";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const sc = makeScene(canvas, { tilt, camZ, zoom });
    sc.clear();
    sc.add(buildRing(0, 3, 0, 40), { x: 0, y: .01, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, [35, 46, 70]);
    sc.add(buildRing(2.55, 2.7, .03, 40), { x: 0, y: .02, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, [99, 102, 241]);
    BUILDS[kind](sc);
    tagBases(sc);
    if (gems) addGems(sc);
    registerScene(role, sc);

    const onPointer = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      lookRef.current = ((e.clientX - r.left) / r.width - .5) * 2;
    };
    const onLeave = () => { lookRef.current = 0; };
    canvas.addEventListener("pointermove", onPointer);
    canvas.addEventListener("pointerleave", onLeave);

    let raf = 0;
    const t0 = performance.now();
    const loop = (ts: number) => {
      const t = (ts - t0) / 1000;
      poseState([sc]);
      sc.ry += sc.celebrating > performance.now() ? 0.05 : 0.006;
      if (gems) animateGems(sc, t);
      if (sc.P) aniM(sc, t, lookRef.current);
      sc.draw(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", onPointer);
      canvas.removeEventListener("pointerleave", onLeave);
      registerScene(role, null);
    };
  }, [kind, role, gems, tilt, camZ, zoom]);

  return <canvas ref={canvasRef} className={className} />;
}