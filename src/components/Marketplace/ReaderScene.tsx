"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { DitherStatue } from "./DitherStatue";

// Lacuna centerpiece, rebuilt as a real WebGL scene:
//  · sculpture = bas-relief mesh displaced from the CC0 "La Leggitrice"
//    photograph's luminance (real geometry, lit + normal-shaded)
//  · custom GLSL: lambert light → luminance → Bayer 8×8 ordered dither → 1-bit
//  · head dissolves top-down (fragment discard + noise edge) while a GPU
//    point-sprite system emits dashes/letters from the eroding surface
//  · whole words lift off the book region as sprite typography
//  · pointer parallax + particle drift, centralized phase machine,
//    visibility pause, DPR cap, reduced-motion static frame, 2D fallback.

const SRC = "/brand/reader.jpg";
const RELIEF_W = 224; // dither/relief source resolution (logical) — compromise detail vs striping
const MAX_PARTICLES = 600;
const GLYPHS = "aeionrstm—–·.*'".split("");

const HEAD_TOP = 0.1, HEAD_BOT = 0.45;   // uv.y dissolve band — slightly wider for 224px source
const BOOK_TOP = 0.35, BOOK_BOT = 0.65;  // word-emission band

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function ReaderScene({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: "high-performance" });
    } catch {
      setFailed(true);
      return;
    }
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = typeof matchMedia === "function" && matchMedia("(max-width: 768px)").matches;
    const dprCap = Math.min(1.5, window.devicePixelRatio || 1);
    renderer.setPixelRatio(dprCap);
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    camera.position.set(0, 0, 7.3);

    const disposables: { dispose(): void }[] = [];
    let raf = 0;
    let stopped = false;

    const img = new Image();
    img.src = SRC;
    img.onload = () => {
      if (stopped) return;

      // ---------- relief geometry from photo luminance ----------
      const W = RELIEF_W;
      const H = Math.round(W * (img.height / img.width));
      const off = document.createElement("canvas");
      off.width = W; off.height = H;
      const octx = off.getContext("2d")!;
      octx.drawImage(img, 0, 0, W, H);
      const data = octx.getImageData(0, 0, W, H).data;

      // background estimate from corners
      const corners = [0, (W - 1) * 4, (H - 1) * W * 4, ((H - 1) * W + W - 1) * 4];
      let bg = 0;
      for (const c of corners) bg += 0.2126 * data[c] + 0.7152 * data[c + 1] + 0.0722 * data[c + 2];
      bg /= 4;

      const planeH = 1.8;
      const planeW = planeH * (img.width / img.height);
      const geo = new THREE.PlaneGeometry(planeW, planeH, W - 1, H - 1);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      const heights = new Float32Array(W * H);
      const disp = new Float32Array(pos.count);
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const i = (y * W + x) * 4;
          const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          const rel = lum - bg;
          // carve: subject only; radial falloff so borders sink into the void
          const nx = (x / W - 0.5), ny = (y / H - 0.5);
          const falloff = Math.max(0, 1 - Math.pow(Math.max(Math.abs(nx) * 2.15, Math.abs(ny) * 2.0), 3));
          const h = Math.max(0, Math.min(1, rel / 110)) * falloff;
          heights[y * W + x] = h;
          const vi = y * W + x;
          disp[vi] = h * 0.5;
        }
      }
      for (let vi = 0; vi < pos.count; vi++) pos.setZ(vi, disp[vi]);
      geo.computeVertexNormals();

      // emitters: subject pixels inside the head band
      const emitters: { x: number; y: number; row: number }[] = [];
      const r0 = Math.round(HEAD_TOP * H), r1 = Math.round(HEAD_BOT * H);
      for (let y = r0; y < r1; y++) {
        for (let x = 0; x < W; x += 2) {
          if (heights[y * W + x] > 0.24) emitters.push({ x, y, row: y });
        }
      }
      const rowsByY = new Map<number, typeof emitters>();
      for (const e of emitters) {
        const key = Math.round(e.row / 2) * 2;
        const arr = rowsByY.get(key) || [];
        arr.push(e);
        rowsByY.set(key, arr);
      }

      const uvToWorld = (u: number, v: number): [number, number] => [
        (u - 0.5) * planeW,
        (0.5 - v) * planeH,
      ];

      // ---------- dither shader material ----------
      const reliefUniforms = {
        uLight: { value: new THREE.Vector3(-0.55, 0.7, 0.75).normalize() },
        uDissolve: { value: reduced ? HEAD_BOT + 0.1 : HEAD_TOP },
        uHeadTop: { value: HEAD_TOP },
        uHeadBot: { value: HEAD_BOT },
        uTime: { value: 0 },
      };
      const reliefMat = new THREE.ShaderMaterial({
        uniforms: reliefUniforms,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormal;
          void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormal;
          uniform vec3 uLight;
          uniform float uDissolve;
          uniform float uHeadTop;
          uniform float uHeadBot;
          uniform float uTime;

          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

          float bayer(vec2 pix) {
            vec2 p = floor(mod(pix, 8.0));
            // Bayer 8x8 via bit-interleave approximation using recursive 2x2
            float b = 0.0;
            vec2 q = p;
            for (int i = 0; i < 3; i++) {
              vec2 f = mod(floor(q), 2.0);
              b += (mod(float(i), 2.0) < 0.5 ? f.x * 2.0 + f.y * 3.0 : f.y * 2.0 + f.x * 3.0) * pow(4.0, float(i)) / 64.0;
              q = floor(q / 2.0);
            }
            return b;
          }

          void main() {
            // dissolve: noise-edged frontier inside the head band
            if (vUv.y > uHeadTop && vUv.y < uHeadBot + 0.12) {
              float edge = (hash(floor(vUv * vec2(140.0, 190.0)) + floor(uTime * 0.7)) - 0.5) * 0.05;
              if (vUv.y > uDissolve + edge) discard;
            }

            float diff = max(dot(normalize(vNormal), normalize(uLight)), 0.0);
            float lum = 0.12 + diff * 0.95;
            lum = clamp((lum - 0.5) * 1.35 + 0.52, 0.0, 1.0);   // contrast
            // High-frequency jitter to break up Bayer grid at small sculpture scale
            float jitter = hash(vUv * vec2(67.1, 91.3) + uTime * 0.05) * 0.08;
            lum += jitter;
            float d = bayer(gl_FragCoord.xy + vec2(jitter * 16, jitter * 20));
            float bit = step(d, lum);
            if (bit < 0.5) discard;
            gl_FragColor = vec4(0.956, 0.956, 0.972, 1.0);
          }
        `,
      });
      const relief = new THREE.Mesh(geo, reliefMat);
      const group = new THREE.Group();
      group.add(relief);
      scene.add(group);
      disposables.push(geo, reliefMat);

      // ---------- glyph particle system ----------
      const atlas = document.createElement("canvas");
      atlas.width = 512; atlas.height = 128;
      const actx = atlas.getContext("2d")!;
      actx.fillStyle = "#F4F4F8";
      actx.font = '700 56px "Courier New", monospace';
      actx.textBaseline = "middle";
      actx.textAlign = "center";
      GLYPHS.forEach((g, i) => {
        actx.fillText(g, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 36);
      });
      const atlasTex = new THREE.CanvasTexture(atlas);
      atlasTex.minFilter = THREE.LinearFilter;
      atlasTex.magFilter = THREE.LinearFilter;
      disposables.push(atlasTex);

      const MAX = isMobile ? 500 : MAX_PARTICLES;
      const pPos = new Float32Array(MAX * 3);
      const pGlyph = new Float32Array(MAX);
      const pAlpha = new Float32Array(MAX);
      const pSize = new Float32Array(MAX);
      const state = new Float32Array(MAX * 6); // x,y,z,vx,vy,life
      const ttl = new Float32Array(MAX);
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      pGeo.setAttribute("aGlyph", new THREE.BufferAttribute(pGlyph, 1));
      pGeo.setAttribute("aAlpha", new THREE.BufferAttribute(pAlpha, 1));
      pGeo.setAttribute("aSize", new THREE.BufferAttribute(pSize, 1));
      const pMat = new THREE.ShaderMaterial({
        uniforms: { uAtlas: { value: atlasTex } },
        vertexShader: /* glsl */ `
          attribute float aGlyph;
          attribute float aAlpha;
          attribute float aSize;
          varying float vAlpha;
          varying float vGlyph;
          void main() {
            vAlpha = aAlpha;
            vGlyph = aGlyph;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = aSize * (170.0 / -mv.z);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uAtlas;
          varying float vAlpha;
          varying float vGlyph;
          void main() {
            if (vAlpha < 0.01) discard;
            float col = mod(vGlyph, 8.0);
            float row = floor(vGlyph / 8.0);
            vec2 uv = (vec2(col, 1.0 - row - 1.0) + vec2(gl_PointCoord.x, gl_PointCoord.y)) / vec2(8.0, 2.0);
            uv = (vec2(col, row) + vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y)) / vec2(8.0, 2.0);
            vec4 tex = texture2D(uAtlas, uv);
            if (tex.a < 0.05) discard;
            gl_FragColor = vec4(tex.rgb, vAlpha);
          }
        `,
        transparent: true,
        depthWrite: false,
      });
      const points = new THREE.Points(pGeo, pMat);
      scene.add(points);
      disposables.push(pGeo, pMat);
      let alive = 0;

      const emit = (wx: number, wy: number, wz: number, word: boolean) => {
        if (alive >= MAX) return;
        const i = alive++;
        pPos[i * 3] = wx; pPos[i * 3 + 1] = wy; pPos[i * 3 + 2] = wz;
        state[i * 6] = wx; state[i * 6 + 1] = wy; state[i * 6 + 2] = wz;
        state[i * 6 + 3] = (Math.random() - 0.5) * (word ? 0.12 : 0.3);
        state[i * 6 + 4] = word ? 0.22 + Math.random() * 0.3 : 0.5 + Math.random() * 0.7;
        state[i * 6 + 5] = 0;
        ttl[i] = word ? 2600 + Math.random() * 1600 : 1500 + Math.random() * 1300;
        pGlyph[i] = word ? 0 : Math.floor(Math.random() * GLYPHS.length);
        pSize[i] = word ? 26 + Math.random() * 12 : 14 + Math.random() * 12;
        pAlpha[i] = 0;
      };

      // ---------- word sprites (lift off the book) ----------
      const WORDS = ["once", "upon", "the", "story", "word", "page", "line", "and", "tale", "of"];
      const wordTextures: THREE.CanvasTexture[] = WORDS.map((w) => {
        const c = document.createElement("canvas");
        c.width = 256; c.height = 64;
        const wc = c.getContext("2d")!;
        wc.font = '400 30px "Courier New", monospace';
        wc.fillStyle = "#F4F4F8";
        wc.textBaseline = "middle";
        wc.textAlign = "center";
        wc.fillText(w, 128, 34);
        const t = new THREE.CanvasTexture(c);
        disposables.push(t);
        return t;
      });
      const wordPool: { sprite: THREE.Sprite; life: number; ttl: number; vy: number; active: boolean }[] = [];
      for (let i = 0; i < 10; i++) {
        const m = new THREE.SpriteMaterial({ map: wordTextures[i % wordTextures.length], transparent: true, opacity: 0, depthWrite: false });
        const s = new THREE.Sprite(m);
        s.scale.set(0.9, 0.225, 1);
        s.visible = false;
        scene.add(s);
        wordPool.push({ sprite: s, life: 0, ttl: 0, vy: 0, active: false });
        disposables.push(m);
      }
      let wordCursor = 0;
      const spawnWord = () => {
        const w = wordPool[wordCursor % wordPool.length];
        wordCursor++;
        const u = 0.28 + Math.random() * 0.44;
        const v = BOOK_TOP + Math.random() * (BOOK_BOT - BOOK_TOP);
        const [x, y] = uvToWorld(u, v);
        w.sprite.position.set(x, y, 0.25);
        w.sprite.visible = true;
        w.life = 0;
        w.ttl = 2800 + Math.random() * 1600;
        w.vy = 0.16 + Math.random() * 0.14;
        w.active = true;
        (w.sprite.material as THREE.SpriteMaterial).map = wordTextures[Math.floor(Math.random() * wordTextures.length)];
      };

      // ---------- phase machine ----------
      let phase: "rest" | "dissolve" | "hold" | "restore" = reduced ? "rest" : "rest";
      let phaseT = 0;
      if (reduced) { reliefUniforms.uDissolve.value = HEAD_BOT + 0.1; }
      let last = performance.now();
      let hidden = false;
      const onVis = () => { hidden = document.hidden; };
      document.addEventListener("visibilitychange", onVis);

      // pointer
      let mx = 0, my = 0, tx = 0, ty = 0;
      const onPointer = (e: PointerEvent) => {
        const rect = host.getBoundingClientRect();
        tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      };
      host.addEventListener("pointermove", onPointer);

      // resize
      const resize = () => {
        const w = host.clientWidth || 1;
        const h = host.clientHeight || 1;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(host);

      const fitHeight = () => {
        const vFov = (camera.fov * Math.PI) / 180;
        const visH = 2 * Math.tan(vFov / 2) * camera.position.z;
        const s = visH / (planeH * 1.06);
        group.scale.setScalar(s);
      };
      fitHeight();

      const uvToWorldNow = (u: number, v: number): [number, number] => [
        (u - 0.5) * planeW,
        (0.5 - v) * planeH,
      ];

      let wordTimer = 0;
      const tick = (now: number) => {
        if (stopped) return;
        raf = requestAnimationFrame(tick);
        const dt = Math.min(50, now - last); last = now;
        if (hidden) return;

        phaseT += dt;
        const pxPerMs = (HEAD_BOT - HEAD_TOP) / 10000;

        if (!reduced) {
          if (phase === "rest" && phaseT > 2400) { phase = "dissolve"; phaseT = 0; }
          else if (phase === "dissolve") {
            reliefUniforms.uDissolve.value = Math.min(HEAD_BOT, HEAD_TOP + phaseT * pxPerMs);
            const budget = Math.max(1, Math.round(dt * 0.06));
            for (let i = 0; i < budget; i++) {
              const rowY = Math.round((reliefUniforms.uDissolve.value - Math.random() * 0.03) * H);
              const arr = rowsByY.get(Math.round(rowY / 2) * 2);
              if (arr && arr.length) {
                const e = arr[Math.floor(Math.random() * arr.length)];
                const [x, y] = uvToWorldNow(e.x / W, e.y / H);
                emit(x, y, disp[e.y * W + e.x] * 0.5 + 0.02, false);
              }
            }
            if (reliefUniforms.uDissolve.value >= HEAD_BOT) { phase = "hold"; phaseT = 0; }
          } else if (phase === "hold" && phaseT > 2000) { phase = "restore"; phaseT = 0; }
          else if (phase === "restore") {
            reliefUniforms.uDissolve.value = Math.max(HEAD_TOP, HEAD_BOT - (phaseT / 2400) * (HEAD_BOT - HEAD_TOP));
            if (reliefUniforms.uDissolve.value <= HEAD_TOP) { phase = "rest"; phaseT = 0; }
          }

          if (phase !== "rest") {
            wordTimer += dt;
            if (wordTimer > 350) { wordTimer = 0; spawnWord(); }
          }
        }

        // pointer parallax
        mx += (tx - mx) * 0.06;
        my += (ty - my) * 0.06;
        group.rotation.y = mx * 0.14;
        group.rotation.x = -my * 0.1;
        reliefUniforms.uTime.value = now / 1000;

        // particles
        for (let i = 0; i < alive; i++) {
          state[i * 6 + 5] += dt;
          if (state[i * 6 + 5] > ttl[i]) {
            alive--;
            if (i !== alive) {
              // swap-remove
              for (let k = 0; k < 6; k++) state[i * 6 + k] = state[alive * 6 + k];
              ttl[i] = ttl[alive];
              pGlyph[i] = pGlyph[alive];
              pSize[i] = pSize[alive];
            }
            i--; continue;
          }
          state[i * 6] += (state[i * 6 + 3] * dt) / 1000;
          state[i * 6 + 1] += (state[i * 6 + 4] * dt) / 1000;
          const t = state[i * 6 + 5] / ttl[i];
          pAlpha[i] = t < 0.12 ? t / 0.12 : 1 - Math.pow((t - 0.12) / 0.88, 1.5);
          pAlpha[i] *= 0.9;
          pPos[i * 3] = state[i * 6];
          pPos[i * 3 + 1] = state[i * 6 + 1];
          pPos[i * 3 + 2] = state[i * 6 + 2];
        }
        if (alive === 0 && pGeo.drawRange.count !== 0) { /* noop */ }
        pGeo.setDrawRange(0, alive);
        (pGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        (pGeo.attributes.aAlpha as THREE.BufferAttribute).needsUpdate = true;
        (pGeo.attributes.aGlyph as THREE.BufferAttribute).needsUpdate = true;
        (pGeo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;

        // words
        for (const w of wordPool) {
          if (!w.active) continue;
          w.life += dt;
          if (w.life > w.ttl) { w.active = false; w.sprite.visible = false; continue; }
          w.sprite.position.y += (w.vy * dt) / 1000;
          const t = w.life / w.ttl;
          (w.sprite.material as THREE.SpriteMaterial).opacity = t < 0.15 ? t / 0.15 : 1 - Math.pow((t - 0.15) / 0.85, 1.4);
        }

        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(tick);

      return () => {
        stopped = true;
        cancelAnimationFrame(raf);
        ro.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        host.removeEventListener("pointermove", onPointer);
        for (const d of disposables) d.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    };

    return () => { stopped = true; };
  }, []);

  if (failed) return <DitherStatue className={className} />;

  return (
    <div ref={hostRef} className={`relative w-full ${className}`} style={{ minHeight: 340 }} aria-label="A marble reader dissolving into letters while words lift off her book" role="img" />
  );
}