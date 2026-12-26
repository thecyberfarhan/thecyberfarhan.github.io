// The crumpled paper by the rug, once somebody picks it up: it follows the hand, and let go it falls, tumbles, bounces a little and stays where it stops.
// Plain sums without any drawing, against the real triangles of whatever is near, so scripts/room/paper.test.mjs can throw it hundreds of times.
import { ROOM as R } from './layout.ts';
export type V3 = [number, number, number]; export type Q4 = [number, number, number, number];
// anything it can lie on or hit: the triangles as they were built, and where that thing is right now
export interface Solid { id: string; pos: ArrayLike<number>; idx: ArrayLike<number>; p: V3; q: Q4; v?: V3; box?: [V3, V3]; grid?: Grid }
interface Grid { cells: Map<number, number[]>; seen: Int32Array; turn: number }
export const PAPER = { home: [-0.62, 0.0488, 0] as V3, r: 0.05 };       // r: no corner of it reaches further out than this
export const BIN = { x: -0.86, z: -0.42, r: 0.122, top: 0.299 };
export const overBin: V3 = [BIN.x, 0.4, BIN.z];
export const inBin = (c: V3) => Math.hypot(c[0] - BIN.x, c[2] - BIN.z) < BIN.r - 0.02 && c[1] < BIN.top + 0.035 && c[1] > 0.02;
const H = 0.06, G = 9.81, STEP = 1 / 300, I = 0.4 * 0.038 ** 2, TOP = 5;
const key = (x: number, y: number, z: number) => (x + 400) * 1048576 + (y + 400) * 1024 + z + 400, cell = (v: number) => Math.floor(v / H);
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const turn = (q: Q4, v: V3): V3 => { const u: V3 = [q[0], q[1], q[2]], t = cross(u, v), s = cross(u, t); return [v[0] + 2 * (q[3] * t[0] + s[0]), v[1] + 2 * (q[3] * t[1] + s[1]), v[2] + 2 * (q[3] * t[2] + s[2])]; };
const back = (q: Q4): Q4 => [-q[0], -q[1], -q[2], q[3]];
// how much room a thing takes, and only for what comes near a list of its triangles by place
const boxOf = (s: Solid) => { if (s.box) return s.box; const lo: V3 = [9, 9, 9], hi: V3 = [-9, -9, -9]; for (let i = 0; i < s.pos.length; i++) { const k = i % 3; if (s.pos[i] < lo[k]) lo[k] = s.pos[i]; if (s.pos[i] > hi[k]) hi[k] = s.pos[i]; } return (s.box = [lo, hi]); };
function gridOf(s: Solid): Grid {
  if (s.grid) return s.grid; const cells = new Map<number, number[]>(), P = (i: number): V3 => [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]];
  for (let i = 0; i < s.idx.length; i += 3) {
    const A = P(s.idx[i]), B = P(s.idx[i + 1]), C = P(s.idx[i + 2]), a: V3 = [0, 0, 0], b: V3 = [0, 0, 0]; for (let k = 0; k < 3; k++) { a[k] = Math.min(A[k], B[k], C[k]); b[k] = Math.max(A[k], B[k], C[k]); }
    const n = cross(add(B, A, -1), add(C, A, -1)), l = len(n); if (l < 1e-12) continue; // a triangle without any area is an edge of its neighbours
    for (let x = cell(a[0]); x <= cell(b[0]); x++) for (let y = cell(a[1]); y <= cell(b[1]); y++) for (let z = cell(a[2]); z <= cell(b[2]); z++) { if (Math.abs(dot(n, add([(x + 0.5) * H, (y + 0.5) * H, (z + 0.5) * H], A, -1))) > l * H * 0.9) continue; const k = key(x, y, z), L = cells.get(k); if (L) L.push(i); else cells.set(k, [i]); }
  }
  return (s.grid = { cells, seen: new Int32Array(s.idx.length / 3), turn: 0 });
}
// the place on a triangle that is nearest to q
function onTri(q: V3, A: V3, B: V3, C: V3): V3 {
  const ab = add(B, A, -1), ac = add(C, A, -1), ap = add(q, A, -1), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return A; const bp = add(q, B, -1), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return B; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return add(A, ab, d1 / (d1 - d3)); const cp = add(q, C, -1), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return C;
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return add(A, ac, d2 / (d2 - d6)); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return add(B, add(C, B, -1), (d4 - d3) / (d4 - d3 + d5 - d6)); const k = 1 / (va + vb + vc); return add(add(A, ab, vb * k), ac, vc * k);
}
// every surface nearer than r: f gets its distance, the way from it to c, and the thing it belongs to
function around(solids: Solid[], c: V3, r: number, f: (d: number, n: V3, s: Solid | null) => void) {
  for (const s of solids) {
    const [lo, hi] = boxOf(s), l = turn(back(s.q), add(c, s.p, -1)); if (l[0] < lo[0] - r || l[1] < lo[1] - r || l[2] < lo[2] - r || l[0] > hi[0] + r || l[1] > hi[1] + r || l[2] > hi[2] + r) continue; const g = gridOf(s); g.turn++; const P = (i: number): V3 => [s.pos[i * 3], s.pos[i * 3 + 1], s.pos[i * 3 + 2]];
    for (let x = cell(l[0] - r); x <= cell(l[0] + r); x++) for (let y = cell(l[1] - r); y <= cell(l[1] + r); y++) for (let z = cell(l[2] - r); z <= cell(l[2] + r); z++) for (const i of g.cells.get(key(x, y, z)) ?? []) { if (g.seen[i / 3] === g.turn) continue; g.seen[i / 3] = g.turn; const n = add(l, onTri(l, P(s.idx[i]), P(s.idx[i + 1]), P(s.idx[i + 2])), -1), d = len(n); if (d < r && d > 1e-7) f(d, turn(s.q, [n[0] / d, n[1] / d, n[2] / d]), s); }
  }
  // the room itself, also where a wall has an opening
  for (const [d, n] of [[c[0] - R.x0, [1, 0, 0]], [R.x1 - c[0], [-1, 0, 0]], [c[1], [0, 1, 0]], [c[2] - R.z0, [0, 0, 1]], [R.z1 - 0.03 - c[2], [0, 0, -1]]] as [number, V3][]) if (d < r) f(d, n, null);
}

// Of all the points of a crumpled page only the outermost ones can ever touch anything: those are enough for the sums
export const outermost = (all: V3[], n = 420): V3[] => { const keep = new Set<number>(); for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, c = Math.sqrt(1 - y * y), a = i * 2.39996, x = c * Math.sin(a), z = c * Math.cos(a); let m = -1, k = 0; all.forEach((p, j) => { const d = p[0] * x + p[1] * y + p[2] * z; if (d > m) { m = d; k = j; } }); keep.add(k); } return [...keep].map((k) => all[k]); };

/** corners: the corners of the paper, seen from its middle */
export function createPaper(corners: V3[], solids: () => Solid[]) {
  const s = { c: [...PAPER.home] as V3, q: [0, 0, 0, 1] as Q4, v: [0, 0, 0] as V3, w: [0, 0, 0] as V3, awake: false, still: 0, age: 0, left: 0 };
  let C = corners; const pose = () => { C = corners.map((k) => turn(s.q, k)); };
  // how far the paper reaches in one direction as it is turned now, and which corner that is
  const reach = (n: V3): [number, V3] => { let m = -1, k = C[0]; for (const x of C) { const d = -(x[0] * n[0] + x[1] * n[1] + x[2] * n[2]); if (d > m) { m = d; k = x; } } return [m, k]; };
  const spin = (dt: number) => { const [x, y, z, w] = s.q, [a, b, c] = s.w.map((v) => v * dt / 2), q: Q4 = [x + a * w + b * z - c * y, y + b * w + c * x - a * z, z + c * w + a * y - b * x, w - a * x - b * y - c * z], l = Math.hypot(...q); s.q = q.map((v) => v / l) as Q4; pose(); };
  const deepest = (near: Solid[]) => { let best = 0, dir: V3 | null = null, at = C[0], who: Solid | null = null; around(near, s.c, PAPER.r, (d, n, o) => { if (PAPER.r - d <= best) return; const [m, k] = reach(n); if (m - d > best) { best = m - d; dir = n; at = k; who = o; } }); return dir ? { deep: best, n: dir as V3, k: at, who: who as Solid | null } : null; };
  function one(near: Solid[], hits: number[]) {
    const v = len(s.v), drag = Math.max(0, 1 - 0.32 * v * STEP); s.v = [s.v[0] * drag, (s.v[1] - G * STEP) * drag, s.v[2] * drag]; { const l = len(s.v); if (l > TOP) s.v = s.v.map((x) => x * TOP / l) as V3; } s.c = add(s.c, s.v, STEP); spin(STEP); let touch = false;
    for (let i = 0; i < 6; i++) {
      const t = deepest(near); if (!t || t.deep < 1e-6) break; touch = true; s.c = add(s.c, t.n, t.deep + 1e-6); const own = t.who?.v ?? [0, 0, 0] as V3, u = add(add(s.v, cross(s.w, t.k)), own, -1), un = dot(u, t.n); if (un >= 0) continue;
      const rn = cross(t.k, t.n), j = -(1 + (un < -0.5 ? 0.3 : 0)) * un / (1 + dot(rn, rn) / I); s.v = add(s.v, t.n, j); s.w = add(s.w, rn, j / I); if (un < -0.35) hits.push(-un);
      const u2 = add(add(s.v, cross(s.w, t.k)), own, -1), side = add(u2, t.n, -dot(u2, t.n)), l = len(side); if (l > 1e-6) { const d = side.map((x) => x / l) as V3, rd = cross(t.k, d), f = Math.min(0.55 * j, l / (1 + dot(rd, rd) / I)); s.v = add(s.v, d, -f); s.w = add(s.w, rd, -f / I); }
    }
    const old = Math.min(30, 1 + Math.max(0, s.age - 5) * 3), wk = Math.exp(-(touch ? 9 * old : 0.6) * STEP); s.w = s.w.map((x) => x * wk) as V3; if (touch) s.v = s.v.map((x) => x * Math.exp(-1.6 * old * STEP)) as V3; // crumpled paper gives way a little wherever it touches
    { const l = len(s.w); if (l > 60) s.w = s.w.map((x) => x * 60 / l) as V3; } s.age += STEP; s.still = touch && len(s.v) < 0.06 && len(s.w) < 1.6 ? s.still + STEP : 0; if (s.still > 0.25) { s.awake = false; s.v = [0, 0, 0]; s.w = [0, 0, 0]; }
  }
  pose();
  return {
    s,
    /** goes on for dt seconds; gives back how hard it hit something, 0 if it did not */
    step(dt: number) { if (!s.awake) return 0; const hits: number[] = []; s.left = Math.min(0.1, s.left + dt); const near = solids(); while (s.left >= STEP && s.awake) { s.left -= STEP; one(near, hits); } return Math.max(0, ...hits); },
    put(c: V3, q?: Q4) { s.c = [...c]; if (q) { s.q = [...q]; } pose(); s.v = [0, 0, 0]; s.w = [0, 0, 0]; s.awake = false; },
    throw(v: V3, w: V3) { const l = len(v), k = l > TOP ? TOP / l : 1; s.v = v.map((x) => x * k) as V3; s.w = [...w]; s.awake = true; s.still = s.age = s.left = 0; },
    turn(w: V3, dt: number) { s.w = w; spin(dt); s.w = [0, 0, 0]; },
    /** is there room for it here, however it is turned? */
    clear(c: V3) { let ok = true; around(solids(), c, PAPER.r, () => { ok = false; }); return ok; },
    /** something it lies on or against has moved */
    touched(id: string) { let yes = false; around(solids().filter((x) => x.id === id), s.c, PAPER.r + 0.012, (_d, _n, o) => { if (o) yes = true; }); return yes; },
    wake() { if (!s.awake) { s.awake = true; s.still = s.age = s.left = 0; } },
  };
}
export type Paper = ReturnType<typeof createPaper>;
