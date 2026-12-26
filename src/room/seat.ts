// Where the visitor is: sitting at the desk, where everybody starts, or standing in the room. Here are both views, the way of the chair and of the small
// bulbs between them, and what the label, one step of the wheel and "Sit down" do. Plain sums without any drawing, so scripts/room/seat.test.mjs can try them
import { CHAIR, BULBS } from './layout.ts';
import type { P3 } from './geo.ts';
import type { Pose } from './engine.ts';
export type Seat = 'desk' | 'room';

// ---- the two views, for a window of this shape (width by height)
export const upright = (shape: number) => shape < 0.85;
export const deskView = (shape: number): Pose => upright(shape) ? { p: [0.045, 1.3, 0.5], l: [-0.03, 1.09, -0.93], fov: 62 } : shape < 1.45 ? { p: [0.05, 1.24, 0.26], l: [-0.03, 1.01, -0.93], fov: 57 } : { p: [0.05, 1.22, 0.2], l: [-0.03, 0.99, -0.93], fov: 56 };
export const roomView = (shape: number): Pose => upright(shape) ? { p: [0.12, 1.44, 2.5], l: [-0.08, 1.12, -0.95], fov: 60 } : { p: [0.52, 1.8, 2.62], l: [-0.05 + Math.max(0, 1.5 - shape) * 0.05, 0.78, -0.9], fov: shape < 1.35 ? 56 : 50 };
// the page opens a little behind the first view and moves in
export const before = (at: Seat, q: Pose): Pose => (at === 'room' ? { p: [q.p[0] + 0.12, q.p[1] + 0.05, 2.62], l: q.l, fov: q.fov + 5 } : { p: [q.p[0] + 0.02, q.p[1] + 0.05, q.p[2] + 0.08], l: q.l, fov: q.fov + 3 });
// how every flight starts and ends softly
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

// ---- the chair. Whoever sits on it has its back behind him, so it cannot be seen from the desk. When he gets up it rolls back a little, turns, and
// stands where it always stood. k: 0 sitting, 1 standing. How far it is from its own place (towards the visitor), and how far it is turned
export const chairAt = (k: number, eyeZ: number, roll = 0.16) => { const e = ease(k), s = Math.sin(Math.PI * k); return { z: (eyeZ - CHAIR.p[2] + 0.02) * (1 - e) + roll * s * s, turn: (Math.PI - CHAIR.yaw) * (1 - e) }; };

// ---- the small bulbs: each one lights up when it comes into the picture, one after another, also when several come in at once
export const FLIGHT = 2.8, BEAT = 0.045;
export function bulbTimes(a: Pose, b: Pose, shape: number, d = FLIGHT, path = ease): number[] {
  const seen = BULBS.map(() => Infinity), mix = (x: P3, y: P3, k: number) => x.map((v, i) => v + (y[i] - v) * k) as P3; let last = 0;
  for (let i = 0; i <= 140; i++) { const k = path(i / 140), q: Pose = { p: mix(a.p, b.p, k), l: mix(a.l, b.l, k), fov: a.fov + (b.fov - a.fov) * k }; BULBS.forEach((c, n) => { if (seen[n] === Infinity && inView(c, q, shape)) seen[n] = last = (i / 140) * d; }); }
  // those that stay outside (a phone does not see the ends of the string) come on with the others
  const order = seen.map((t, n) => [t === Infinity ? last : t, Math.abs(BULBS[n][0] - b.l[0]), n]).sort((x, y) => x[0] - y[0] || x[1] - y[1]), out: number[] = []; let t = -1; for (const [at, , n] of order) out[n] = t = Math.max(at, t + BEAT); return out;
}
// where a point is in the picture: -1 to 1 from left to right and from bottom to top, null behind the eye
export function project(c: P3, q: Pose, shape: number): [number, number] | null {
  const f = [0, 1, 2].map((i) => q.l[i] - q.p[i]), n = Math.hypot(...f), [x, y, z] = f.map((v) => v / n), h = Math.hypot(x, z), r = [-z / h, 0, x / h], u = [-r[2] * y, r[2] * x - r[0] * z, r[0] * y], v = [0, 1, 2].map((i) => c[i] - q.p[i]), dot = (m: number[]) => m[0] * v[0] + m[1] * v[1] + m[2] * v[2], deep = dot([x, y, z]), t = Math.tan((q.fov * Math.PI) / 360) * deep;
  return deep > 0.04 ? [dot(r) / (t * shape), dot(u) / t] : null;
}
const inView = (c: P3, q: Pose, shape: number) => { const s = project(c, q, shape); return !!s && Math.abs(s[0]) < 0.99 && Math.abs(s[1]) < 0.985; };

// ---- getting up and sitting down. go() does the moving and is done when the visitor has arrived; computer() is what lies ahead of the desk
export const STEP = 0.09, PAUSE = 220;
export function createSeat(go: (to: Seat) => Promise<unknown>, computer: () => void) {
  let at: Seat = 'desk', busy = false, sum = 0, last = -1e9, spent = false;
  const move = async (to: Seat) => { if (busy || at === to) return false; busy = true; at = to; try { await go(to); } finally { busy = false; } return true; };
  return {
    get at() { return at; }, get busy() { return busy; },
    // a link to something that cannot be seen from the desk starts in the room
    start(where: Seat) { at = where; },
    out: () => move('room'), sit: () => move('desk'),
    // One step of the wheel, a pinch or the minus key: back means up from the desk, at once; ahead means to the computer. The small steps of a trackpad
    // add up to one. What is left of the same movement of the hand does nothing more, until the hand rests. True: used up here. False: the room may zoom
    zoom(amount: number, now: number): boolean {
      if (now - last > PAUSE) { sum = 0; spent = false; } last = now; if (busy) return (spent = true); if (at === 'room') { if (spent && amount > 0) spent = false; return spent; } if (spent) return true;
      if (sum * amount < 0) sum = 0; sum += amount; if (Math.abs(sum) < STEP) return true; spent = true; if (sum < 0) void move('room'); else computer(); return true;
    },
  };
}
