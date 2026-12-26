// The crumpled paper and the bin (a file of its own, so that it runs beside the throws in paper.test.mjs)
import test from 'node:test'; import assert from 'node:assert/strict'; import { shapes, sub } from './shapes.mjs';
import { createPaper, outermost, inBin, overBin, BIN, PAPER } from '../../src/room/paper.ts';
const world = shapes((id) => id === 'paper'), part = world.parts.find((p) => p.id === 'paper'), corners = []; for (let i = 0; i < part.pos.length; i += 3) corners.push(sub([part.pos[i], part.pos[i + 1], part.pos[i + 2]], PAPER.home));
// only what stands within reach of the bin
const near = (p) => [0, 1, 2].every((k) => { let lo = 9, hi = -9; for (let i = k; i < p.pos.length; i += 3) { lo = Math.min(lo, p.pos[i]); hi = Math.max(hi, p.pos[i]); } const c = [BIN.x, 0.25, BIN.z][k]; return lo < c + 0.4 && hi > c - 0.4; });
const solids = world.parts.filter((p) => !p.hidden && !p.ghost && p.id !== 'paper' && near(p)).map((p) => ({ id: p.id, pos: p.pos, idx: p.idx, p: [0, 0, 0], q: [0, 0, 0, 1] })), outer = outermost(corners), fresh = () => createPaper(outer, () => solids);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, r = (a, b) => a + rnd() * (b - a), rest = (P) => { for (let t = 0; P.s.awake && t < 20; t += 1 / 60) P.step(1 / 60); };
test('dropped over the bin it stays in the bin, on top of the others', () => { let n = 0, high = 0; for (let i = 0; i < 100; i++) { const P = fresh(); P.put(overBin); P.throw([r(-0.1, 0.1), 0, r(-0.1, 0.1)], [r(-3, 3), r(-3, 3), r(-3, 3)]); rest(P); if (inBin(P.s.c)) n++; if (P.s.c[1] > 0.2) high++; } assert.ok(n >= 95, `only ${n} of 100`); assert.ok(high >= 95, `${100 - high} of 100 slipped down between the others, where nobody sees them`); });
test('there is room for it above the bin', () => assert.ok(fresh().clear(overBin)));
