// Renders the pieces of the live desktop into public/room/: the eight 3D objects, the lawn without its sky, nine clouds,
// the colours of the sky, and the spare dunes wallpaper. The browser puts them together and moves them (src/room/os/live.ts).
// Only needed after changing meadow.c, meadow-objects.h or dunes.c. All of it takes about 20 minutes:
//   npm run room:wallpaper                 npm run room:wallpaper -- lab bin      npm run room:wallpaper -- lawn sky clouds
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
const here = new URL('.', import.meta.url).pathname, out = new URL('../../public/room/', import.meta.url).pathname, map = new URL('../../src/room/os/scene.json', import.meta.url), dir = mkdtempSync(join(tmpdir(), 'wall-')), [W, H] = [1920, 1200];
const OBJECTS = ['about', 'resume', 'projects', 'writeups', 'labs', 'games', 'contact', 'bin'], pick = process.argv.slice(2), want = (n) => !pick.length || pick.includes(n);
const cc = (p) => execFileSync('cc', ['-O3', '-march=native', '-ffast-math', '-fopenmp', join(here, p + '.c'), '-o', join(dir, p), '-lm'], { stdio: 'inherit' });
cc('meadow'); const at = existsSync(map) ? JSON.parse(readFileSync(map, 'utf8')) : { w: W, h: H, items: {} };
for (const [i, name] of OBJECTS.entries()) if (want(name)) {
  const raw = join(dir, name), c = JSON.parse(execFileSync(join(dir, 'meadow'), [raw, String(W), String(H), '36', String(i + 1)]).toString()), d = readFileSync(raw);
  // cut away the empty edge, and remember where the solid part is (for clicks and the selection glow)
  let a = [c.w, c.h, 0, 0], s = [c.w, c.h, 0, 0]; for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { const o = (y * c.w + x) * 4, g = (b) => { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x + 1); b[3] = Math.max(b[3], y + 1); }; if (d[o + 3] > 14) g(a); if (d[o + 3] > 200 && d[o] + d[o + 1] + d[o + 2] > 60) g(s); }
  await sharp(d, { raw: { width: c.w, height: c.h, channels: 4 } }).extract({ left: a[0], top: a[1], width: a[2] - a[0], height: a[3] - a[1] }).webp({ quality: 84, alphaQuality: 85, effort: 6 }).toFile(join(out, `icon-${name}.webp`));
  at.items[name] = { x: c.x + a[0], y: c.y + a[1], w: a[2] - a[0], h: a[3] - a[1], solid: [s[0] - a[0], s[1] - a[1], s[2] - s[0], s[3] - s[1]], foot: [Math.round(c.fx - c.x - a[0]), Math.round(c.fy - c.y - a[1])] }; writeFileSync(map, JSON.stringify(at) + '\n'); console.log(name, at.items[name]);
}
const save = () => writeFileSync(map, JSON.stringify(at) + '\n'), run = (n, w, spp, what) => { const raw = join(dir, n); execFileSync(join(dir, 'meadow'), [raw, String(w), String(H), String(spp), what]); return readFileSync(raw); };
if (want('sky')) { const d = run('sky', 8, 4, 'sky'), at1 = (y) => '#' + [0, 1, 2].map((k) => d[(y * 8 + 4) * 3 + k].toString(16).padStart(2, '0')).join(''); at.sky = Array.from({ length: 13 }, (_, i) => at1(Math.round((i / 12) * H * 0.58))); save(); console.log('sky', at.sky); }
if (want('lawn')) {
  const d = run('lawn', W, 25, 'lawn'); let top = 0; while (top < H && !Array.from({ length: W }, (_, x) => d[(top * W + x) * 4 + 3]).some((a) => a > 8)) top++; at.lawn = { y: top, h: H - top }; save();
  await sharp(d, { raw: { width: W, height: H, channels: 4 } }).extract({ left: 0, top, width: W, height: H - top }).webp({ quality: 74, alphaQuality: 90, effort: 6 }).toFile(join(out, 'lawn.webp')); console.log('lawn', at.lawn);
}
// clouds are drawn on a wider picture, so the ones that stick out at the sides are complete when they drift in
if (want('clouds')) { const CW = 3600, off = (CW - W) / 2; at.clouds = []; for (let i = 1; i <= 9; i++) {
  const d = run('cloud', CW, 16, 'cloud' + i), a = [CW, H, 0, 0]; for (let y = 0; y < H; y++) for (let x = 0; x < CW; x++) if (d[(y * CW + x) * 4 + 3] > 10) { a[0] = Math.min(a[0], x); a[1] = Math.min(a[1], y); a[2] = Math.max(a[2], x + 1); a[3] = Math.max(a[3], y + 1); }
  await sharp(d, { raw: { width: CW, height: H, channels: 4 } }).extract({ left: a[0], top: a[1], width: a[2] - a[0], height: a[3] - a[1] }).webp({ quality: 72, alphaQuality: 80, effort: 6 }).toFile(join(out, `cloud-${i}.webp`)); at.clouds.push({ x: a[0] - off, y: a[1], w: a[2] - a[0], h: a[3] - a[1] }); save(); console.log('cloud', i, at.clouds.at(-1));
} }
if (want('dunes')) { cc('dunes'); const raw = join(dir, 'dunes.raw'); execFileSync(join(dir, 'dunes'), [raw, '1600', '1200', '0']); await sharp(readFileSync(raw), { raw: { width: 1600, height: 1200, channels: 3 } }).webp({ quality: 74, effort: 6 }).toFile(join(out, 'dunes.webp')); console.log('dunes'); }
rmSync(dir, { recursive: true });
