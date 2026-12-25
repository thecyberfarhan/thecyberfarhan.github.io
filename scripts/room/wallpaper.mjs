// Renders the desktop scene into public/room/: the lawn, the eight 3D desktop objects and the spare dunes wallpaper.
// Only needed after changing meadow.c, meadow-objects.h or dunes.c. All of it takes about 20 minutes:
//   npm run room:wallpaper                 npm run room:wallpaper -- lab bin      npm run room:wallpaper -- lawn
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
if (want('lawn')) { const raw = join(dir, 'lawn'); execFileSync(join(dir, 'meadow'), [raw, String(W), String(H), '25']); const im = () => sharp(readFileSync(raw), { raw: { width: W, height: H, channels: 3 } }); await im().webp({ quality: 76, effort: 6 }).toFile(join(out, 'meadow.webp')); await im().resize(1200).webp({ quality: 70, effort: 6 }).toFile(join(out, 'meadow-small.webp')); console.log('lawn'); }
if (want('dunes')) { cc('dunes'); const raw = join(dir, 'dunes.raw'); execFileSync(join(dir, 'dunes'), [raw, '1600', '1200', '0']); await sharp(readFileSync(raw), { raw: { width: 1600, height: 1200, channels: 3 } }).webp({ quality: 74, effort: 6 }).toFile(join(out, 'dunes.webp')); console.log('dunes'); }
rmSync(dir, { recursive: true });
