// Which thing does a line of sight meet first, and where? The room has more than a hundred thousand triangles, and coming closer to a new spot asks
// this some seven hundred times at once. So the triangles of every thing are sorted into a tree of boxes, once, and a line only looks into the boxes
// it goes through. Plain sums without any drawing: scripts/room/rays.test.mjs compares the answers with a plain search through everything
import type { P3 } from './geo.ts';
// pos and idx: the triangles as they were built. m: where the thing is right now (a 4 by 4 matrix, column by column). two: can be seen from behind as well
export interface Body { id: string; pos: ArrayLike<number>; idx: ArrayLike<number> | null; two?: boolean; m: () => ArrayLike<number> }
export interface Hit { id: string; at: P3; far: number; corner: number } // corner: one corner of the triangle that was met
interface Tree { box: Float32Array; kid: Int32Array; count: Int32Array; tri: Int32Array }
const LEAF = 6, PAD = 1e-5;

export function treeOf(pos: ArrayLike<number>, idx: ArrayLike<number> | null): Tree {
  const n = (idx ? idx.length : pos.length / 3) / 3, tri = new Int32Array(n), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), box: number[] = [], kid: number[] = [], count: number[] = [];
  for (let i = 0; i < n; i++) { tri[i] = i; for (let k = 0; k < 3; k++) { let a = Infinity, b = -Infinity; for (let j = 0; j < 3; j++) { const v = pos[(idx ? idx[i * 3 + j] : i * 3 + j) * 3 + k]; if (v < a) a = v; if (v > b) b = v; } lo[i * 3 + k] = a; hi[i * 3 + k] = b; } }
  const node = (from: number, to: number) => { const at = count.length; for (let k = 0; k < 3; k++) { let a = Infinity; for (let i = from; i < to; i++) a = Math.min(a, lo[tri[i] * 3 + k]); box.push(a - PAD); } for (let k = 0; k < 3; k++) { let b = -Infinity; for (let i = from; i < to; i++) b = Math.max(b, hi[tri[i] * 3 + k]); box.push(b + PAD); } kid.push(from); count.push(to - from); return at; };
  const todo = n ? [node(0, n)] : [];
  while (todo.length) {
    const a = todo.pop()!, from = kid[a], to = from + count[a]; if (to - from <= LEAF) continue; let axis = 0, wide = -1, mid = 0;
    for (let k = 0; k < 3; k++) { let p = Infinity, q = -Infinity; for (let i = from; i < to; i++) { const c = lo[tri[i] * 3 + k] + hi[tri[i] * 3 + k]; if (c < p) p = c; if (c > q) q = c; } if (q - p > wide) { wide = q - p; axis = k; mid = (p + q) / 2; } }
    let i = from, j = to - 1; while (i <= j) { const t = tri[i]; if (lo[t * 3 + axis] + hi[t * 3 + axis] < mid) i++; else { tri[i] = tri[j]; tri[j--] = t; } }
    if (i === from || i === to) i = (from + to) >> 1; // all in one place
    const l = node(from, i); node(i, to); kid[a] = l; count[a] = 0; todo.push(l, l + 1);
  }
  return { box: Float32Array.from(box), kid: Int32Array.from(kid), count: Int32Array.from(count), tri };
}

export function createRays(bodies: Body[]) {
  const all = bodies.map((b) => ({ b, tree: null as Tree | null, inv: new Float64Array(12), world: new Float64Array(6), was: new Float64Array(16), own: null as Float64Array | null })), stack = new Int32Array(256), O = [0, 0, 0], D = [0, 0, 0];
  type One = (typeof all)[number]; const grow = (s: One) => (s.tree ??= treeOf(s.b.pos, s.b.idx)), size = (s: One) => { if (!s.own) { const w = (s.own = new Float64Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity])), P = s.b.pos; for (let i = 0; i < P.length; i++) { const k = i % 3; if (P[i] < w[k]) w[k] = P[i]; if (P[i] > w[k + 3]) w[k + 3] = P[i]; } } return s.own; };
  // where everything is now: things swing, slide and roll
  function look() {
    for (const s of all) {
      const m = s.b.m(), w = s.was; let same = w[15] === 1; for (let i = 0; same && i < 15; i++) same = w[i] === m[i]; if (same) continue; for (let i = 0; i < 15; i++) w[i] = m[i]; w[15] = 1; const t = size(s), v = s.inv;
      const [a, b, c, d, e, f, g, h, i] = [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]], A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, q = 1 / (a * A + b * B + c * C); v[0] = A * q; v[1] = (c * h - b * i) * q; v[2] = (b * f - c * e) * q; v[3] = B * q; v[4] = (a * i - c * g) * q; v[5] = (c * d - a * f) * q; v[6] = C * q; v[7] = (b * g - a * h) * q; v[8] = (a * e - b * d) * q; for (let k = 0; k < 3; k++) v[9 + k] = -(v[k * 3] * m[12] + v[k * 3 + 1] * m[13] + v[k * 3 + 2] * m[14]);
      for (let k = 0; k < 3; k++) { let p = m[12 + k], r = p; for (let j = 0; j < 3; j++) { const x = m[j * 4 + k] * t[j], y = m[j * 4 + k] * t[j + 3]; p += Math.min(x, y); r += Math.max(x, y); } s.world[k] = p - PAD; s.world[k + 3] = r + PAD; }
    }
  }
  // where a line goes into a box, or Infinity when it misses it or meets it only beyond far
  const enter = (x: ArrayLike<number>, at: number, o: ArrayLike<number>, d: ArrayLike<number>, far: number) => { let a = 0, b = far; for (let k = 0; k < 3; k++) { if (d[k] === 0) { if (o[k] < x[at + k] || o[k] > x[at + k + 3]) return Infinity; continue; } const i = 1 / d[k], p = (x[at + k] - o[k]) * i, q = (x[at + k + 3] - o[k]) * i; if (p < q) { if (p > a) a = p; if (q < b) b = q; } else { if (q > a) a = q; if (p < b) b = p; } if (a > b) return Infinity; } return a; };
  // the first surface from o in the direction d (length 1), not farther than far. fresh: false when nothing has moved since the line before
  function first(o: P3, d: P3, far = Infinity, fresh = true): Hit | null {
    if (fresh) look(); let best = far, who: One | null = null, corner = -1;
    for (const s of all) {
      if (enter(s.world, 0, o, d, best) === Infinity) continue; const t = grow(s), v = s.inv, P = s.b.pos, I = s.b.idx, two = !!s.b.two; for (let k = 0; k < 3; k++) { O[k] = v[k * 3] * o[0] + v[k * 3 + 1] * o[1] + v[k * 3 + 2] * o[2] + v[9 + k]; D[k] = v[k * 3] * d[0] + v[k * 3 + 1] * d[1] + v[k * 3 + 2] * d[2]; } // D keeps its length, so a distance means the same here and outside
      let n = 0; stack[n++] = 0; while (n) {
        const a = stack[--n]; if (enter(t.box, a * 6, O, D, best) === Infinity) continue; const c = t.count[a];
        if (!c) { const l = t.kid[a], p = enter(t.box, l * 6, O, D, best), q = enter(t.box, l * 6 + 6, O, D, best); if (p < q) { if (q < Infinity) stack[n++] = l + 1; stack[n++] = l; } else { if (p < Infinity) stack[n++] = l; if (q < Infinity) stack[n++] = l + 1; } continue; }
        for (let i = t.kid[a]; i < t.kid[a] + c; i++) {
          const j = t.tri[i] * 3, A = (I ? I[j] : j) * 3, B = (I ? I[j + 1] : j + 1) * 3, C = (I ? I[j + 2] : j + 2) * 3, ax = P[A], ay = P[A + 1], az = P[A + 2], ex = P[B] - ax, ey = P[B + 1] - ay, ez = P[B + 2] - az, fx = P[C] - ax, fy = P[C + 1] - ay, fz = P[C + 2] - az;
          const hx = D[1] * fz - D[2] * fy, hy = D[2] * fx - D[0] * fz, hz = D[0] * fy - D[1] * fx, det = ex * hx + ey * hy + ez * hz; if (two ? Math.abs(det) < 1e-16 : det < 1e-16) continue; const k = 1 / det, sx = O[0] - ax, sy = O[1] - ay, sz = O[2] - az, u = (sx * hx + sy * hy + sz * hz) * k; if (u < 0 || u > 1) continue;
          const qx = sy * ez - sz * ey, qy = sz * ex - sx * ez, qz = sx * ey - sy * ex, w = (D[0] * qx + D[1] * qy + D[2] * qz) * k; if (w < 0 || u + w > 1) continue; const T = (fx * qx + fy * qy + fz * qz) * k; if (T >= 0 && T < best) { best = T; who = s; corner = A / 3; }
        }
      }
    }
    return who ? { id: who.b.id, at: [o[0] + d[0] * best, o[1] + d[1] * best, o[2] + d[2] * best], far: best, corner } : null;
  }
  return { first, look, /* the trees are made beforehand, one at a time in quiet moments. True while there are more to make */ more() { const s = all.find((q) => !q.tree); if (s) grow(s); return !!s; } };
}
