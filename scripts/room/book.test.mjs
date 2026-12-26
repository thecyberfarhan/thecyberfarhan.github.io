// The books on the shelf (src/room/book.ts): whatever its size, a book is put together the way a book is
import test from 'node:test'; import assert from 'node:assert/strict'; import { bookShape, BOARD, OVER } from '../../src/room/book.ts';
test('thin or thick, the pages lie inside the boards and nothing sticks out', () => {
  for (const t of [0.008, 0.017, 0.022, 0.034, 0.05]) for (const h of [0.2, 0.26]) for (const [foot, squeezed] of [[false, false], [true, false], [false, true]]) {
    const dp = 0.145, F = bookShape(t, h, dp, { foot, squeezed }), box = (k, pick = () => true) => { let lo = 9, hi = -9; for (const f of F) if (pick(f)) for (const p of f.p) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); } return [lo, hi]; }, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
    for (const f of F) { assert.ok(f.p.flat().concat(f.n.flat(), f.uv.flat(), f.shade).every(Number.isFinite)); for (const n of f.n) assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6); }
    const [x0, x1] = box(0), [y0, y1] = box(1), [z0, z1] = box(2); near(x0, -t / 2); near(x1, t / 2); near(y0, 0); near(y1, h); near(z0, -dp); near(z1, 0);
    const page = (f) => f.side === 'page', [px0, px1] = box(0, page), [, py1] = box(1, page), [pz0, pz1] = box(2, page), board = Math.min(BOARD, t * 0.17); near(px1, t / 2 - board); near(px0, -px1); near(py1, h - OVER); near(pz0, -dp + OVER); assert.ok(pz1 < -board, 'the pages end behind the back');
    const u = F.filter((f) => f.side === 'spine').flatMap((f) => f.uv.map((q) => q[0])); assert.equal(Math.min(...u), 0); assert.equal(Math.max(...u), 1); assert.ok(F.length * 2 < 260, 'few enough triangles for a whole shelf');
  }
});
