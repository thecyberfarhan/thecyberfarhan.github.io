// The football: rolls, slows down, bounces off whatever stands on the floor, hops a little when it hits hard, and stays where it stops.
// Plain sums without any drawing, so scripts/room/clear.test.mjs can kick it hundreds of times.
import { ROOM as R, DESK as D, CHAIR } from './layout.ts';

export const BALL = { r: 0.108, home: [0.33, -0.98] as [number, number] };
const SKIN = 0.0008, SKIRT = 0.016, G = 9.81, STEP = 1 / 480;
interface Box { x: number; z: number; w: number; d: number; a: number }   // half sizes, turned by a
interface Post { x: number; z: number; r: number }
// everything the ball can meet, seen from above. The test compares this with the real shapes, so nothing can be forgotten
const LEG = 0.029, legs: Box[] = [D.x0 + 0.05, D.x1 - 0.05].flatMap((x) => [D.z1 - 0.06, D.z0 + 0.05].map((z) => ({ x, z, w: LEG, d: LEG, a: 0 })));
const span = (x0: number, x1: number, z0: number, z1: number): Box => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: (x1 - x0) / 2, d: (z1 - z0) / 2, a: 0 });
const boxes: Box[] = [...legs, span(R.x0, -1.108, -0.685, 1.35), { x: -1.6, z: -1.07, w: 0.255, d: 0.205, a: 0.2 }, span(-0.7, 1.2, R.z0, -1.18)];
// how far its drawers stand out: 0 to 1
const cabinet = (out: number): Box => { const reach = 0.27 * out, a = -0.04, z0 = -0.272, z1 = 0.302 + reach, m = (z0 + z1) / 2; return { x: 1.42 + m * Math.sin(a), z: -1.04 + m * Math.cos(a), w: 0.236, d: (z1 - z0) / 2, a }; };
// the crumpled paper can be anywhere. Where it is not on the floor it is not in the way
const paper: Post = { x: -0.62, z: 0, r: 0.046 };
export function paperAt(x: number, y: number, z: number, ball: [number, number]) { paper.x = x; paper.z = z; paper.r = y > 0.14 ? -1 : Math.min(0.046, Math.max(0.001, Math.hypot(x - ball[0], z - ball[1]) - BALL.r - 0.002)); }
const posts: Post[] = [{ x: -0.86, z: -0.42, r: 0.134 }, paper, { x: CHAIR.p[0], z: CHAIR.p[2], r: 0.31 }];
// the rug is 8 mm high: the ball climbs its edge as a round thing does
const RUG = { x: 0.02, z: 0.34, w: 0.997, d: 0.607, a: 0.03, h: 0.0085 };
const into = (b: { x: number; z: number; a: number }, x: number, z: number) => { const c = Math.cos(b.a), s = Math.sin(b.a), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; };
export function floorAt(x: number, z: number) { const [u, v] = into(RUG, x, z), d = Math.hypot(Math.max(0, Math.abs(u) - RUG.w), Math.max(0, Math.abs(v) - RUG.d)); return d >= BALL.r ? 0 : Math.max(0, RUG.h - BALL.r + Math.sqrt(BALL.r ** 2 - d * d)); }

export const nearRug = (x: number, z: number) => { const [u, v] = into(RUG, x, z); return Math.abs(u) < RUG.w + 0.36 && Math.abs(v) < RUG.d + 0.36; };

export interface Roll { step: number; pos: Float32Array; turn: Float32Array; n: number; hits: { t: number; v: number }[]; end: [number, number]; time: number }
// one kick from x, z with speed vx, vz: the whole way until it lies still, sixty times a second
export function roll(x: number, z: number, vx: number, vz: number, open: boolean | 'opening' = false, q0: number[] = [0, 0, 0, 1]): Roll {
  const P: number[] = [], Q: number[] = [], hits: { t: number; v: number }[] = [], r = BALL.r + SKIN, all = [...boxes, cabinet(open === true ? 1 : 0)]; let y = floorAt(x, z) + BALL.r, vy = Math.min(0.75, Math.hypot(vx, vz) * 0.14), t = 0, [a, b, c, d] = q0, n = 0, wx = vz / BALL.r, wz = -vx / BALL.r;
  const push = (nx: number, nz: number, deep: number) => { x += nx * deep; z += nz * deep; const vn = vx * nx + vz * nz; if (vn >= 0) return; vx -= 1.62 * vn * nx; vz -= 1.62 * vn * nz; vx *= 0.95; vz *= 0.95; if (-vn > 0.12) { hits.push({ t, v: -vn }); vy = Math.max(vy, Math.min(0.8, -vn * 0.22)); } };
  for (let i = 0; i < 480 * 30; i++) {
    if (i % 8 === 0) { P.push(x, y, z); Q.push(a, b, c, d); n++; }
    const ground = floorAt(x, z) + BALL.r, down = y <= ground + 1e-5, v = Math.hypot(vx, vz);
    if (down && vy <= 0.02 && v < 0.012) break;
    // friction on the floor, a little more on the rug, next to none in the air
    if (down) { const s = Math.max(0, 1 - ((floorAt(x, z) > 0.004 ? 0.75 : 0.45) + 0.12 * v) * STEP / (v || 1)); vx *= s; vz *= s; wx = vz / BALL.r; wz = -vx / BALL.r; }
    x += vx * STEP; z += vz * STEP; vy -= G * STEP; y += vy * STEP; t += STEP;
    if (open === 'opening') all[all.length - 1] = cabinet(1 - (1 - Math.min(1, t / 0.7)) ** 3); // the drawer comes out exactly as the engine moves it
    for (let k = 0; k < 4; k++) {
      const x0 = R.x0 + SKIRT + r, x1 = R.x1 - SKIRT - r, z0 = R.z0 + SKIRT + r, z1 = R.z1 - 0.03 - r; if (z < z0) push(0, 1, z0 - z); if (x < x0) push(1, 0, x0 - x); if (x > x1) push(-1, 0, x - x1); if (z > z1) push(0, -1, z - z1);
      for (const o of all) { const [u, w] = into(o, x, z), cu = Math.max(-o.w, Math.min(o.w, u)), cw = Math.max(-o.d, Math.min(o.d, w)); let nu = u - cu, nw = w - cw, l = Math.hypot(nu, nw), deep = r - l; if (l > r) continue; if (l < 1e-9) { const px = o.w - Math.abs(u), pz = o.d - Math.abs(w); if (px < pz) { nu = Math.sign(u) || 1; nw = 0; deep = px + r; } else { nu = 0; nw = Math.sign(w) || 1; deep = pz + r; } l = 1; } nu /= l; nw /= l; const C = Math.cos(o.a), S = Math.sin(o.a); push(nu * C + nw * S, -nu * S + nw * C, deep); }
      for (const o of posts) { const dx = x - o.x, dz = z - o.z, l = Math.hypot(dx, dz) || 1e-9; if (o.r > 0 && l < o.r + r) push(dx / l, dz / l, o.r + r - l); }
    }
    const f = floorAt(x, z) + BALL.r; if (y < f) { y = f; vy = vy < -0.12 ? -vy * 0.55 : 0; }
    // it turns exactly as far as it rolls
    { const ex = wx * STEP / 2, ez = wz * STEP / 2, A = a + ex * d - ez * b, B = b + ez * a - ex * c, C = c + ez * d + ex * b, E = d - ex * a - ez * c, l = Math.hypot(A, B, C, E); a = A / l; b = B / l; c = C / l; d = E / l; }
  }
  P.push(x, floorAt(x, z) + BALL.r, z); Q.push(a, b, c, d); n++;
  return { step: 1 / 60, pos: Float32Array.from(P), turn: Float32Array.from(Q), n, hits, end: [x, z], time: (n - 1) / 60 };
}
// a kick a visitor can watch: any strength and direction, as long as the ball ends where it can be seen and reached again
export function kickFrom(x: number, z: number, open: boolean, q: number[], narrow = false, rnd = Math.random): Roll {
  let best: Roll | null = null, score = 1e9; const [x0, x1] = narrow ? [-0.3, 0.75] : [-0.55, 1.05];
  for (let i = 0; i < 40; i++) { const a = rnd() * Math.PI * 2, v = 1.1 + rnd() * 3.2, p = roll(x, z, Math.cos(a) * v, Math.sin(a) * v, open, q), [ex, ez] = p.end, off = Math.max(0, x0 - ex, ex - x1) + Math.max(0, -0.98 - ez, ez - 0.35) + (Math.hypot(ex - x, ez - z) < 0.25 ? 0.3 : 0) + (ez < -0.5 && ex > 1.05 ? 1 : 0); if (off < score) { score = off; best = p; } if (!off && p.hits.length) break; }
  return best!;
}
