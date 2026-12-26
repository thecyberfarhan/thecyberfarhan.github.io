// Coming closer with the wheel, two fingers or the plus key. The eye walks along the line of sight towards the point under the pointer and keeps
// looking the same way, so that point stays where it is on the screen. It only ever walks where it could see, stops a hand's width before anything,
// and goes back by the way it came: so it cannot pass through a thing, and all the way out is exactly where it started.
// Plain sums without any drawing, so scripts/room/zoom.test.mjs can try it against the real shapes
import type { P3 } from './geo.ts';
// the first surface from a, in the direction d (length 1), not farther than far
export type Cast = (a: P3, d: P3, far: number) => { at: P3; far: number } | null;
const len = (v: P3) => Math.hypot(v[0], v[1], v[2]), sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], go = (a: P3, d: P3, k: number): P3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
// this much room is kept round the eye. A tube of lines is sent along the whole way before anybody walks it
export const AROUND = 0.1; const TUBE: [number, number][] = [[0, 0]]; for (const [r, n] of [[0.05, 6], [0.095, 14]]) for (let i = 0; i < n; i++) TUBE.push([Math.cos((i / n) * 6.2832) * r, Math.sin((i / n) * 6.2832) * r]);
const ROUND: P3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) ROUND.push([x * 0.577, y * 0.577, z * 0.577]);

// how tight the spring is: nine tenths of the way after 0.28 seconds
const SPRING = 14;
// small: the boxes round small things (plant, lamp, figures). Nobody needs to put his eye inside one, so they count as solid
export function createZoom(cast: Cast, start: () => P3, small: () => [P3, P3][] = () => []) {
  let way: { p: P3; s: number }[] = [], to = 0, s = 0, v = 0, rest = 0; // way: where the eye has been, with the length walked so far. s: where it is, v: how fast, to: where it wants to be. rest: how far the point is from there
  const first = () => { way[0] = { p: start(), s: 0 }; }; first();
  const at = (q: number): P3 => { if (q <= 0) return start(); let i = way.length - 1; while (i > 0 && way[i - 1].s >= q) i--; if (!i) return way[0].p; const a = way[i - 1], b = way[i], k = Math.min(1, (q - a.s) / (b.s - a.s || 1)); return go(a.p, sub(b.p, a.p), k); };
  // how far the eye can go from a in direction u. Worked out once for every point somebody comes closer to, not at every turn of the wheel
  const free = (a: P3, u: P3, dist: number, least: number) => {
    const far = dist - least;
    const e: P3 = Math.abs(u[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], v: P3 = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]], l = len(v), w: P3 = [(u[1] * v[2] - u[2] * v[1]) / l, (u[2] * v[0] - u[0] * v[2]) / l, (u[0] * v[1] - u[1] * v[0]) / l]; let k = far;
    for (const [x, y] of TUBE) { const h = cast(go(go(a, v, x / l), w, y), u, k + AROUND); if (h) k = Math.min(k, h.far - AROUND); if (k <= 0) return 0; }
    const goal = go(a, u, dist); for (const [lo, hi] of small()) { if (goal.every((v, i) => v > lo[i] - 0.01 && v < hi[i] + 0.01)) continue; let t0 = -9, t1 = 9; for (let i = 0; i < 3; i++) { const A = lo[i] - 0.06, B = hi[i] + 0.06; if (Math.abs(u[i]) < 1e-9) { if (a[i] < A || a[i] > B) t1 = -9; continue; } const p = (A - a[i]) / u[i], q = (B - a[i]) / u[i]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 >= -1e-6 && t0 <= t1) k = Math.min(k, Math.max(0, t0 - 0.002)); }
    // and feelers in all directions on the way: a thin leaf can slip between two lines
    for (let q = 0.07; q < k + 0.07; q += 0.07) { const p = go(a, u, Math.min(q, k)); if (ROUND.some((d) => cast(p, d, AROUND * 0.8))) return Math.max(0, q - 0.07); } return k;
  };
  let line: { goal: P3; a: P3; u: P3; dist: number; s0: number; free: number } | null = null;
  return {
    get s() { return s; }, get to() { return to; }, get moving() { return s !== to || v !== 0; },
    // 0 in the starting view, 1 close to things
    get near() { return Math.min(1, s / 2.2); },
    eye: () => at(s),
    // the start has moved a little: another shape of the window
    again() { first(); line = null; },
    // closer (amount above 0) to a point somebody sees, never nearer to it than least; or back. True if anything changed
    by(amount: number, point: P3 | null, least: number) {
      if (amount < 0) { if (!to) return false; const r = Math.max(rest, 0.3), step = r * (Math.exp(-amount) - 1); to -= step; rest = r + step; line = null; if (to < 0.05) to = 0; return true; }
      if (!point) return false;
      if (!line || line.s0 > to || len(sub(point, line.goal)) > 0.04) { if (s > to) to = s; /* on the way back somebody wants to go somewhere else: from here, not from where he was going */ const a = at(to), d = sub(point, a), dist = len(d); if (dist <= least) return false; const u = go([0, 0, 0], d, 1 / dist); line = { goal: point, a, u, dist, s0: to, free: free(a, u, dist, least) }; }
      const done = to - line.s0, left = line.dist - done, move = Math.min(line.free - done, left - Math.max(least, left * Math.exp(-amount))); if (move <= 1e-5) return false;
      way = way.filter((w) => w.s <= line!.s0); if (way[way.length - 1].s < line.s0) way.push({ p: line.a, s: line.s0 }); to += move; way.push({ p: go(line.a, line.u, to - line.s0), s: to }); rest = left - move; return true;
    },
    // The eye follows like something on a soft spring that never swings past: its speed grows and fades, and it keeps going between two notches of the wheel.
    // (A plain "so many percent of what is left" starts at full speed with every notch and has almost stopped before the next one: that is felt as steps)
    step(dt: number, atOnce = false) {
      if (s === to && !v) return false; const x = s - to; if (atOnce || (Math.abs(x) < 0.0006 && Math.abs(v) < 0.02)) { s = to; v = 0; return true; }
      const e = Math.exp(-SPRING * dt), c = v + SPRING * x; s = to + (x + c * dt) * e; v = (v - SPRING * c * dt) * e; const end = Math.max(to, way[way.length - 1].s); if (s < 0 || s > end) { s = Math.max(0, Math.min(end, s)); v = 0; } return true;
    },
    out() { to = s = v = rest = 0; line = null; way.length = 1; first(); },
  };
}
