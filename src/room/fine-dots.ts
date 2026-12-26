// The picture behind the close-up detail (fine.ts), only numbers. It takes a few tenths of a second, so it is worked out in a worker (fine.worker.ts)
// r: wood, long fibres and short open pores. g: grains of cork, each with its own shade and a dark gap round it. b: paper, sharp creases and soft fibres. a: a plain fine grain
export function fineDots(n: number) {
  const d = new Uint8Array(n * n * 4); let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const noise = (cx: number, cy: number) => { const g = Float32Array.from({ length: cx * cy }, rnd), i0 = new Uint16Array(n), i1 = new Uint16Array(n), k = new Float32Array(n); for (let x = 0; x < n; x++) { const f = (x / n) * cx, i = Math.floor(f), t = f - i; i0[x] = i; i1[x] = (i + 1) % cx; k[x] = t * t * (3 - 2 * t); } let row = -1, a = 0, b = 0, m = 0; return (x: number, y: number) => { if (y !== row) { row = y; const f = (y / n) * cy, i = Math.floor(f), t = f - i; a = i * cx; b = ((i + 1) % cy) * cx; m = t * t * (3 - 2 * t); } const p = i0[x], q = i1[x], w = k[x], u = g[a + p] + (g[a + q] - g[a + p]) * w; return u + (g[b + p] + (g[b + q] - g[b + p]) * w - u) * m; }; };
  const w1 = noise(7, n >> 3), w2 = noise(22, n >> 1), w3 = noise(3, 26), c1 = noise(31, 31), c2 = noise(29, 29), c3 = noise(90, 90), f1 = noise(n >> 3, n >> 3), f2 = noise(n >> 1, n >> 1), f3 = noise(n >> 2, n >> 4);
  const Q = 34, cells = Float32Array.from({ length: Q * Q * 3 }, rnd), q = n / Q, F = 13, folds = Float32Array.from({ length: F * F * 5 }, rnd), p = n / F;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4, e = c3(x, y) - 0.5, gx = x / q + (c1(x, y) - 0.5) * 0.62 + e * 0.55, gy = y / q + (c2(x, y) - 0.5) * 0.62 - e * 0.55, cx = Math.floor(gx), cy = Math.floor(gy); d[i] = 255 * (0.36 * w1(x, y) + 0.34 * w2(x, y) + 0.3 * w3(x, y));
      let a = 9, b = 9, who = 0; for (let v = cy - 1; v <= cy + 1; v++) for (let u = cx - 1; u <= cx + 1; u++) { const k = (((v + Q) % Q) * Q + ((u + Q) % Q)) * 3, X = u + cells[k] - gx, Y = v + cells[k + 1] - gy, r = X * X + Y * Y; if (r < a) { b = a; a = r; who = k; } else if (r < b) b = r; } const gap = Math.sqrt(b) - Math.sqrt(a), f = f1(x, y), g = f2(x, y); d[i + 1] = 255 * Math.min(1, gap * 3.2 + 0.58) * (0.2 + 0.62 * cells[who + 2] + 0.18 * f);
      // creased paper: many small flat pieces, each tilted its own way, that meet in sharp edges
      let low = 9; const fx = x / p, fy = y / p, ux = Math.floor(fx), uy = Math.floor(fy); for (let v = uy - 1; v <= uy + 1; v++) for (let u = ux - 1; u <= ux + 1; u++) { const k = (((v + F) % F) * F + ((u + F) % F)) * 5, X = fx - u - folds[k], Y = fy - v - folds[k + 1]; low = Math.min(low, 0.3 * folds[k + 2] + (folds[k + 3] - 0.5) * 0.95 * X + (folds[k + 4] - 0.5) * 0.95 * Y + 0.42 * (X * X + Y * Y)); }
      d[i + 2] = 255 * Math.max(0, Math.min(1, 0.36 + 1.05 * low + 0.05 * (f3(x, y) - 0.5))); d[i + 3] = 255 * (0.5 * f + 0.5 * g);
    }
  }
  for (let k = 0; k < (n * n) / 420; k++) { const x = Math.floor(rnd() * n), y = Math.floor(rnd() * n), l = (0.006 + rnd() * 0.03) * n, deep = 0.45 + rnd() * 0.4; for (let j = 0; j < l; j++) { const i = (y * n + ((x + j) % n)) * 4, t = Math.sin((j / l) * Math.PI); d[i] *= 1 - deep * t; } }
  return d;
}
