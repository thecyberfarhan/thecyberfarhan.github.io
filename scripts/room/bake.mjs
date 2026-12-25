// Works out the light for /room/ and writes public/room/. Run it after changing src/room/scene.ts or layout.ts:
//   npm run room:bake            full quality (several minutes)
//   npm run room:bake -- 8 1024  quick look: 8 samples, half-size map
// Needs a C compiler with OpenMP (cc). Books, papers and screens are drawn live, so new writeups never need a new bake.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir, cpus } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { buildRoom } from '../../src/room/scene.ts';
import { pack, MAT } from '../../src/room/geo.ts';
import { LM, SUN_DIR, WIN, BULB, SHELF as S, ROOM, MON, DOOR, BULBS } from '../../src/room/layout.ts';

const spp = Number(process.argv[2] ?? 160), size = Number(process.argv[3] ?? LM), scale = size / LM;
const here = new URL('.', import.meta.url).pathname, out = new URL('../../public/room/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const b = buildRoom();
const rects = pack(b.charts, LM);
if (scale !== 1) for (let i = 0; i < rects.length; i++) rects[i] = i % 4 < 2 ? Math.floor(rects[i] * scale) : Math.max(2, Math.floor(rects[i] * scale));

// average colour of each drawing in the art atlas, close enough for bounced light
const ART_AVG = [0.42, 0.33, 0.24];
const pos = [], alb = [], flag = [], tex = { i: [], p: [], n: [] };
for (const p of b.parts) {
  for (let t = 0; t < p.idx.length; t += 3) {
    if (p.ghost || p.loose) break;
    const v = [p.idx[t], p.idx[t + 1], p.idx[t + 2]]; if (b.charts[p.chart[v[0]]].open) continue;
    for (const k of v) pos.push(p.pos[k * 3], p.pos[k * 3 + 1], p.pos[k * 3 + 2]);
    const m = p.mat[v[0] * 4]; const c = m === MAT.art ? ART_AVG : [0, 1, 2].map((q) => p.col[v[0] * 3 + q]); alb.push(...c); flag.push(m === MAT.glow ? 1 : 0);
  }
}
b.charts.forEach((c, ci) => {
  const p = b.parts[c.part]; if (p.hidden) return;
  const [x0, y0, w, h] = rects.subarray(ci * 4, ci * 4 + 4), done = new Uint8Array(w * h);
  for (let t = c.i0; t < c.i1; t += 3) {
    const v = [p.idx[t], p.idx[t + 1], p.idx[t + 2]], U = v.map((k) => [p.lm[k * 2] * (w - 1), p.lm[k * 2 + 1] * (h - 1)]);
    const det = (U[1][0] - U[0][0]) * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * (U[1][1] - U[0][1]); if (Math.abs(det) < 1e-12) continue;
    const lo = (a) => Math.max(0, Math.ceil(Math.min(...U.map((q) => q[a])) - 1e-4)), hi = (a, m) => Math.min(m - 1, Math.floor(Math.max(...U.map((q) => q[a])) + 1e-4));
    for (let y = lo(1); y <= hi(1, h); y++) for (let x = lo(0); x <= hi(0, w); x++) {
      if (done[y * w + x]) continue;
      const b1 = ((x - U[0][0]) * (U[2][1] - U[0][1]) - (U[2][0] - U[0][0]) * (y - U[0][1])) / det, b2 = ((U[1][0] - U[0][0]) * (y - U[0][1]) - (x - U[0][0]) * (U[1][1] - U[0][1])) / det, b0 = 1 - b1 - b2;
      if (b0 < -1e-3 || b1 < -1e-3 || b2 < -1e-3) continue;
      done[y * w + x] = 1; const mix = (A, q) => A[v[0] * 3 + q] * b0 + A[v[1] * 3 + q] * b1 + A[v[2] * 3 + q] * b2;
      const n = [mix(p.nor, 0), mix(p.nor, 1), mix(p.nor, 2)], l = Math.hypot(...n) || 1;
      // a point exactly on an outer wall could look outside, so keep every point just inside the room
      const o = c.open ?? [0, 0, 0], X = mix(p.pos, 0) + o[0], Y = mix(p.pos, 1) + o[1], Z = mix(p.pos, 2) + o[2], inWin = Y > WIN.y0 - 0.03 && Y < WIN.y1 + 0.03 && Z > WIN.z0 - 0.03 && Z < WIN.z1 + 0.03;
      tex.i.push((y0 + y) * size + x0 + x); tex.p.push(Math.min(ROOM.x1 - 0.002, inWin ? X : Math.max(ROOM.x0 + 0.002, X)), Math.max(0.0005, Y), Math.max(ROOM.z0 + 0.002, Z)); tex.n.push(n[0] / l, n[1] / l, n[2] / l);
    }
  }
});
// area lights: a strip under each upper shelf and the string of bulbs, the open door behind the visitor, then the monitor glass
const strip = (y) => [S.x0 + 0.06, y - 0.033, ROOM.z0 + S.depth - 0.036, S.x1 - S.x0 - 0.12, 0, 0, 0, 0, 0.012, 0, -1, 0];
const cs = Math.cos(MON.yaw), sn = Math.sin(MON.yaw), [sw, sh] = MON.scr, at = (x, y, z) => [MON.pos[0] + x * cs + z * sn, MON.pos[1] + y, MON.pos[2] - x * sn + z * cs];
const c0 = at(-sw / 2, MON.cy - sh / 2, MON.cz + 0.004);
const rectsL = [strip(S.y[1]), strip(S.y[2]), ...BULBS.map((p) => [...p, 0, 0, 0, 0, 0, 0, 0.00045, 0, 0]), [DOOR.x0, 0.02, ROOM.z1 - 0.01, DOOR.x1 - DOOR.x0, 0, 0, 0, DOOR.h, 0, 0, 0, -1], [...c0, sw * cs, 0, -sw * sn, 0, sh, 0, sn, 0, cs]];
const l = Math.hypot(...SUN_DIR);
const f32 = (a) => Buffer.from(new Float32Array(a).buffer), i32 = (a) => Buffer.from(new Int32Array(a).buffer);
const dir = mkdtempSync(join(tmpdir(), 'room-bake-'));
writeFileSync(join(dir, 'scene.bin'), Buffer.concat([
  i32([flag.length, tex.i.length, size, size, b.charts.length, rectsL.length]),
  f32([...SUN_DIR.map((x) => x / l), WIN.x, WIN.y0, WIN.y1, WIN.z0, WIN.z1, ...BULB, 0.024]), f32(rectsL.flat()),
  f32(pos), f32(alb), i32(flag), i32(tex.i), f32(tex.p), f32(tex.n), i32([...rects]),
]));
console.log(`${flag.length} triangles, ${tex.i.length} texels, ${spp} samples`);
execFileSync('cc', ['-O3', '-march=native', '-ffast-math', '-fopenmp', join(here, 'bake.c'), '-o', join(dir, 'bake'), '-lm'], { stdio: 'inherit' });
execFileSync(join(dir, 'bake'), [join(dir, 'scene.bin'), join(dir, 'out.bin'), String(spp)], { stdio: 'inherit', env: { ...process.env, OMP_NUM_THREADS: String(Math.max(1, cpus().length - 1)) } });
const raw = readFileSync(join(dir, 'out.bin')), d = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4), px = size * size;
// each light becomes one picture, stored as square roots so dark corners keep their detail
const names = ['sun', 'sky', 'strip', 'crt', 'door', 'lamp'], meta = { size, scale: {} };
for (const [k, name] of names.entries()) {
  const ch = name === 'lamp' ? 3 : 1, vals = [];
  for (const i of tex.i) if (i % 5 === 0) vals.push(d[i * 8 + k + (ch === 3 ? 1 : 0)]);
  vals.sort((x, y) => x - y); const top = Math.max(1e-4, vals[Math.floor(vals.length * 0.9985)]); meta.scale[name] = +top.toFixed(5);
  const buf = Buffer.alloc(px * ch); for (let i = 0; i < px; i++) for (let c = 0; c < ch; c++) buf[i * ch + c] = Math.min(255, Math.round(255 * Math.sqrt(Math.max(0, d[i * 8 + k + c]) / top)));
  let img = sharp(buf, { raw: { width: size, height: size, channels: ch } }); if (ch === 1) img = img.toColourspace('b-w');
  await img.webp({ quality: 88, effort: 5, smartSubsample: true }).toFile(join(out, `light-${name}.webp`));
}
writeFileSync(join(out, 'charts.bin'), Buffer.from(rects.buffer, rects.byteOffset, rects.byteLength));
writeFileSync(new URL('../../src/room/bake.json', import.meta.url), JSON.stringify({ ...meta, charts: b.charts.length }) + '\n');
rmSync(dir, { recursive: true }); // only now: everything above is on disk
console.log(meta);
