// The needle keeps the published tempo of a song and depends on nothing but the place in it
import test from 'node:test'; import assert from 'node:assert/strict'; const { pulse } = await import('../../src/room/pulse.ts'), { CASSETTES } = await import('../../src/room/tapes.ts');
const beats = (bpm, secs = 60) => { let n = 0, was = pulse(0, bpm), up = false; for (let ms = 0; ms < secs * 1000; ms += 4) { const v = pulse(ms, bpm); if (v - was > 0.25 && !up) { n++; up = true; } if (v < was) up = false; was = v; } return n; };
test('every song with a tempo beats at that tempo', () => { let n = 0; for (const c of CASSETTES) for (const s of c.songs) { if (!s.bpm) continue; n++; const want = s.bpm > 150 ? s.bpm / 2 : s.bpm, got = beats(s.bpm) + 1; assert.ok(Math.abs(got - want) <= 1.5, `${s.title}: ${got} beats in a minute, not ${want}`); } assert.ok(n >= 15); });
test('two songs with another tempo do not move alike', () => { let d = 0; for (let ms = 0; ms < 20000; ms += 50) d += Math.abs(pulse(ms, 90) - pulse(ms, 128)); assert.ok(d / 400 > 0.08); });
test('without a known tempo there is no beat', () => { assert.equal(beats(undefined), 0); });
test('always between nothing and full', () => { for (let ms = 0; ms < 300000; ms += 37) for (const b of [undefined, 76, 125, 166]) { const v = pulse(ms, b); assert.ok(v >= 0 && v <= 1); assert.equal(v, pulse(ms, b)); } });
