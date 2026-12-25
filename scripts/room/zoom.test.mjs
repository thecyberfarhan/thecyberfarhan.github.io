// Coming closer (src/room/zoom.ts) against the real shapes of the room: never into or through anything, and all the way out is the starting view
import test from 'node:test'; import assert from 'node:assert/strict'; import { shapes } from './shapes.mjs';
const { createZoom } = await import('../../src/room/zoom.ts'), S = shapes(), HOME = [0.52, 1.8, 2.62], LOOK = [-0.05, 0.78, -0.9]; const SMALL = S.parts.filter((p) => !p.hidden && !p.ghost && p.pos.length).map((p) => [0, 1].map((e) => [0, 1, 2].map((k) => { let v = e ? -9 : 9; for (let i = k; i < p.pos.length; i += 3) v = e ? Math.max(v, p.pos[i]) : Math.min(v, p.pos[i]); return v; }))).filter(([lo, hi]) => Math.max(...hi.map((v, k) => v - lo[k])) < 0.62); let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
const f = norm(LOOK.map((v, i) => v - HOME[i])), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), T = Math.tan((25 * Math.PI) / 180), line = (x, y, turn = 0) => { const d = norm(f.map((v, i) => v + r[i] * (x * T * 1.78 + turn) + u[i] * y * T)); return d; };
for (const least of [0.36, 0.6]) test(`300 visitors who scroll at random, stopping ${least} m before things`, (t) => {
  let near = 9, what = '', moves = 0, deepest = 9; for (let v = 0; v < 300; v++) {
    const z = createZoom((a, d, far) => S.cast(a, d, far), () => HOME, () => SMALL); let turn = 0, x = rnd() * 2 - 1, y = rnd() * 1.6 - 0.8;
    for (let i = 0; i < 40; i++) {
      if (rnd() < 0.2) { x = rnd() * 2 - 1; y = rnd() * 1.6 - 0.8; } if (rnd() < 0.1) turn = rnd() * 1.5 - 0.7; const eye = z.eye(), h = S.cast(eye, line(x, y, turn), 9);
      if (rnd() < 0.2) z.by(-0.3, null, least); else z.by(0.26, h && h.at, least);
      for (let k = 0; k < 4; k++) { z.step(1 / 30); const g = S.gap(z.eye()); moves++; if (g.d < near) { near = g.d; what = g.id; } } if (h) deepest = Math.min(deepest, h.far);
    }
    for (let i = 0; i < 60; i++) { z.by(-0.4, null, least); for (let k = 0; k < 4; k++) { z.step(1 / 30); const g = S.gap(z.eye()); if (g.d < near) { near = g.d; what = g.id; } } } for (let k = 0; k < 90; k++) z.step(1 / 30);
    assert.deepEqual(z.eye(), HOME, 'all the way out is the starting view, to the last digit'); assert.equal(z.s, 0);
  }
  t.diagnostic(`${moves} moments, never nearer than ${(near * 1000).toFixed(0)} mm to anything (${what}), looked at things from ${(deepest * 100).toFixed(0)} cm`); assert.ok(near > 0.043, /* the picture begins 42 mm from the eye in its corners */ `the eye came within ${(near * 1000).toFixed(0)} mm of ${what}`);
});
test('the things he named come close enough to read', (t) => { for (const id of ['tapebox', 'books-light1', 'note1', 'cert', 'poster', 'now', 'game2', 'radio', 'phone']) { const p = S.parts.find((q) => q.id === id); if (!p) continue; const c = [0, 1, 2].map((k) => { let lo = 9, hi = -9; for (let i = k; i < p.pos.length; i += 3) { lo = Math.min(lo, p.pos[i]); hi = Math.max(hi, p.pos[i]); } return (lo + hi) / 2; }); const z = createZoom((a, d, far) => S.cast(a, d, far), () => HOME, () => SMALL); let far = 9; for (let i = 0; i < 25; i++) { const e = z.eye(), d = norm(c.map((v, k) => v - e[k])), h = S.cast(e, d, 9); if (!h) break; far = h.far; if (!z.by(0.26, h.at, 0.36)) break; z.step(1, true); } t.diagnostic(`${id}: ${(far * 100).toFixed(0)} cm`); assert.ok(far < 0.75, `${id} stays ${far.toFixed(2)} m away`); } });
