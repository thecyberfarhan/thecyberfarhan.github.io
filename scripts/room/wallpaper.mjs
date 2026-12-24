// Renders the three FarhanOS wallpapers into public/room/. Only needed after changing dunes.c: npm run room:wallpaper
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
const here = new URL('.', import.meta.url).pathname, out = new URL('../../public/room/', import.meta.url).pathname, dir = mkdtempSync(join(tmpdir(), 'dunes-')), [w, h] = [1600, 1200];
execFileSync('cc', ['-O3', '-march=native', '-ffast-math', '-fopenmp', join(here, 'dunes.c'), '-o', join(dir, 'dunes'), '-lm'], { stdio: 'inherit' });
for (const [i, name] of ['dusk', 'night', 'day'].entries()) {
  const raw = join(dir, name); execFileSync(join(dir, 'dunes'), [raw, String(w), String(h), String(i)]);
  await sharp(readFileSync(raw), { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 78, effort: 6 }).toFile(join(out, `dunes-${name}.webp`));
}
rmSync(dir, { recursive: true });
