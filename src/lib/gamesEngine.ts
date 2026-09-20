// LINGAUX Games — dependency-free software 3D engine + mascots.
// Ported verbatim from the WordPlay standalone module (english-learning-games/index.html).

export interface V3 { x: number; y: number; z: number }
export type Col = [number, number, number];
export interface Face { i: number[]; n: number[] }
export interface Mesh { v: number[][]; f: Face[] }

export function norm(v: V3): V3 {
  const l = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / l, y: v.y / l, z: v.z / l };
}

export function applyRot(v: V3, rx: number, ry: number, rz: number): V3 {
  let x = v.x, y = v.y, z = v.z, c: number, s: number;
  if (rx) { c = Math.cos(rx); s = Math.sin(rx); const y2 = y * c - z * s, z2 = y * s + z * c; y = y2; z = z2; }
  if (ry) { c = Math.cos(ry); s = Math.sin(ry); const x2 = x * c + z * s, z3 = -x * s + z * c; x = x2; z = z3; }
  if (rz) { c = Math.cos(rz); s = Math.sin(rz); const x3 = x * c - y * s, y3 = x * s + y * c; x = x3; y = y3; }
  return { x, y, z };
}

export function buildCube(w: number, h: number, d: number): Mesh {
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const v = [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz], [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]];
  return { v, f: [
    { i: [1, 2, 6, 5], n: [1, 0, 0] }, { i: [3, 0, 4, 7], n: [-1, 0, 0] },
    { i: [5, 6, 7, 4], n: [0, 0, 1] }, { i: [0, 1, 2, 3], n: [0, 0, -1] },
    { i: [2, 3, 7, 6], n: [0, 1, 0] }, { i: [0, 4, 5, 1], n: [0, -1, 0] }
  ] };
}

export function buildSphere(r: number, seg: number): Mesh {
  const v: number[][] = [], f: Face[] = [];
  for (let p = 0; p <= seg; p++) {
    for (let a = 0; a <= seg; a++) {
      v.push([r * Math.sin(Math.PI * p / seg) * Math.cos(2 * Math.PI * a / seg),
              r * Math.cos(Math.PI * p / seg),
              r * Math.sin(Math.PI * p / seg) * Math.sin(2 * Math.PI * a / seg)]);
    }
  }
  const idx = (p: number, a: number) => p * (seg + 1) + ((a + seg) % seg);
  for (let p = 0; p < seg; p++) for (let a = 0; a < seg; a++) {
    f.push({ i: [idx(p, a), idx(p, a + 1), idx(p + 1, a + 1), idx(p + 1, a)], n: [0, 0, 0] });
  }
  return { v, f };
}

export function buildRing(r0: number, r1: number, y: number, n: number): Mesh {
  const v: number[][] = [], f: Face[] = [];
  for (let a = 0; a < n; a++) {
    const t0 = 2 * Math.PI * a / n, t1 = 2 * Math.PI * (a + 1) / n;
    v.push([r0 * Math.cos(t0), y, r0 * Math.sin(t0)], [r1 * Math.cos(t0), y, r1 * Math.sin(t0)],
           [r1 * Math.cos(t1), y, r1 * Math.sin(t1)], [r0 * Math.cos(t1), y, r0 * Math.sin(t1)]);
    const b = v.length - 4;
    f.push({ i: [b, b + 1, b + 2, b + 3], n: [0, 1, 0] });
  }
  return { v, f };
}

export const LIGHT: V3 = norm({ x: -0.45, y: 0.8, z: 0.55 });

export function shadeC(col: Col, nx: number, ny: number, nz: number): string {
  const b = 0.55 + 0.45 * Math.max(0, nx * LIGHT.x + ny * LIGHT.y + nz * LIGHT.z);
  return `rgb(${Math.round(col[0] * b)},${Math.round(col[1] * b)},${Math.round(col[2] * b)})`;
}

export interface ScenePart {
  mesh: Mesh; pos: V3; rot: V3; scale: V3; col: Col; emit: boolean;
  pivot: V3 | null; vis: boolean; bas?: { pos: V3; rot: V3; scale: V3 };
}

export interface Scene {
  cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  W: number; H: number; ry: number; tilt: number; camZ: number; zoom: number;
  parts: ScenePart[]; gems: ScenePart[]; celebrating: number; P?: Record<string, ScenePart>;
  add(mesh: Mesh, pos?: V3, rot?: V3, scale?: V3, col?: Col, emit?: boolean): ScenePart;
  clear(): void;
  burst(n?: number): void;
  draw(t: number): void;
}

export function makeScene(canvas: HTMLCanvasElement, opt?: { tilt?: number; camZ?: number; zoom?: number }): Scene {
  const ctx = canvas.getContext("2d")!;
  const sc: Scene = {
    cv: canvas, ctx, W: canvas.width, H: canvas.height,
    ry: 0.5, tilt: opt?.tilt != null ? opt.tilt : 0.18,
    camZ: opt?.camZ != null ? opt.camZ : 9, zoom: opt?.zoom != null ? opt.zoom : 560,
    parts: [], gems: [], celebrating: 0,
    add(mesh, pos, rot, scale, col, emit) {
      const p: ScenePart = { mesh, pos: pos || { x: 0, y: 0, z: 0 }, rot: rot || { x: 0, y: 0, z: 0 },
        scale: scale || { x: 1, y: 1, z: 1 }, col: col || [150, 150, 170], emit: !!emit, pivot: null, vis: true };
      this.parts.push(p);
      return p;
    },
    clear() { this.parts = []; this.gems = []; },
    burst(n) {
      n = n || 24;
      const c = this.ctx, cx = this.W / 2, cy = this.H * 0.4;
      const dots: { x: number; y: number; vx: number; vy: number; r: number; col: string; life: number }[] = [];
      for (let i = 0; i < n; i++) {
        const th = Math.random() * 6.283;
        dots.push({ x: cx, y: cy, vx: Math.cos(th) * (1 + Math.random() * 2.4), vy: Math.sin(th) * (1 + Math.random() * 2.4) - 1,
          r: 3 + Math.random() * 5, col: `hsl(${Math.random() * 360},90%,65%)`, life: 1 });
      }
      const tick = () => {
        let alive = false;
        for (const d of dots) {
          if (d.life <= 0) continue; alive = true;
          d.life -= .05; d.x += d.vx * 2.2; d.y += d.vy * 2.2; d.vy += .14;
          c.globalAlpha = Math.max(0, d.life); c.fillStyle = d.col;
          c.beginPath(); c.arc(d.x, d.y, d.r, 0, 6.283); c.fill();
        }
        c.globalAlpha = 1;
        if (alive) requestAnimationFrame(tick);
      };
      tick();
    },
    draw(_t: number) {
      void _t;
      const c = this.ctx, gx = this.W / 2, gy = this.H / 2;
      c.clearRect(0, 0, this.W, this.H);
      c.fillStyle = "rgba(10,14,44,.9)";
      c.fillRect(0, 0, this.W, this.H);
      const polys: { pts: { x: number; y: number }[]; d: number; col: string }[] = [];
      const emis: { pts: { x: number; y: number }[]; d: number; col: string }[] = [];
      for (const p of this.parts) {
        if (!p.vis) continue;
        const L = p.mesh.v.length, wv: { sx: number; sy: number; depth: number; rv: V3 }[] = new Array(L);
        for (let i = 0; i < L; i++) {
          let x = p.mesh.v[i][0] * p.scale.x, y = p.mesh.v[i][1] * p.scale.y, z = p.mesh.v[i][2] * p.scale.z;
          if (p.pivot) { x -= p.pivot.x; y -= p.pivot.y; z -= p.pivot.z; }
          let rv = applyRot({ x, y, z }, p.rot.x, p.rot.y, p.rot.z);
          if (p.pivot) { rv.x += p.pivot.x; rv.y += p.pivot.y; rv.z += p.pivot.z; }
          rv.x += p.pos.x; rv.y += p.pos.y; rv.z += p.pos.z;
          rv = applyRot(rv, this.tilt, this.ry, 0);
          const depth = this.camZ - rv.z;
          wv[i] = { sx: gx + rv.x * this.zoom / depth, sy: gy - rv.y * this.zoom / depth, depth, rv };
        }
        for (const f of p.mesh.f) {
          const a = wv[f.i[0]], b = wv[f.i[1]], c2 = wv[f.i[2]];
          let nx = (b.rv.y - a.rv.y) * (c2.rv.z - a.rv.z) - (b.rv.z - a.rv.z) * (c2.rv.y - a.rv.y);
          let ny = (b.rv.z - a.rv.z) * (c2.rv.x - a.rv.x) - (b.rv.x - a.rv.x) * (c2.rv.z - a.rv.z);
          let nz = (b.rv.x - a.rv.x) * (c2.rv.y - a.rv.y) - (b.rv.y - a.rv.y) * (c2.rv.x - a.rv.x);
          const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
          const avgD = (a.depth + b.depth + c2.depth) / 3;
          const col = p.emit ? `rgb(${p.col[0]},${p.col[1]},${p.col[2]})` : shadeC(p.col, nx, ny, nz);
          const d4 = wv[f.i[3]];
          const poly = { pts: [
            { x: a.sx, y: a.sy }, { x: b.sx, y: b.sy }, { x: c2.sx, y: c2.sy },
            d4 ? { x: d4.sx, y: d4.sy } : { x: a.sx, y: a.sy }
          ], d: avgD, col };
          (p.emit ? emis : polys).push(poly);
        }
      }
      polys.sort((A, B) => B.d - A.d);
      emis.sort((A, B) => B.d - A.d);
      const dp = (q: { pts: { x: number; y: number }[]; col: string }) => {
        c.beginPath();
        c.moveTo(q.pts[0].x, q.pts[0].y);
        for (let i = 1; i < q.pts.length; i++) c.lineTo(q.pts[i].x, q.pts[i].y);
        c.closePath(); c.fillStyle = q.col; c.fill();
      };
      for (const q of polys) dp(q);
      for (const q of emis) dp(q);
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = .25;
      c.fillStyle = "#6366f1";
      c.beginPath(); c.ellipse(gx, gy + this.H * 0.42, this.W * 0.22, this.W * 0.05, 0, 0, 6.283); c.fill();
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
  };
  return sc;
}

/* ============ MASCOTS — skeletons with pivots ============ */
export function tagBases(sc: Scene) {
  for (const p of sc.parts) p.bas = { pos: { ...p.pos }, rot: { ...p.rot }, scale: { ...p.scale } };
}

export function buildOwl(sc: Scene) {
  const B: Record<string, Col> = { body: [150, 107, 60], belly: [252, 211, 150], head: [124, 74, 33], eye: [245, 245, 240], pupil: [20, 20, 25], beak: [245, 158, 11] };
  sc.P = {
    torso: sc.add(buildCube(1.05, 1.35, 0.8), { x: 0, y: .88, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.body),
    belly: sc.add(buildSphere(.32, 12), { x: 0, y: .95, z: .42 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1.25, z: 1 }, B.belly),
    head: sc.add(buildSphere(.5, 14), { x: 0, y: 1.95, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1.05, y: 1.05, z: 1.05 }, B.head),
    earL: sc.add(buildCube(.16, .3, .16), { x: -.36, y: 2.42, z: 0 }, { x: .3, y: 0, z: -.5 }, { x: 1, y: 1, z: 1 }, B.head),
    earR: sc.add(buildCube(.16, .3, .16), { x: .36, y: 2.42, z: 0 }, { x: .3, y: 0, z: .5 }, { x: 1, y: 1, z: 1 }, B.head),
    eyeL: sc.add(buildSphere(.15, 10), { x: -.19, y: 2.02, z: .46 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.eye),
    eyeR: sc.add(buildSphere(.15, 10), { x: .19, y: 2.02, z: .46 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.eye),
    pupL: sc.add(buildSphere(.07, 8), { x: -.19, y: 2.02, z: .6 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.pupil),
    pupR: sc.add(buildSphere(.07, 8), { x: .19, y: 2.02, z: .6 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.pupil),
    beak: sc.add(buildCube(.26, .14, .2), { x: 0, y: 1.86, z: .5 }, { x: .15, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.beak),
    armL: sc.add(buildCube(.24, .8, .24), { x: -.72, y: 1.5, z: 0 }, { x: 0, y: 0, z: .1 }, { x: 1, y: 1, z: 1 }, B.body),
    armR: sc.add(buildCube(.24, .8, .24), { x: .72, y: 1.5, z: 0 }, { x: 0, y: 0, z: -.1 }, { x: 1, y: 1, z: 1 }, B.body),
    legL: sc.add(buildCube(.3, .55, .32), { x: -.3, y: .28, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.body),
    legR: sc.add(buildCube(.3, .55, .32), { x: .3, y: .28, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.body)
  };
  sc.P.armL.pivot = { x: 0, y: .4, z: 0 }; sc.P.armR.pivot = { x: 0, y: .4, z: 0 };
  sc.P.legL.pivot = { x: 0, y: .27, z: 0 }; sc.P.legR.pivot = { x: 0, y: .27, z: 0 };
  sc.P.earL.pivot = { x: 0, y: -.15, z: 0 }; sc.P.earR.pivot = { x: 0, y: -.15, z: 0 };
}

export function buildRobot(sc: Scene) {
  const B: Record<string, Col> = { body: [100, 116, 139], panel: [148, 163, 184], head: [55, 70, 90], visor: [15, 23, 42],
    eye: [34, 211, 238], tip: [251, 191, 36], limb: [60, 74, 94] };
  sc.P = {
    torso: sc.add(buildCube(1.0, 1.3, 0.75), { x: 0, y: .88, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.body),
    panel: sc.add(buildCube(.62, .55, .14), { x: 0, y: 1.0, z: .4 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.panel),
    chest: sc.add(buildCube(.2, .2, .06), { x: 0, y: 1.05, z: .5 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.tip),
    head: sc.add(buildCube(.72, .62, .7), { x: 0, y: 2.0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.head),
    visor: sc.add(buildCube(.5, .16, .06), { x: 0, y: 2.06, z: .38 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.visor),
    eyeL: sc.add(buildCube(.09, .09, .06), { x: -.13, y: 2.08, z: .42 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.eye),
    eyeR: sc.add(buildCube(.09, .09, .06), { x: .13, y: 2.08, z: .42 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.eye),
    ant: sc.add(buildCube(.06, .42, .06), { x: 0, y: 2.62, z: 0 }, { x: .2, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.limb),
    tip: sc.add(buildSphere(.09, 8), { x: 0, y: 2.72, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.tip),
    armL: sc.add(buildCube(.26, .8, .26), { x: -.66, y: 1.45, z: 0 }, { x: 0, y: 0, z: .1 }, { x: 1, y: 1, z: 1 }, B.limb),
    armR: sc.add(buildCube(.26, .8, .26), { x: .66, y: 1.45, z: 0 }, { x: 0, y: 0, z: -.1 }, { x: 1, y: 1, z: 1 }, B.limb),
    legL: sc.add(buildCube(.3, .6, .34), { x: -.28, y: .3, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.limb),
    legR: sc.add(buildCube(.3, .6, .34), { x: .28, y: .3, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.limb)
  };
  sc.P.armL.pivot = { x: 0, y: .4, z: 0 }; sc.P.armR.pivot = { x: 0, y: .4, z: 0 };
  sc.P.legL.pivot = { x: 0, y: .3, z: 0 }; sc.P.legR.pivot = { x: 0, y: .3, z: 0 };
  sc.P.ant.pivot = { x: 0, y: .21, z: 0 };
}

export function buildDragon(sc: Scene) {
  const B: Record<string, Col> = { body: [22, 150, 74], belly: [187, 247, 208], head: [21, 128, 61], snout: [22, 150, 74],
    horn: [249, 115, 22], eye: [253, 224, 71], wing: [34, 197, 94] };
  sc.P = {
    torso: sc.add(buildCube(1.05, 1.3, 0.8), { x: 0, y: .9, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.body),
    belly: sc.add(buildSphere(.3, 12), { x: 0, y: .95, z: .42 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1.2, z: 1 }, B.belly),
    head: sc.add(buildCube(.62, .52, .6), { x: 0, y: 2.0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.head),
    snout: sc.add(buildCube(.34, .22, .36), { x: 0, y: 1.86, z: .45 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.snout),
    eyeL: sc.add(buildCube(.09, .09, .05), { x: -.16, y: 2.12, z: .33 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.eye),
    eyeR: sc.add(buildCube(.09, .09, .05), { x: .16, y: 2.12, z: .33 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.eye),
    hornL: sc.add(buildCube(.14, .3, .14), { x: -.28, y: 2.45, z: 0 }, { x: .7, y: 0, z: -.4 }, { x: 1, y: 1, z: 1 }, B.horn),
    hornR: sc.add(buildCube(.14, .3, .14), { x: .28, y: 2.45, z: 0 }, { x: .7, y: 0, z: .4 }, { x: 1, y: 1, z: 1 }, B.horn),
    wingL: sc.add(buildCube(.16, .9, .66), { x: -.85, y: 1.3, z: 0 }, { x: 0, y: 0, z: .4 }, { x: 1, y: 1, z: 1 }, B.wing),
    wingR: sc.add(buildCube(.16, .9, .66), { x: .85, y: 1.3, z: 0 }, { x: 0, y: 0, z: -.4 }, { x: 1, y: 1, z: 1 }, B.wing),
    armL: sc.add(buildCube(.24, .7, .24), { x: -.66, y: 1.45, z: 0 }, { x: 0, y: 0, z: .1 }, { x: 1, y: 1, z: 1 }, B.body),
    armR: sc.add(buildCube(.24, .7, .24), { x: .66, y: 1.45, z: 0 }, { x: 0, y: 0, z: -.1 }, { x: 1, y: 1, z: 1 }, B.body),
    legL: sc.add(buildCube(.3, .55, .34), { x: -.3, y: .28, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.body),
    legR: sc.add(buildCube(.3, .55, .34), { x: .3, y: .28, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.body),
    tail: sc.add(buildCube(.3, .3, .9), { x: 0, y: .75, z: -.75 }, { x: .3, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, B.body)
  };
  sc.P.armL.pivot = { x: 0, y: .35, z: 0 }; sc.P.armR.pivot = { x: 0, y: .35, z: 0 };
  sc.P.legL.pivot = { x: 0, y: .27, z: 0 }; sc.P.legR.pivot = { x: 0, y: .27, z: 0 };
  sc.P.wingL.pivot = { x: 0, y: .45, z: 0 }; sc.P.wingR.pivot = { x: 0, y: .45, z: 0 };
  sc.P.tail.pivot = { x: 0, y: 0, z: .45 };
}

export const BUILDS: Record<string, (sc: Scene) => void> = { owl: buildOwl, robot: buildRobot, dragon: buildDragon };

/* ---------- pose state machine ---------- */
export interface Pose { y: number; armL: number; armR: number; legL: number; legR: number; tilt: number; look: number; squish: number; spin: number }
export const POSE_IDLE: Pose = { y: 0, armL: .1, armR: -.1, legL: 0, legR: 0, tilt: .04, look: 0, squish: 1, spin: 0 };
export const POSES: Record<string, Pose> = {
  happy: { y: .28, armL: -1.9, armR: 1.9, legL: .3, legR: -.3, tilt: .14, look: 0, squish: 1.12, spin: 0 },
  sad: { y: -.12, armL: .5, armR: -.5, legL: 0, legR: 0, tilt: .32, look: 0, squish: .9, spin: 0 },
  think: { y: 0, armL: -.55, armR: -.1, legL: 0, legR: 0, tilt: .26, look: 0, squish: 1, spin: 0 },
  celebrate: { y: .5, armL: -2.4, armR: 2.4, legL: .5, legR: -.5, tilt: .12, look: 0, squish: 1.18, spin: 0 }
};
let poseCur: Pose = { ...POSE_IDLE };
let poseName = "idle", poseUntil = -1;

export function lerpPose(a: Pose, b: Pose, k: number): Pose {
  const o: Pose = { ...a };
  (Object.keys(a) as (keyof Pose)[]).forEach((kk) => {
    o[kk] = typeof a[kk] === "number" && typeof (b as unknown as Record<string, unknown>)[kk] === "number"
      ? a[kk] + (((b as unknown as Record<string, number>)[kk] || 0 - a[kk]) * k) : a[kk];
  });
  return o;
}

export function masSet(name: string, dur?: number) {
  poseName = name;
  poseUntil = performance.now() + (dur || 900);
}
export function masThink() { masSet("think", 1500); }
export function masHappy(sc?: Scene) { masSet("happy", 950); if (sc) sc.burst(16); }
export function masSad() { masSet("sad", 1200); }
export function masCelebrate() { masSet("celebrate", 2600); }

export function poseState(scels: Scene[]) {
  const now = performance.now();
  let tgt = POSE_IDLE;
  if (poseUntil >= 0) {
    if (now >= poseUntil) { poseUntil = -1; poseName = "idle"; }
    else tgt = POSES[poseName];
  }
  const k = poseUntil >= 0 ? 0.2 : 0.06;
  poseCur = lerpPose(poseCur, tgt, k);
  const scel = (poseName === "celebrate" && poseUntil >= 0) ? poseUntil : 0;
  for (const sc of scels) sc.celebrating = scel;
}

/* ---------- animate mascot parts ---------- */
export function aniM(sc: Scene, t: number, lookX: number) {
  if (!sc.P) return;
  const b = poseCur;
  const bobb = b.y + Math.sin(t * 2.2) * 0.045;
  const breathe = Math.sin(t * 1.6) * 0.03;
  const blink = ((t % 4.3) > 4.05) ? 0.18 : 1;
  for (const p of sc.parts) { p.pos = { ...(p.bas?.pos || p.pos) }; p.rot = { ...(p.bas?.rot || p.rot) }; p.scale = { ...(p.bas?.scale || p.scale) }; }
  const P = sc.P;
  P.torso.pos.y = (P.torso.bas?.pos.y ?? P.torso.pos.y) + bobb;
  P.torso.rot.z = breathe;
  P.torso.scale.y = (P.torso.bas?.scale.y ?? 1) * b.squish;
  const hb = P.head.bas?.pos.y ?? P.head.pos.y;
  const hy = hb + bobb;
  P.head.pos.y = hy;
  P.head.rot.z = b.tilt + Math.sin(t * 0.7) * .04;
  P.head.rot.y = lookX * .6 + (b.look || 0);
  const faceKeys = ["eyeL", "eyeR", "pupL", "pupR", "beak", "snout", "visor", "hornL", "hornR", "earL", "earR", "ant", "tip"];
  for (const k of faceKeys) {
    const p = P[k];
    if (!p) continue;
    p.pos.y = (p.bas?.pos.y ?? p.pos.y) + bobb;
    p.rot.z = P.head.rot.z;
    p.rot.y = P.head.rot.y * (k === "ant" || k === "tip" ? 0.4 : 1);
  }
  if (P.eyeL) { P.eyeL.scale.y = (P.eyeL.bas?.scale.y ?? 1) * blink; P.eyeR!.scale.y = (P.eyeR?.bas?.scale.y ?? 1) * blink; }
  if (P.pupL) { P.pupL.scale.y = (P.pupL.bas?.scale.y ?? 1) * blink; P.pupR!.scale.y = (P.pupR?.bas?.scale.y ?? 1) * blink; }
  if (P.earL) { P.earL.rot.x = (P.earL.bas?.rot.x ?? 0) + Math.sin(t * 2) * .08; P.earR!.rot.x = (P.earR?.bas?.rot.x ?? 0) + Math.sin(t * 2) * .08; }
  if (P.armL) {
    P.armL.rot.z = b.armL + Math.sin(t * 2) * .05; P.armL.pos.y = (P.armL.bas?.pos.y ?? 0) + bobb;
    P.armR!.rot.z = b.armR - Math.sin(t * 2) * .05; P.armR!.pos.y = (P.armR?.bas?.pos.y ?? 0) + bobb;
  }
  if (P.wingL) {
    P.wingL.rot.x = b.armL * .5 + Math.sin(t * 2) * .12;
    P.wingR!.rot.x = b.armR * .5 - Math.sin(t * 2) * .12;
    P.wingL.pos.y = (P.wingL.bas?.pos.y ?? 0) + bobb; P.wingR!.pos.y = (P.wingR?.bas?.pos.y ?? 0) + bobb;
  }
  if (P.legL) {
    P.legL.rot.x = b.legL + Math.sin(t * 3) * .05; P.legL.pos.y = (P.legL.bas?.pos.y ?? 0) + bobb;
    P.legR!.rot.x = b.legR - Math.sin(t * 3) * .05; P.legR!.pos.y = (P.legR?.bas?.pos.y ?? 0) + bobb;
  }
  if (P.tail) { P.tail.rot.x = Math.sin(t * 2) * .15 + b.armL * .2; P.tail.pos.y = (P.tail.bas?.pos.y ?? 0) + bobb; }
}

export function addGems(sc: Scene) {
  const gcols: Col[] = [[99, 102, 241], [139, 92, 246], [34, 211, 238], [251, 191, 36], [34, 197, 94], [244, 114, 182]];
  for (let i = 0; i < 8; i++) {
    const g = sc.add(buildCube(.22, .22, .22), { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, gcols[i % 6]);
    g.emit = true;
    sc.gems.push(g);
  }
}

export function animateGems(sc: Scene, t: number) {
  for (let i = 0; i < sc.gems.length; i++) {
    const g = sc.gems[i];
    g.pos.x = Math.cos(t * .6 + i * .785) * 2.0;
    g.pos.z = Math.sin(t * .6 + i * .785) * 2.0;
    g.pos.y = (i % 2 ? 2.2 : 1.0) + Math.sin(t * .9 + i) * .15 + .1;
    g.rot.y += .03;
  }
}