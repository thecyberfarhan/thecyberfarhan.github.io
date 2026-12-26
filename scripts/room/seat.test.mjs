// Sitting at the desk and getting up (src/room/seat.ts): the label, one step of the wheel, "Sit down", and the way between the two views against the real shapes
import test from 'node:test'; import assert from 'node:assert/strict'; import { shapes } from './shapes.mjs';
const { createSeat, deskView, roomView, before, chairAt, bulbTimes, project, ease, STEP, PAUSE, FLIGHT } = await import('../../src/room/seat.ts'), { CHAIR, BULBS } = await import('../../src/room/layout.ts');
const SHAPES = [0.46, 0.56, 0.75, 1, 1.33, 1.5, 1.6, 1.78, 2.23, 2.6], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), between = (a, b, k) => ({ p: mix(a.p, b.p, k), l: mix(a.l, b.l, k), fov: a.fov + (b.fov - a.fov) * k });
const visitor = () => { const log = []; let land; const seat = createSeat((to) => new Promise((r) => { log.push(to); land = async () => { r(); await null; await null; await null; }; }), () => log.push('computer')); return { seat, log, land: () => land() }; };

test('everybody starts at the desk, the label leads into the room and Sit down back', async () => {
  const { seat, log, land } = visitor(); assert.equal(seat.at, 'desk'); void seat.out(); assert.deepEqual(log, ['room']); assert.ok(seat.busy);
  assert.equal(await seat.out(), false, 'a second click on the way does nothing'); assert.equal(await seat.sit(), false); await land(); assert.equal(seat.at, 'room'); assert.ok(!seat.busy);
  void seat.sit(); await land(); assert.equal(seat.at, 'desk'); void seat.out(); await land(); assert.deepEqual(log, ['room', 'desk', 'room'], 'and it works again, as often as somebody likes');
});
test('one notch back gets up at once, one notch ahead goes to the computer', () => {
  for (const notch of [0.26, 0.3, 0.31]) { let v = visitor(); assert.equal(v.seat.zoom(-notch, 1000), true); assert.deepEqual(v.log, ['room']); v = visitor(); assert.equal(v.seat.zoom(notch, 1000), true); assert.deepEqual(v.log, ['computer']); }
});
test('the small steps of a trackpad add up to one, a trembling finger does nothing', () => {
  const v = visitor(); let n = 0; while (!v.log.length && n < 100) v.seat.zoom(-0.01, 1000 + 16 * n++); assert.deepEqual(v.log, ['room']); assert.ok(n * 0.01 <= STEP + 0.011, `it took ${n} steps`);
  const w = visitor(); for (let i = 0; i < 200; i++) w.seat.zoom(i % 2 ? 0.02 : -0.02, 1000 + 16 * i); assert.deepEqual(w.log, []);
});
test('one movement of the hand does one thing: what is left of it does not zoom the room, a new one does', async () => {
  const v = visitor(); let t = 1000; v.seat.zoom(-0.26, t); for (let i = 0; i < 40; i++) assert.equal(v.seat.zoom(-0.1, (t += 16)), true); await v.land(); for (let i = 0; i < 20; i++) assert.equal(v.seat.zoom(-0.05, (t += 16)), true, 'the wheel still runs on'); assert.deepEqual(v.log, ['room']);
  assert.equal(v.seat.zoom(0.26, (t += 16)), false, 'turned round: closer to things, as always in the room'); const w = visitor(); w.seat.zoom(-0.26, 0); await w.land(); assert.equal(w.seat.zoom(-0.26, PAUSE + 10), false, 'after a pause the room has its zoom');
  const u = visitor(); for (let i = 0; i < 30; i++) u.seat.zoom(0.26, 1000 + 30 * i); assert.deepEqual(u.log, ['computer'], 'a long turn towards the computer enters it once');
});
test('the chair and the bag are never in the picture at the desk, in any window, wherever the pointer is', (t) => {
  const parts = shapes().parts.filter((p) => p.id === 'chair' || p.id === 'bag'); assert.equal(parts.length, 2); let top = -99;
  for (const shape of SHAPES) { const v = deskView(shape), c = chairAt(0, v.p[2]), C = Math.cos(c.turn), N = Math.sin(c.turn), far = Math.min(1, Math.hypot(...v.p.map((x, i) => x - v.l[i])) / 3); for (const q0 of [v, before('desk', v)]) for (const sx of [-1, 0, 1]) for (const sy of [-1, 1]) { const q = { ...q0, p: [q0.p[0] + far * sx * 0.172, q0.p[1] + far * sy * 0.078, q0.p[2]] }; for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) { const x = p.pos[i] - CHAIR.p[0], z = p.pos[i + 2] - CHAIR.p[2], s = project([CHAIR.p[0] + x * C + z * N, p.pos[i + 1], CHAIR.p[2] + c.z - x * N + z * C], q, shape); if (s && Math.abs(s[0]) < 1.05) top = Math.max(top, s[1]); } } }
  t.diagnostic(`the highest point is at ${top.toFixed(2)}, the picture ends at -1`); assert.ok(top < -1.1);
});
test('the whole monitor is in the picture at the desk, above the button, in every window', () => { const m = shapes().parts.find((p) => p.id === 'computer'); for (const shape of SHAPES) { let lo = [9, 9], hi = [-9, -9]; for (let i = 0; i < m.pos.length; i += 3) { const s = project([m.pos[i], m.pos[i + 1], m.pos[i + 2]], deskView(shape), shape); for (const k of [0, 1]) { lo[k] = Math.min(lo[k], s[k]); hi[k] = Math.max(hi[k], s[k]); } } assert.ok(lo[0] > -0.97 && hi[0] < 0.97 && hi[1] < 0.8 && lo[1] > -0.6, `${shape}: ${[...lo, ...hi].map((v) => v.toFixed(2))}`); } });
test('nothing is in the way of the flight, up or down, and the chair is never where the eye is', (t) => {
  const S = shapes((id) => id === 'chair' || id === 'bag'), M = shapes((id) => id !== 'chair' && id !== 'bag'); let least = 9, own = 9;
  for (const shape of SHAPES) { const a = deskView(shape), b = roomView(shape); for (let i = 0; i <= 240; i++) { const k = i / 240, e = between(a, b, ease(k)).p; least = Math.min(least, S.gap(e).d); /* seen from the chair */ const c = chairAt(Math.min(1, k / 0.94), a.p[2]), C = Math.cos(c.turn), N = Math.sin(c.turn), x = e[0] - CHAIR.p[0], z = e[2] - CHAIR.p[2] - c.z; own = Math.min(own, M.gap([CHAIR.p[0] + x * C - z * N, e[1], CHAIR.p[2] + x * N + z * C]).d); } }
  t.diagnostic(`at least ${(least * 100).toFixed(0)} cm to things and ${(own * 100).toFixed(0)} cm to the chair (12 is as far as this looks)`); assert.ok(least > 0.1 && own > 0.1);
});
test('the chair ends exactly in its own place and never leaps', () => { const end = chairAt(1, 0.2); assert.ok(Math.abs(end.z) < 1e-12 && Math.abs(end.turn) < 1e-12); for (const eye of [0.2, 0.5]) { let was = chairAt(0, eye); for (let i = 1; i <= 160; i++) { const c = chairAt(i / 160, eye); assert.ok(Math.abs(c.z - was.z) < 0.02 && Math.abs(c.turn - was.turn) < 0.08); was = c; } } });
test('every bulb comes on once, one after another, as it comes into the picture', (t) => {
  for (const shape of SHAPES) { const a = deskView(shape), b = roomView(shape), T = bulbTimes(a, b, shape), sorted = [...T].sort((x, y) => x - y); assert.equal(T.length, BULBS.length); assert.ok(T.every(Number.isFinite)); for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] > 0.044);
    assert.ok(BULBS.every((c) => { const s = project(c, a, shape); return !s || Math.abs(s[0]) > 1 || s[1] > 1; }), `${shape}: no bulb can be seen from the desk`); BULBS.forEach((c, n) => { const s = project(c, between(a, b, ease(Math.max(0, T[n] - 0.05) / FLIGHT)), shape), end = project(c, b, shape); if (end && Math.abs(end[0]) < 0.97 && Math.abs(end[1]) < 0.97) assert.ok(s && Math.abs(s[0]) < 1.1 && Math.abs(s[1]) < 1.1, `${shape}: bulb ${n} came on out of sight`); }); assert.ok(sorted.at(-1) < FLIGHT + 1.1, `${shape}: the last one at ${sorted.at(-1).toFixed(2)} s`); if (shape === 1.6 || shape === 0.46) t.diagnostic(`${shape}: from ${sorted[0].toFixed(2)} to ${sorted.at(-1).toFixed(2)} s of ${FLIGHT}`); }
});
