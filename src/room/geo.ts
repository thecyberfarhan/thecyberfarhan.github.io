// Geometry kit for the room. Everything is made of small grids of points, and every grid is also one
// "chart": a rectangle in the lightmap. The same code runs in two places, so nothing has to be downloaded:
//   - in Node, when scripts/room/bake.mjs works out the lighting
//   - in the browser, when the page builds the room
import { Matrix4, Vector3, Matrix3, Color } from 'three';

export const MAT = { plain: 0, wood: 1, plaster: 2, fabric: 3, art: 4, metal: 5, glow: 6, cork: 7, crumple: 8, page: 9, cloth: 10 } as const;
export type MatName = keyof typeof MAT;

export interface Part {
  id: string; pos: number[]; nor: number[]; uv: number[]; lm: number[]; chart: number[]; col: number[]; mat: number[]; idx: number[];
  hidden?: boolean;   // used by the baker only (it blocks light, it is never drawn)
  loose?: boolean;    // moves about: it gets light but leaves no shadow in the baked light (the engine draws that)
  ghost?: boolean;    // receives light in the baker but blocks nothing and is not drawn (a place to read light from)
}
// open: the inside of a drawer. It gets the light of the place it slides out to, and blocks none itself (nobody sees it while it is shut)
export interface Chart { w: number; h: number; part: number; i0: number; i1: number; open?: P3 }
export type P3 = [number, number, number];
export interface Look { color?: string; mat?: MatName; gloss?: number; metal?: number; glow?: number; dens?: number }

const hexCache = new Map<string, P3>();
const lin = (hex: string): P3 => {
  let c = hexCache.get(hex);
  if (!c) { const k = new Color(hex); c = [k.r, k.g, k.b]; hexCache.set(hex, c); }
  return c;
};

export class Builder {
  parts: Part[] = [];
  charts: Chart[] = [];
  private stack: Matrix4[] = [new Matrix4()];
  private cur!: Part;
  private look: Required<Look> = { color: '#888888', mat: 'plain', gloss: 0.3, metal: 0, glow: 0, dens: 160 };
  private seed = 7;
  private open?: P3;

  rnd() { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return this.seed / 2147483648; }

  // something added later: it must not change the grain and the small differences of everything that comes after it
  aside(fn: () => void, drawn = 0) { const s = this.seed; fn(); this.seed = s; while (drawn--) this.rnd(); } // drawn: how many numbers the thing in its place used to take

  part(id: string, fn: () => void, flags: Partial<Part> = {}) {
    const before = this.cur;
    let p = this.parts.find((x) => x.id === id);
    if (!p) { p = { id, pos: [], nor: [], uv: [], lm: [], chart: [], col: [], mat: [], idx: [], ...flags }; this.parts.push(p); }
    this.cur = p; fn(); this.cur = before;
  }
  set(l: Look, fn?: () => void) {
    const old = this.look; this.look = { ...old, ...l };
    if (fn) { fn(); this.look = old; }
    return this;
  }
  at(p: P3, r: P3 | number, fn: () => void) {
    const [rx, ry, rz] = typeof r === 'number' ? [0, r, 0] : r;
    const m = new Matrix4().makeRotationY(ry).multiply(new Matrix4().makeRotationX(rx)).multiply(new Matrix4().makeRotationZ(rz)).setPosition(...p);
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); fn(); this.stack.pop();
  }
  inside(open: P3, fn: () => void) { const old = this.open; this.open = open; fn(); this.open = old; }
  world(p: P3): P3 { const v = new Vector3(...p).applyMatrix4(this.stack[this.stack.length - 1]); return [v.x, v.y, v.z]; }

  // the one primitive: (nu+1) x (nv+1) points. n: a normal per point, or null to work them out from the surface.
  grid(nu: number, nv: number, pts: P3[], n: P3[] | null, wM: number, hM: number, o: { closed?: boolean; tex?: [number, number, number, number]; disc?: boolean; us?: number[]; vs?: number[]; flip?: boolean; min?: number; uvOff?: [number, number] } = {}) {
    const p = this.cur, L = this.look, c = lin(L.color), m = this.stack[this.stack.length - 1], nm = new Matrix3().getNormalMatrix(m);
    const base = p.pos.length / 3, row = nu + 1, at = (i: number, j: number) => pts[j * row + i];
    // plain numbers all the way: this runs a hundred thousand times while somebody waits for the room
    const e = m.elements, f = nm.elements, len = pts.length, W = new Float64Array(len * 3), N = new Float64Array(len * 3);
    for (let k = 0; k < len; k++) { const [x, y, z] = pts[k], w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]); W[k * 3] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w; W[k * 3 + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w; W[k * 3 + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w; }
    const turned = (k: number, x: number, y: number, z: number) => { const X = f[0] * x + f[3] * y + f[6] * z, Y = f[1] * x + f[4] * y + f[7] * z, Z = f[2] * x + f[5] * y + f[8] * z, q = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); N[k * 3] = X * q; N[k * 3 + 1] = Y * q; N[k * 3 + 2] = Z * q; };
    if (n) for (let k = 0; k < len; k++) turned(k, n[k][0], n[k][1], n[k][2]);
    else for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      let jj = j, x = 0, y = 0, z = 0; const il = i > 0 ? i - 1 : o.closed ? nu - 1 : 0, ir = i < nu ? i + 1 : o.closed ? 1 : nu;
      for (let tries = 0; tries < 3; tries++) {
        const jl = Math.max(0, jj - 1), jr = Math.min(nv, jj + 1), r = at(ir, jj), l = at(il, jj), u = at(i, jr), d = at(i, jl);
        const ax = r[0] - l[0], ay = r[1] - l[1], az = r[2] - l[2], bx = u[0] - d[0], by = u[1] - d[1], bz = u[2] - d[2];
        x = ay * bz - az * by; y = az * bx - ax * bz; z = ax * by - ay * bx;
        if (x * x + y * y + z * z > 1e-16) break;
        jj += j < nv / 2 ? 1 : -1; jj = Math.max(0, Math.min(nv, jj));
      }
      const q = (1 / (Math.sqrt(x * x + y * y + z * z) || 1)) * (o.flip ? -1 : 1); turned(j * row + i, x * q, y * q, z * q);
    }
    const off = o.uvOff ?? [Math.floor(this.rnd() * 64) / 16, Math.floor(this.rnd() * 64) / 16];
    const gl = Math.round(L.gloss * 255), me = Math.round(L.metal * 255), em = Math.round(Math.min(1, L.glow) * 255);
    const ci = this.charts.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const k = j * row + i, u = o.us ? o.us[i] : i / nu, v = o.vs ? o.vs[j] : j / nv;
      p.pos.push(W[k * 3], W[k * 3 + 1], W[k * 3 + 2]); p.nor.push(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]);
      // disc: the surface is a round plate (u = angle, v = distance from the middle), the picture lies flat on it
      if (o.tex && o.disc) p.uv.push(o.tex[0] + (o.tex[2] - o.tex[0]) * (0.5 + 0.5 * v * Math.sin(u * Math.PI * 2)), o.tex[1] + (o.tex[3] - o.tex[1]) * (0.5 + 0.5 * v * Math.cos(u * Math.PI * 2)));
      else if (o.tex) p.uv.push(o.tex[0] + (o.tex[2] - o.tex[0]) * u, o.tex[1] + (o.tex[3] - o.tex[1]) * v);
      else p.uv.push(u * wM + off[0], v * hM + off[1]);
      p.lm.push(u, v); p.chart.push(ci); p.col.push(c[0], c[1], c[2]); p.mat.push(MAT[L.mat], gl, me, em);
    }
    // winding follows the normals, so no surface can end up inside out
    let vote = 0;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const A = (j * row + i) * 3, B = A + 3, C = A + row * 3, ax = W[B] - W[A], ay = W[B + 1] - W[A + 1], az = W[B + 2] - W[A + 2], bx = W[C] - W[A], by = W[C + 1] - W[A + 1], bz = W[C + 2] - W[A + 2];
      vote += Math.sign((ay * bz - az * by) * N[A] + (az * bx - ax * bz) * N[A + 1] + (ax * by - ay * bx) * N[A + 2] || 0);
    }
    const i0 = p.idx.length;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const A = base + j * row + i, B = A + 1, C = A + row, D = C + 1;
      if (vote >= 0) p.idx.push(A, B, D, A, D, C); else p.idx.push(A, D, B, A, C, D);
    }
    const mn = o.min ?? 2;
    this.charts.push({ w: Math.max(mn, Math.min(1400, Math.round(wM * L.dens) + 1)), h: Math.max(mn, Math.min(1400, Math.round(hM * L.dens) + 1)), part: this.parts.indexOf(p), i0, i1: p.idx.length, ...(this.open ? { open: this.open } : {}) });
  }

  // a flat w x h panel facing +z, centred; tex = art-atlas rectangle
  quad(w: number, h: number, tex?: [number, number, number, number]) {
    this.grid(1, 1, [[-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [-w / 2, h / 2, 0], [w / 2, h / 2, 0]], [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]], w, h, { tex });
  }

  // box with rounded edges; faces picks sides (X = +x, x = -x ...), so buried sides cost nothing
  box(w: number, h: number, d: number, r = 0.004, faces = 'xXyYzZ', seg = r > 0 ? 2 : 0) {
    const half = [w / 2, h / 2, d / 2]; r = Math.min(r, ...half);
    const line = (a: number) => {
      if (!seg) return [-a, a];
      const inn = a - r, out: number[] = [];
      for (let k = seg; k >= 0; k--) out.push(-inn - r * Math.tan((Math.PI / 4) * (k / seg)));
      for (let k = 0; k <= seg; k++) out.push(inn + r * Math.tan((Math.PI / 4) * (k / seg)));
      return out;
    };
    const F: [string, number, number, number, number][] = [['X', 0, 2, 1, 1], ['x', 0, 2, 1, -1], ['Y', 1, 0, 2, 1], ['y', 1, 0, 2, -1], ['Z', 2, 0, 1, 1], ['z', 2, 0, 1, -1]];
    for (const [name, ax, ua, va, s] of F) {
      if (!faces.includes(name)) continue;
      const U = line(half[ua]), V = line(half[va]), pts: P3[] = [], nor: P3[] = [];
      for (const v of V) for (const u of U) {
        const q: P3 = [0, 0, 0]; q[ax] = s * half[ax]; q[ua] = u; q[va] = v;
        if (!seg) { const n: P3 = [0, 0, 0]; n[ax] = s; pts.push(q); nor.push(n); continue; }
        const near = (i: number) => Math.max(-(half[i] - r), Math.min(half[i] - r, q[i])), c: P3 = [near(0), near(1), near(2)];
        const dx = q[0] - c[0], dy = q[1] - c[1], dz = q[2] - c[2], l = Math.hypot(dx, dy, dz) || 1, n: P3 = [dx / l, dy / l, dz / l];
        nor.push(n); pts.push([c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r]);
      }
      const nU = (x: number, a: number) => (x + a) / (2 * a);
      // wood grain runs along the longest side
      const swap = half[va] > half[ua];
      if (swap) {
        const P2: P3[] = [], N2: P3[] = [];
        for (let i = 0; i < U.length; i++) for (let j = 0; j < V.length; j++) { P2.push(pts[j * U.length + i]); N2.push(nor[j * U.length + i]); }
        this.grid(V.length - 1, U.length - 1, P2, N2, 2 * half[va], 2 * half[ua], { us: V.map((x) => nU(x, half[va])), vs: U.map((x) => nU(x, half[ua])) });
      } else this.grid(U.length - 1, V.length - 1, pts, nor, 2 * half[ua], 2 * half[va], { us: U.map((x) => nU(x, half[ua])), vs: V.map((x) => nU(x, half[va])) });
    }
  }

  // spin a profile [radius, height] round the y axis, bottom to top on the outside. Each inner list is one smooth piece.
  lathe(groups: [number, number][][], seg = 24) {
    for (const g of groups) {
      const pts: P3[] = []; let len = 0, rad = 0; const vs = [0];
      for (let j = 1; j < g.length; j++) { len += Math.hypot(g[j][0] - g[j - 1][0], g[j][1] - g[j - 1][1]); vs.push(len); }
      for (const [r, y] of g) { rad = Math.max(rad, r); for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; pts.push([r * Math.sin(a), y, r * Math.cos(a)]); } }
      this.grid(seg, g.length - 1, pts, null, rad * 6.283, len, { closed: true, vs: vs.map((v) => v / (len || 1)) });
    }
  }
  // closed cylinder with softened rims, standing on y = 0
  cyl(r: number, h: number, seg = 24, e = Math.min(0.003, r * 0.2), r2 = r) {
    this.lathe([[[0, 0], [r - e, 0]], [[r - e, 0], [r - e * 0.3, e * 0.3], [r, e]], [[r, e], [r2, h - e]], [[r2, h - e], [r2 - e * 0.3, h - e * 0.3], [r2 - e, h]], [[r2 - e, h], [0, h]]], seg);
  }
  ball(r: number, seg = 20, sy = 1) {
    const g: [number, number][] = []; const n = Math.max(6, seg >> 1);
    for (let j = 0; j <= n; j++) { const a = -Math.PI / 2 + (j / n) * Math.PI; g.push([Math.max(0, r * Math.cos(a)), r * sy * Math.sin(a)]); }
    this.lathe([g], seg);
  }

  // rounded-rectangle sections along z, back to front. Used for the monitor and other moulded cases.
  loft(groups: { w: number; h: number; r: number; z: number; y?: number }[][], corner = 4) {
    const ring = (s: { w: number; h: number; r: number; z: number; y?: number }) => {
      const out: P3[] = [], a = s.w / 2 - s.r, b = s.h / 2 - s.r, y0 = s.y ?? 0;
      // counter-clockwise seen from the front, starting half way up the right side
      const cs: [number, number, number][] = [[a, b, 0], [-a, b, 1], [-a, -b, 2], [a, -b, 3]];
      out.push([s.w / 2, y0, s.z]);
      for (const [cx, cy, q] of cs) for (let k = 0; k <= corner; k++) { const t = (q + k / corner) * (Math.PI / 2); out.push([cx + s.r * Math.cos(t), y0 + cy + s.r * Math.sin(t), s.z]); }
      out.push([s.w / 2, y0, s.z]);
      return out;
    };
    for (const g of groups) {
      const rings = g.map(ring), nu = rings[0].length - 1; let len = 0, per = 0;
      const vs = [0];
      for (let j = 1; j < g.length; j++) { len += Math.max(0.002, Math.hypot(g[j].z - g[j - 1].z, (g[j].w - g[j - 1].w) / 2)); vs.push(len); }
      const us = [0];
      const big = rings.reduce((m, r) => (r[0][0] > m[0][0] ? r : m));
      for (let i = 1; i <= nu; i++) { per += Math.hypot(big[i][0] - big[i - 1][0], big[i][1] - big[i - 1][1]); us.push(per); }
      this.grid(nu, g.length - 1, rings.flat(), null, per, len, { closed: true, us: us.map((u) => u / per), vs: vs.map((v) => v / len) });
    }
  }

  // round tube through points (cables, lamp arms, handles)
  tube(path: P3[], r: number | ((t: number) => number), seg = 8) {
    const pts: P3[] = []; let len = 0; const R = (t: number) => (typeof r === 'number' ? r : r(t));
    const up = new Vector3(0.13, 0.97, 0.21).normalize(), T = new Vector3(), A = new Vector3(), Bn = new Vector3(); let prev: Vector3 | null = null;
    path.forEach((p, j) => {
      const q = path[Math.min(path.length - 1, j + 1)], o = path[Math.max(0, j - 1)];
      T.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
      A.copy(prev ?? up).addScaledVector(T, -(prev ?? up).dot(T)).normalize(); prev = A.clone(); Bn.crossVectors(T, A);
      if (j) len += Math.hypot(p[0] - path[j - 1][0], p[1] - path[j - 1][1], p[2] - path[j - 1][2]);
      const rr = R(j / (path.length - 1));
      for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2, c = Math.cos(a) * rr, s = Math.sin(a) * rr; pts.push([p[0] + A.x * c + Bn.x * s, p[1] + A.y * c + Bn.y * s, p[2] + A.z * c + Bn.z * s]); }
    });
    this.grid(seg, path.length - 1, pts, null, 6.283 * R(0.5), len, { closed: true });
  }

  // any surface: f(u, v) with u, v in 0..1
  sheet(nu: number, nv: number, wM: number, hM: number, f: (u: number, v: number) => P3, o: { tex?: [number, number, number, number]; disc?: boolean; flip?: boolean } = {}) {
    const pts: P3[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(f(i / nu, j / nv));
    this.grid(nu, nv, pts, null, wM, hM, o);
  }
}

// smooth curve through a few points
export function curve(p: P3[], n = 24): P3[] {
  const out: P3[] = [], g = (i: number) => p[Math.max(0, Math.min(p.length - 1, i))];
  for (let k = 0; k <= n; k++) {
    const x = (k / n) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(x)), t = x - i, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    out.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)) as P3);
  }
  return out;
}

// place every chart in a square atlas: tallest first, in rows
export function pack(charts: Chart[], size: number): Uint16Array {
  const order = charts.map((_, i) => i).sort((a, b) => charts[b].h - charts[a].h || charts[b].w - charts[a].w || a - b);
  const out = new Uint16Array(charts.length * 4); let x = 0, y = 0, rowH = 0;
  for (const i of order) {
    const c = charts[i];
    if (x + c.w > size) { x = 0; y += rowH; rowH = 0; }
    if (!rowH) rowH = c.h;
    if (y + c.h > size) throw new Error(`lightmap atlas is full (${size}px): lower a density`);
    out.set([x, y, c.w, c.h], i * 4); x += c.w;
  }
  return out;
}
