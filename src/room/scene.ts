// The room itself: every object, built from the geometry kit. Units are metres.
import { PAPER as CRUMPLED } from './paper.ts';
import { Builder, curve, type P3 } from './geo.ts';
import { toys } from './toys.ts';
import { ROOM as R, WIN as W, DESK as D, MON, LIP, SHELF as S, BULB, SHADE, NECK, CHAIR, BACK, STRING, BULBS, PULL, tex, type ArtKey, NOTE } from './layout.ts';
import { TRAY, leftDrawer, rightDrawer } from './drawers.ts';

// the palette: a teenager's room after sunset. Slate blue walls, dark walnut, ochre curtains, silver plastic, a yellow lamp
const WOOD = '#8f6038', WOOD_D = '#6b4425', PINE = '#a8783f', BEIGE = '#d2cfc1', INK = '#1c2026', RED = '#2f8f8a', PAPER = '#f1f3f4', BRASS = '#aeb6be', LIME = '#e0a01c';

export function buildRoom(): Builder {
  const b = new Builder();

  // ------------------------------------------------------------------ shell
  b.part('shell', () => {
    const w = R.x1 - R.x0, d = R.z1 - R.z0, cx = (R.x0 + R.x1) / 2, cz = (R.z0 + R.z1) / 2;
    // painted walls: pale above, a darker gloss band below, a thin line between them
    const wall = (width: number, y0: number, y1: number, color: string, gloss: number, dens: number) => b.set({ color, mat: 'plaster', gloss, dens }, () => b.at([0, (y0 + y1) / 2, 0], 0, () => b.quad(width, y1 - y0)));
    const UP = '#4d5a76', LO = '#2b3552', LINE = '#939cad', dado = 0.93;
    b.at([cx, 0, R.z0], 0, () => { wall(w, 0, dado, LO, 0.45, 150); wall(w, dado, dado + 0.022, LINE, 0.4, 120); wall(w, dado + 0.022, R.h, UP, 0.12, 250); });
    b.at([R.x1, 0, cz], -Math.PI / 2, () => { wall(d, 0, dado, LO, 0.45, 80); wall(d, dado, dado + 0.022, LINE, 0.4, 80); wall(d, dado + 0.022, R.h, UP, 0.12, 110); });
    // left wall, built round the window
    b.at([R.x0, 0, 0], Math.PI / 2, () => {
      const seg = (z0: number, z1: number, y0: number, y1: number, col: string, g: number) => b.at([-(z0 + z1) / 2, 0, 0], 0, () => wall(z1 - z0, y0, y1, col, g, 130));
      seg(R.z0, R.z1, 0, dado, LO, 0.45); seg(R.z0, R.z1, dado, dado + 0.022, LINE, 0.4);
      seg(R.z0, W.z0, dado + 0.022, R.h, UP, 0.12); seg(W.z1, R.z1, dado + 0.022, R.h, UP, 0.12);
      seg(W.z0, W.z1, dado + 0.022, W.y0, UP, 0.12); seg(W.z0, W.z1, W.y1, R.h, UP, 0.12);
    });
    b.set({ color: '#70768a', mat: 'plaster', gloss: 0.05, dens: 40 }, () => b.at([cx, R.h, cz], [Math.PI / 2, 0, 0], () => b.quad(w, d)));
    // floorboards
    const n = 24, bw = w / n;
    for (let i = 0; i < n; i++) {
      const cut = R.z0 + d * (0.25 + 0.5 * b.rnd()), x = R.x0 + bw * (i + 0.5);
      for (const [z0, z1] of [[R.z0, cut], [cut, R.z1]]) {
        const t = b.rnd(); b.set({ color: t < 0.33 ? '#6f4a2c' : t < 0.66 ? '#7a5333' : '#644227', mat: 'wood', gloss: 0.42, dens: 90 }, () => b.at([x, -0.006, (z0 + z1) / 2], 0, () => b.box(bw - 0.003, 0.012, z1 - z0 - 0.003, 0.002, 'Y', 1)));
      }
    }
    b.set({ color: '#3a2818', dens: 10 }, () => b.at([cx, -0.007, cz], [-Math.PI / 2, 0, 0], () => b.quad(w, d)));
    b.set({ color: '#eef2f4', gloss: 0.35, dens: 90 }, () => { b.at([cx, 0.045, R.z0 + 0.008], 0, () => b.box(w, 0.09, 0.016, 0.004, 'YZ', 1)); b.at([R.x1 - 0.008, 0.045, cz], 0, () => b.box(0.016, 0.09, d, 0.004, 'Yx', 1)); b.at([R.x0 + 0.008, 0.045, cz], 0, () => b.box(0.016, 0.09, d, 0.004, 'YX', 1)); });
  });
  b.part('hidden-front', () => b.set({ color: '#4d5a76', dens: 6 }, () => b.at([(R.x0 + R.x1) / 2, R.h / 2, R.z1], [0, Math.PI, 0], () => b.quad(R.x1 - R.x0, R.h))), { hidden: true });

  // ------------------------------------------------------------------ window: frame, sill, curtains, pots
  b.part('window', () => {
    const h = W.y1 - W.y0, w = W.z1 - W.z0, cy = (W.y0 + W.y1) / 2, cz = (W.z0 + W.z1) / 2;
    b.set({ color: '#eef2f4', gloss: 0.4, dens: 180 }, () => {
      const T = 0.15; // depth of the opening
      b.at([W.x - T / 2, cy, W.z0 - 0.01], 0, () => b.box(T, h, 0.02, 0, 'Z')); b.at([W.x - T / 2, cy, W.z1 + 0.01], 0, () => b.box(T, h, 0.02, 0, 'z'));
      b.at([W.x - T / 2, W.y1 + 0.01, cz], 0, () => b.box(T, 0.02, w, 0, 'y')); b.at([W.x - T / 2, W.y0 - 0.01, cz], 0, () => b.box(T, 0.02, w, 0, 'Y'));
      // casing on the wall
      const c = 0.07; b.at([W.x + 0.012, cy, W.z0 - c / 2], 0, () => b.box(0.024, h + c * 2, c, 0.005, 'XzZyY')); b.at([W.x + 0.012, cy, W.z1 + c / 2], 0, () => b.box(0.024, h + c * 2, c, 0.005, 'XzZyY'));
      b.at([W.x + 0.012, W.y1 + c / 2, cz], 0, () => b.box(0.024, c, w, 0.005, 'XyY'));
      b.at([W.x + 0.055, W.y0 - 0.018, cz], 0, () => b.box(0.17, 0.036, w + 0.2, 0.008, 'XyYzZ'));
      // two sashes and their bars
      const X = W.x - 0.07, bar = (y: number, z: number, hh: number, ww: number, t = 0.03) => b.at([X, y, z], 0, () => b.box(t, hh, ww, 0.004, 'XyYzZ', 1));
      for (const [a, z] of [[W.z0, cz], [cz, W.z1]]) { const m = (a + z) / 2, s = z - a; bar(cy, a + 0.022, h, 0.044); bar(cy, z - 0.022, h, 0.044); bar(W.y0 + 0.022, m, 0.044, s - 0.088); bar(W.y1 - 0.022, m, 0.044, s - 0.088); bar(cy + 0.16, m, 0.022, s - 0.088, 0.022); bar(cy, m, h - 0.088, 0.018, 0.02); }
    });
    // iron grille outside, the kind most houses here have. Painted light like the frame, so nobody takes a bar for something in the street
    b.set({ color: '#d5dade', gloss: 0.5, metal: 0.6, dens: 60 }, () => { for (let i = 1; i < 8; i += 2) b.at([W.x - 0.13, W.y0, W.z0 + (w * i) / 8], 0, () => b.cyl(0.005, h, 6)); b.at([W.x - 0.13, cy, cz], 0, () => b.box(0.012, 0.014, w, 0, 'XyY')); });
  });
  b.part('curtain', () => {
    const drape = (z0: number, z1: number, tie: number) => b.set({ color: '#b9742a', mat: 'fabric', gloss: 0.08, dens: 170 }, () => {
      const y0 = 0.42, y1 = 2.33, wd = z1 - z0;
      b.sheet(54, 22, Math.abs(wd) * 1.4, y1 - y0, (u, v) => {
        const y = y0 + (y1 - y0) * v, pinch = 1 - 0.42 * Math.exp(-(((y - 1.08) / 0.24) ** 2)) * tie, uu = 0.5 + (u - 0.5) * (tie ? pinch : 1);
        const f = Math.sin(u * Math.PI * 13) * 0.026 * (0.65 + 0.35 * v) + Math.sin(u * 31 + v * 3) * 0.006;
        return [W.x + 0.085 + f, y, z0 + wd * (uu * (0.96 + 0.04 * v))];
      });
    });
    drape(W.z0 - 0.02, W.z0 - 0.32, 1); drape(W.z1 + 0.42, W.z1 + 0.02, 1);
    b.set({ color: BRASS, metal: 0.9, gloss: 0.6, dens: 90 }, () => { b.at([W.x + 0.085, 2.35, -1.33], [Math.PI / 2, 0, 0], () => b.cyl(0.011, 2.12, 12)); b.at([W.x + 0.085, 2.35, 0.82], 0, () => b.ball(0.026, 14)); });
  });
  b.part('plant', () => b.at([W.x + 0.06, W.y0, -0.72], 0.4, () => {
    b.set({ color: '#d9dee2', gloss: 0.15, dens: 220 }, () => b.lathe([[[0, 0], [0.044, 0]], [[0.044, 0], [0.058, 0.09]], [[0.058, 0.09], [0.066, 0.092], [0.067, 0.112], [0.058, 0.114]], [[0.058, 0.114], [0.054, 0.1], [0, 0.098]]], 40));
    b.set({ color: '#3f6b3a', gloss: 0.35, dens: 130 }, () => {
      for (let i = 0; i < 17; i++) { const a = i * 2.4, l = 0.13 + 0.1 * b.rnd(), t = 0.35 + 0.8 * (i / 17), w = 0.017;
        b.sheet(2, 7, w * 2, l, (u, v) => { const s = Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08)) * w * (u * 2 - 1), o = l * v * Math.sin(t * (0.5 + v * 0.75)), y = 0.1 + l * v * Math.cos(t * (0.4 + v * 0.8)); return [Math.sin(a) * o + Math.cos(a) * s, y + Math.abs(u - 0.5) * 0.008, Math.cos(a) * o - Math.sin(a) * s]; }); }
    });
  }));

  // Something soft and stuffed: two pieces of cloth sewn together, a cord or a seam round the edge, corners that are round and a little pulled in,
  // and folds that run from the seam into the cloth. The points lie closer together near the edge, where it bends most
  const stuffed = (at: P3, rot: P3, pw: number, ph: number, t: number, color: string, seam: string, cord: number, k: number) => b.at(at, rot, () => {
    const spread = (q: number) => { const x = q * 2 - 1; return 0.42 * x + 0.58 * Math.sin((x * Math.PI) / 2); }, rim = (x: number, y: number): [number, number] => { const c = 1 - 0.085 * Math.abs(x * y) ** 8; return [x * c * (1 - 0.045 * (1 - y * y)) * pw / 2, y * c * (1 - 0.045 * (1 - x * x)) * ph / 2]; };
    const thick = (x: number, y: number, side: number) => { const ax = Math.abs(x), ay = Math.abs(y), e = Math.sqrt(Math.max(0, (1 - ax ** 2.7) * (1 - ay ** 2.7))), edge = Math.max(ax, ay), along = ax > ay ? y * ph : x * pw, folds = Math.sin(along * 74 + k * 2.1 + side) * 0.55 + Math.sin(along * 131 + k + side * 2) * 0.45, pull = Math.exp(-(((edge - 0.86) / 0.13) ** 2)); return side * t * (e * (0.93 + 0.055 * Math.sin(x * 4.1 + y * 2.7 + k) + 0.035 * Math.sin(x * 9 - y * 7 + k * 3)) + 0.055 * folds * pull * Math.min(1, e * 2.2)); };
    b.set({ color, mat: 'fabric', gloss: 0.08, dens: 190 }, () => { for (const side of [1, -1]) b.sheet(26, 22, pw, ph, (u, v) => { const x = spread(u), y = spread(v), [X, Z] = rim(x, y); return [X, thick(x, y, side), Z]; }, { flip: side > 0 }); });
    const ring: P3[] = []; for (const [ax, ay, bx, by] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) for (let i = 0; i < 16; i++) { const q = spread(i / 16) * 0.5 + 0.5, [X, Z] = rim(ax + (bx - ax) * q, ay + (by - ay) * q); ring.push([X * 1.004, 0, Z * 1.004]); } ring.push(ring[0]); b.set({ color: seam, mat: 'fabric', gloss: 0.1, dens: 150 }, () => b.tube(ring, cord, 5));
  });

  // ------------------------------------------------------------------ the bed: low, in the desk's walnut, bedding in the colours of the room
  b.part('bed', () => {
    const x0 = -1.995, x1 = -1.15, z0 = -0.655, z1 = 1.32, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, l = z1 - z0, top = 0.44;
    b.set({ color: WOOD_D, mat: 'wood', gloss: 0.45, dens: 150 }, () => {
      // headboard: two posts, a panel and a rounded rail; footboard: the same, lower
      for (const [z, h] of [[z0, 0.74], [z1, 0.42]] as const) { for (const x of [x0 + 0.025, x1 - 0.025]) b.at([x, h / 2, z], 0, () => b.box(0.05, h, 0.05, 0.008)); b.at([cx, h - 0.17, z], 0, () => b.box(w - 0.1, h > 0.5 ? 0.3 : 0.16, 0.02, 0.003, 'yzZ')); b.at([cx, h + 0.008, z], 0, () => b.box(w + 0.02, 0.034, 0.066, 0.014, undefined, 3)); }
      b.aside(() => { for (const y of [0.685, 0.455]) b.at([cx, y, z0 + 0.0125], 0, () => b.box(w - 0.18, 0.016, 0.009, 0.003, 'xXyYZ')); for (const s of [-1, 1]) b.at([cx + s * (w / 2 - 0.098), 0.57, z0 + 0.0125], 0, () => b.box(0.016, 0.214, 0.009, 0.003, 'xXZ')); });
      for (const x of [x0 + 0.014, x1 - 0.014]) b.at([x, 0.215, cz], 0, () => b.box(0.028, 0.13, l - 0.05, 0.005, 'xXyY'));
    });
    b.set({ color: '#cfd6de', mat: 'fabric', gloss: 0.06, dens: 120 }, () => b.at([cx, 0.33, cz], 0, () => b.box(w - 0.07, 0.19, l - 0.06, 0.05, 'xXYzZ', 4)));
    // the quilt: over the mattress, a little proud of it, falling down on both sides in soft folds
    const quilt = (color: string, za: number, zb: number, lift: number, drop: number, dens: number, seed: number) => b.set({ color, mat: 'fabric', gloss: 0.08, dens }, () => {
      const nv = Math.max(6, Math.round((zb - za) * 26)), hw = w / 2 - 0.02;
      b.sheet(44, nv, w + drop * 2, zb - za, (u, v) => {
        const s = (u - 0.5) * 2 * (hw + drop), a = Math.abs(s), z = zb + (za - zb) * v, fold = Math.sin(z * 21 + seed) * 0.5 + Math.sin(z * 9.3 + seed * 2) * 0.5, puff = 0.008 * Math.sin(s * 14 + seed) * Math.sin(z * 11 + seed) + 0.006 * Math.sin(z * 27 + s * 9);
        if (a <= hw - 0.05) return [cx + s, top + lift + puff + 0.012 * Math.cos((s / hw) * 1.4), z];
        const t = a - (hw - 0.05), R = 0.06, q = Math.min(1, t / (R * 1.57)) * Math.PI / 2, down = Math.max(0, t - R * 1.57), sg = Math.sign(s);
        return [cx + sg * (hw - 0.05 + Math.sin(q) * (R + lift) + down * 0.1 + down * fold * 0.09), top + lift + puff * (1 - q / 1.6) - (1 - Math.cos(q)) * R - down, z + down * fold * 0.02];
      });
    });
    quilt('#3d5880', -0.12, 1.27, 0.012, 0.15, 170, 1.3);
    quilt('#e3e8ee', -0.235, -0.105, 0.021, 0.12, 170, 1.3);   // the sheet, turned back over its edge
    quilt('#c07f22', 0.66, 1.05, 0.024, 0.19, 190, 4.1);        // the throw across the foot
    b.set({ color: '#d79a3c', mat: 'fabric', gloss: 0.05, dens: 90 }, () => { for (let i = 0; i < 20; i++) b.at([x1 + 0.034, 0.212 + 0.004 * Math.sin(i * 2.3), 0.67 + i * 0.0195], [0, 0, 0.12 + 0.1 * Math.sin(i * 1.7)], () => b.box(0.004, 0.045, 0.007, 0, 'xXzZ')); });
    b.aside(() => stuffed([cx, 0.485, -0.44], [0.16, 0.03, 0], 0.62, 0.36, 0.062, '#dfe4ea', '#d3d9e0', 0.0021, 1), 4);
  });
  b.part('cushion', () => b.aside(() => stuffed([-1.45, 0.6, -0.5], [0.98, -0.3, 0.06], 0.325, 0.325, 0.062, '#2f6b58', '#23503f', 0.0036, 2), 4));

  // ------------------------------------------------------------------ desk
  b.part('desk', () => {
    const w = D.x1 - D.x0, d = D.z1 - D.z0, cx = (D.x0 + D.x1) / 2, cz = (D.z0 + D.z1) / 2;
    b.set({ color: WOOD, mat: 'wood', gloss: 0.5, dens: 380 }, () => b.at([cx, D.y - 0.018, cz], 0, () => b.box(w, 0.036, d, 0.006, 'Y')));
    b.set({ color: WOOD, mat: 'wood', gloss: 0.5, dens: 150 }, () => b.at([cx, D.y - 0.018, cz], 0, () => b.box(w, 0.036, d, 0.006, 'xXyZ')));
    b.set({ color: WOOD_D, mat: 'wood', gloss: 0.4, dens: 130 }, () => {
      // the front, with two openings for the drawers
      for (const [a, z] of [[D.x0 + 0.04, -0.94], [-0.5, 0.36], [0.8, D.x1 - 0.04]]) b.at([(a + z) / 2, D.y - 0.095, D.z1 - 0.05], 0, () => b.box(z - a, 0.118, 0.022, 0.002, 'xXzZy')); for (const x of [-0.72, 0.58]) b.at([x, D.y - 0.148, D.z1 - 0.05], 0, () => b.box(0.44, 0.012, 0.022, 0.001, 'YyzZ'));
      for (const x of [D.x0 + 0.05, D.x1 - 0.05]) { b.at([x, (D.y - 0.036) / 2, D.z1 - 0.06], 0, () => b.box(0.058, D.y - 0.036, 0.058, 0.006, 'xXzZ')); b.at([x, (D.y - 0.036) / 2, D.z0 + 0.05], 0, () => b.box(0.058, D.y - 0.036, 0.058, 0.006, 'xXzZ')); b.at([x, D.y - 0.095, cz], 0, () => b.box(0.02, 0.118, d - 0.16, 0.003, 'xXy')); }
      b.at([cx, 0.46, D.z0 + 0.03], 0, () => b.box(w - 0.12, 0.3, 0.016, 0.002, 'Zy'));
    });
    // desk mat
    b.set({ color: '#1c3f49', mat: 'fabric', gloss: 0.15, dens: 330 }, () => b.at([0.02, D.y + 0.002, -0.665], 0, () => b.box(0.82, 0.004, 0.27, 0.002, 'xXYzZ', 1)));
  });

  // the two drawers in the desk. Their insides get the light they have when they are open
  const cassette = (k: ArtKey) => { b.set({ color: '#2a2d32', gloss: 0.45, dens: 330 }, () => b.at([0, 0.006, 0], 0, () => b.box(0.1, 0.012, 0.064, 0.002, 'xXYzZ', 1))); b.set({ color: '#24272b', gloss: 0.4, dens: 260 }, () => b.at([0, 0.0074, 0.0262], 0, () => b.box(0.066, 0.0144, 0.011, 0.001, 'xXYzZ', 1))); b.set({ color: '#ffffff', mat: 'art', gloss: 0.35, dens: 700 }, () => b.at([0, 0.01215, 0], [-Math.PI / 2, 0, 0], () => b.quad(0.097, 0.061, tex(k)))); };
  const tray = (x: number) => {
    b.set({ color: WOOD, mat: 'wood', gloss: 0.5, dens: 200 }, () => b.at([x, D.y - 0.095, D.z1 - 0.034], 0, () => b.box(0.46, 0.092, 0.018, 0.005, 'xXyYZ'))); b.set({ color: BRASS, metal: 0.9, gloss: 0.65, dens: 300 }, () => b.at([x, D.y - 0.095, D.z1 - 0.025], [Math.PI / 2, 0, 0], () => b.lathe([[[0.006, 0], [0.007, 0.012], [0.015, 0.018], [0.015, 0.026], [0, 0.03]]], 16)));
    b.inside(PULL.desk, () => {
      b.set({ color: '#b48650', mat: 'wood', gloss: 0.25, dens: 170 }, () => { b.at([x, D.y - 0.1, D.z1 - 0.0435], [0, Math.PI, 0], () => b.quad(0.42, 0.08)); for (const s of [-1, 1]) b.at([x + s * 0.212, D.y - 0.103, D.z1 - 0.228], 0, () => b.box(0.01, 0.066, 0.37, 0.001, 'xXY', 1)); b.at([x, D.y - 0.103, D.z1 - 0.41], 0, () => b.box(0.43, 0.066, 0.01, 0.001, 'zZY', 1)); });
      b.set({ color: '#39536b', mat: 'fabric', gloss: 0.05, dens: 210 }, () => b.at([x, TRAY - 0.0004, D.z1 - 0.226], [-Math.PI / 2, 0, 0], () => b.quad(0.416, 0.362)));
    });
  };
  b.part('ldrawer', () => tray(-0.72)); leftDrawer(b, -0.72);
  b.part('tape4', () => b.inside(PULL.desk, () => b.at([-0.63, TRAY, -0.648], 0.3, () => cassette('tape4'))));
  b.part('rdrawer', () => tray(0.58)); rightDrawer(b, 0.58);
  b.part('notebook', () => b.inside(PULL.desk, () => b.at([0.57, TRAY, -0.665], 0.1, () => { b.set({ color: '#ece6d4', gloss: 0.05, dens: 260 }, () => b.at([0.001, 0.0075, 0], 0, () => b.box(0.103, 0.011, 0.141, 0, 'xXzZ'))); b.set({ color: '#ffffff', mat: 'art', gloss: 0.25, dens: 650 }, () => b.at([0, 0.0145, 0], [-Math.PI / 2, 0, 0], () => b.quad(0.108, 0.144, tex('notebook')))); b.set({ color: '#1f3d33', gloss: 0.25, dens: 200 }, () => { b.at([0, 0.0135, 0], 0, () => b.box(0.108, 0.0019, 0.144, 0, 'xXzZ')); b.at([-0.0535, 0.0075, 0], 0, () => b.box(0.002, 0.014, 0.144, 0, 'xzZ')); }); })));

  // ------------------------------------------------------------------ the computer
  b.part('computer', () => b.at(MON.pos, MON.yaw, () => {
    const cy = MON.cy, [sw, sh] = MON.scr;
    b.set({ color: BEIGE, gloss: 0.28, dens: 330 }, () => {
      b.loft([
        [{ w: 0.25, h: 0.22, r: 0.02, z: -0.27, y: cy + 0.02 }, { w: 0.3, h: 0.27, r: 0.03, z: -0.255, y: cy + 0.015 }],
        [{ w: 0.3, h: 0.27, r: 0.03, z: -0.255, y: cy + 0.015 }, { w: 0.41, h: 0.36, r: 0.035, z: -0.05, y: cy }],
        [{ w: 0.41, h: 0.36, r: 0.035, z: -0.05, y: cy }, { w: 0.472, h: 0.4, r: 0.034, z: 0.05, y: cy - 0.012 }],
        [{ w: 0.488, h: 0.414, r: 0.026, z: 0.052, y: cy - 0.016 }, { w: 0.5, h: 0.424, r: 0.026, z: 0.062, y: cy - 0.016 }],
        [{ w: 0.5, h: 0.424, r: 0.026, z: 0.062, y: cy - 0.016 }, { w: 0.5, h: 0.424, r: 0.026, z: 0.202, y: cy - 0.016 }],
        [{ w: 0.5, h: 0.424, r: 0.026, z: 0.202, y: cy - 0.016 }, { w: 0.496, h: 0.42, r: 0.025, z: 0.21, y: cy - 0.016 }, { w: 0.486, h: 0.41, r: 0.023, z: 0.213, y: cy - 0.016 }],
      ], 5);
      // the front: about four centimetres of plastic beside the picture, and all of it the same plastic down to the glass, as they were made
      b.set({ dens: 620 }, () => b.loft([[{ w: 0.486, h: 0.41, r: 0.023, z: 0.213, y: cy - 0.016 }, { w: sw + 0.036, h: sh + 0.036, r: 0.022, z: 0.213, y: cy }]], 5));
      b.set({ dens: 620, color: '#c3c0b3' }, () => b.loft([[{ w: sw + 0.036, h: sh + 0.036, r: 0.022, z: 0.213, y: cy }, { ...LIP(1), y: cy }]], 5));
      b.set({ dens: 620, color: '#aeab9e' }, () => b.loft([[{ ...LIP(1), y: cy }, { ...LIP(0.5), y: cy }, { ...LIP(0), y: cy }]], 5));
      b.at([0, 0.05, -0.02], 0, () => b.cyl(0.075, 0.05, 28)); b.at([0, 0.014, -0.02], 0, () => b.lathe([[[0.15, -0.014], [0.152, 0.002]], [[0.152, 0.002], [0.146, 0.012], [0.07, 0.022]]], 36));
    });
    // vents, buttons, badge
    b.set({ color: '#5c646c', gloss: 0.2, dens: 160 }, () => { for (let i = 0; i < 9; i++) b.at([0, cy + 0.1915, 0.06 + i * 0.013], 0, () => b.box(0.24, 0.003, 0.005, 0, 'Y')); });
    b.set({ color: '#9aa3ab', gloss: 0.35, dens: 400 }, () => { for (let i = 0; i < 4; i++) b.at([0.05 + i * 0.026, cy - 0.178, 0.215], 0, () => b.box(0.018, 0.009, 0.007, 0.002, 'xXyYZ', 1)); });
    b.set({ color: '#4fa52e', gloss: 0.5, dens: 400 }, () => b.at([-0.036, cy - 0.178, 0.2145], 0, () => b.box(0.011, 0.011, 0.004, 0.001, 'xXyYZ', 1))); b.set({ color: '#ffffff', mat: 'art', gloss: 0.3, dens: 500 }, () => b.at([-0.0005, cy - 0.178, 0.2134], 0, () => b.quad(0.054, 0.0126, tex('brand')))); b.set({ color: '#bdbaad', gloss: 0.4, dens: 400 }, () => b.at([0.206, cy - 0.178, 0.213], [Math.PI / 2, 0, 0], () => b.cyl(0.0088, 0.006, 22)));
  }));
  b.part('screen-block', () => b.at(MON.pos, MON.yaw, () => b.set({ color: '#101214', dens: 8 }, () => b.at([0, MON.cy, MON.cz - 0.004], 0, () => b.quad(MON.scr[0] + 0.01, MON.scr[1] + 0.01)))), { hidden: true });
  b.part('note0', () => b.at(MON.pos, MON.yaw, () => b.set({ color: '#ffffff', mat: 'art', gloss: 0.05, dens: 500 }, () => b.at([0.2395, 0.4, 0.2138], [0, 0, -0.05], () => b.sheet(10, 6, 0.068, 0.068, (u, v) => [(u - 0.5) * 0.068, (v - 0.5) * 0.068, 0.007 * Math.max(0, (u - 0.5) * 2) ** 2 + 0.004 * (1 - v) ** 3], { tex: tex('note0') })))));
  b.part('note1', () => b.at(MON.pos, MON.yaw, () => b.set({ color: '#ffffff', mat: 'art', gloss: 0.05, dens: 500 }, () => b.at([-0.2395, 0.2, 0.2138], [0, 0, 0.06], () => b.sheet(10, 6, 0.068, 0.068, (u, v) => [(u - 0.5) * 0.068, (v - 0.5) * 0.068, 0.007 * Math.max(0, (0.5 - u) * 2) ** 2 + 0.004 * (1 - v) ** 3], { tex: tex('note1') })))));

  b.part('keyboard', () => b.at([-0.13, D.y + 0.004, -0.655], 0.06, () => {
    b.set({ color: '#bcc3ca', gloss: 0.25, dens: 330 }, () => b.at([0, 0.012, 0], [0.05, 0, 0], () => b.box(0.45, 0.02, 0.158, 0.006)));
    const u = 0.0187; const rows: [number, number[]][] = [[-0.058, Array(15).fill(1)], [-0.033, [...Array(13).fill(1), 2]], [-0.0143, [1.5, ...Array(12).fill(1), 1.5]], [0.0044, [1.8, ...Array(11).fill(1), 2.2]], [0.0231, [2.3, ...Array(10).fill(1), 2.7]], [0.0418, [1.4, 1.2, 1.4, 6.4, 1.4, 1.2, 2]]];
    const key = (x: number, z: number, w: number, col: string) => b.set({ color: col, gloss: 0.22, dens: 260 }, () => b.at([x, 0.0265 - z * 0.05, z], [0.05, 0, 0], () => b.box(w * u - 0.0028, 0.0095, u - 0.0028, 0.0022, 'xXYzZ', 1)));
    for (const [z, ws] of rows) { let x = -0.214; ws.forEach((w, i) => { key(x + (w * u) / 2, z, w, z === -0.058 && i === 0 ? RED : (i === 0 || i === ws.length - 1 || z === -0.058) ? '#8d98a5' : '#e4e8eb'); x += w * u; }); }
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) key(0.145 + c * u, -0.033 + r * u, 1, c === 3 || r === 0 ? '#8d98a5' : '#e4e8eb');
  }));
  // folded twice, one corner torn off. Its light is worked out for where it is held up to be read
  b.part('cheats', () => b.at(NOTE.at, NOTE.yaw, () => b.at(NOTE.off, NOTE.tilt, () => b.at([0, 0, 0], [-Math.PI / 2, 0, 0], () => b.inside([0.1, 0.16, 0.12], () => b.set({ color: '#ffffff', mat: 'art', gloss: 0.04, dens: 520 }, () => b.sheet(16, 20, NOTE.w, NOTE.h, (u, v) => {
    const rough = (t: number, k: number) => 0.0011 * Math.sin(t * 31 + k) + 0.0007 * Math.sin(t * 83 + k * 3), x = (u - 0.5) * NOTE.w, y = (v - 0.5) * NOTE.h, out = Math.max(0, u - 0.52) / 0.48, torn = 0.016 * Math.max(0, u + v - 1.72) / 0.28;
    return [x + (u === 1 ? rough(v, 1) : 0) - torn, y + (v === 0 ? rough(u, 2) : 0) - torn, 0.0004 * Math.abs(v - 0.5) * 2 + 0.006 * out * out + 0.0022 * out * Math.abs(v - 0.5) * 2];
  }, { tex: tex('cheats') })))))), { loose: true });
  b.part('mouse', () => b.at([0.29, D.y + 0.004, -0.63], -0.18, () => {
    b.set({ color: '#ccd2d8', gloss: 0.35, dens: 380 }, () => b.sheet(40, 18, 0.13, 0.11, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI / 2, rx = 0.031 * Math.cos(t), rz = 0.053 * Math.cos(t); return [Math.sin(a) * rx * (1 + 0.05 * Math.cos(a)), 0.034 * Math.sin(t) ** 0.8 * (1 + 0.12 * Math.cos(a) * Math.cos(t)), Math.cos(a) * rz]; }));
    b.set({ color: '#6a7480', dens: 300 }, () => b.at([0, 0.0335, -0.022], 0, () => b.box(0.0016, 0.004, 0.05, 0, 'xXY')));
    b.aside(() => b.set({ color: '#6a7480', dens: 200 }, () => b.tube(Array.from({ length: 21 }, (_, i) => { const q = -1 + i / 10, x = q * 0.0305, k = Math.min(1, (x / 0.031) ** 2 + (0.004 / 0.053) ** 2); return [x, 0.034 * Math.sqrt(1 - k) ** 0.8 * 1.004, 0.004] as P3; }), 0.0006, 5)));
    b.set({ color: '#aab2ba', gloss: 0.2, dens: 120 }, () => b.tube(curve([[0, 0.012, -0.05], [0.01, 0.006, -0.11], [0.012, 0.002, -0.2], [-0.03, 0.0005, -0.34], [-0.15, 0.0005, -0.45], [-0.32, 0.0005, -0.5]], 34), 0.0024, 6));
  }));

  // ------------------------------------------------------------------ lamp
  b.part('lamp', () => {
    const base: P3 = [-0.7, D.y, -1.1], elbow: P3 = [-0.86, 1.17, -1.08], head = SHADE.p, turn = SHADE.r;
    b.set({ color: LIME, gloss: 0.62, dens: 260 }, () => {
      b.at(base, 0, () => { b.lathe([[[0.088, 0], [0.09, 0.006], [0.086, 0.016]], [[0.086, 0.016], [0.03, 0.026], [0.018, 0.04], [0.013, 0.06], [0, 0.062]]], 34); });
      // the shade: outside, rim, inside
      b.at(head, turn, () => {
        b.lathe([[[0.112, -0.118], [0.106, -0.09], [0.088, -0.045], [0.058, -0.008], [0.036, 0.008]], [[0.036, 0.008], [0.03, 0.05], [0.022, 0.058], [0, 0.06]]], 36);
      });
    });
    b.set({ color: '#f6f4ea', gloss: 0.3, dens: 200 }, () => b.at(head, turn, () => { const pr: [number, number][] = [[0.034, 0.004], [0.055, -0.011], [0.085, -0.048], [0.103, -0.091], [0.1095, -0.118]]; b.lathe([pr], 36); }));
    b.set({ color: '#ffffff', mat: 'glow', glow: 1, dens: 60 }, () => b.at(BULB, 0, () => b.ball(0.024, 16)));
    b.set({ color: BRASS, metal: 0.9, gloss: 0.65, dens: 200 }, () => {
      const arm = (p: P3, q: P3, o: number) => b.tube([0, 0.5, 1].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t + o] as P3), 0.0055, 8);
      arm([base[0], base[1] + 0.05, base[2]], elbow, 0.011); arm([base[0], base[1] + 0.05, base[2]], elbow, -0.011); arm(elbow, NECK, 0.009); arm(elbow, NECK, -0.009);
      b.at([elbow[0], elbow[1], elbow[2] - 0.02], [Math.PI / 2, 0, 0], () => b.cyl(0.014, 0.04, 14));
    });
  });

  // ------------------------------------------------------------------ things on the desk
  b.part('radio', () => b.at([-0.94, D.y, -0.87], 0.62, () => {
    b.set({ color: '#2b2d31', gloss: 0.32, dens: 260 }, () => b.at([0, 0.075, 0], 0, () => b.box(0.31, 0.15, 0.085, 0.012, 'xXYzZ', 3)));
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.3, dens: 420 }, () => b.at([0, 0.075, 0.0432], 0, () => b.quad(0.29, 0.1276, tex('radio'))));
    b.set({ color: '#a9adb2', metal: 0.9, gloss: 0.6, dens: 200 }, () => { b.tube(curve([[-0.14, 0.12, 0], [-0.142, 0.18, 0], [-0.12, 0.205, 0], [0, 0.208, 0], [0.12, 0.205, 0], [0.142, 0.18, 0], [0.14, 0.12, 0]], 30), 0.006, 8); b.tube([[0.12, 0.15, -0.03], [0.2, 0.33, -0.05]], 0.0022, 6); for (const s of [-1, 1]) b.at([s * 0.094, 0.0646, 0.0434], [Math.PI / 2, 0, 0], () => b.lathe([[[0.0415, 0], [0.0412, 0.005]], [[0.0412, 0.005], [0.0398, 0.0066], [0.0378, 0.0058], [0.0374, 0.001]]], 40)); });
  }));
  // what moves on it: two speakers, the needle of the meter, and five keys: back, play, stop, next, eject
  const onRadio = (f: () => void) => () => b.at([-0.94, D.y, -0.87], 0.62, f);
  for (const [k, s] of [[0, -1], [1, 1]]) b.part(`cone${k}`, onRadio(() => b.at([s * 0.094, 0.0646, 0.0434], [Math.PI / 2, 0, 0], () => { b.set({ color: '#4a4f56', gloss: 0.25, dens: 330 }, () => b.lathe([[[0.0372, 0.0022], [0.0345, 0.0046], [0.0312, 0.0026]]], 40)); b.set({ color: '#24272b', mat: 'fabric', gloss: 0.1, dens: 330 }, () => b.lathe([[[0.0312, 0.0026], [0.0125, 0.0006]]], 40)); b.set({ color: '#b9bec5', metal: 0.5, gloss: 0.6, dens: 330 }, () => b.lathe([[[0.0125, 0.0006], [0.0118, 0.0032], [0.007, 0.0052], [0, 0.0058]]], 28)); })), { loose: true });
  b.part('needle', onRadio(() => b.set({ color: '#d2301c', gloss: 0.3, dens: 300 }, () => b.at([-0.037, 0.1152, 0.0442], 0, () => b.box(0.0014, 0.0205, 0.0012, 0, 'xXyYZ')))), { loose: true });
  for (let i = 0; i < 5; i++) b.part(`key${i}`, onRadio(() => b.at([(i - 2) * 0.0315, 0.1535, 0.012], 0, () => { b.set({ color: i === 1 ? '#c98a2b' : '#a9adb2', metal: i === 1 ? 0.1 : 0.7, gloss: 0.5, dens: 330 }, () => b.box(0.027, 0.0095, 0.024, 0.002, 'xXYzZ', 1)); const [u0, v0, u1, v1] = tex('keys'), w = (u1 - u0) / 5; b.set({ color: '#ffffff', mat: 'art', gloss: 0.4, dens: 700 }, () => b.at([0, 0.00485, 0], [-Math.PI / 2, 0, 0], () => b.quad(0.022, 0.0186, [u0 + w * i, v0, u0 + w * (i + 1), v1]))); })), { loose: true });
  b.part('clock', () => b.at([-0.52, D.y, -1.1], 0.22, () => { b.set({ color: '#c6cbd1', mat: 'plain', gloss: 0.4, dens: 330 }, () => b.at([0, 0.04, 0], 0, () => b.box(0.17, 0.08, 0.06, 0.01, 'xXYzZ', 3))); b.set({ color: '#0b0c0e', gloss: 0.8, dens: 200 }, () => b.at([0, 0.04, 0.0305], 0, () => b.quad(0.148, 0.058))); }));
  b.part('chai', () => b.at([0.46, D.y, -0.74], 0, () => {
    b.set({ color: '#f1f4f6', gloss: 0.6, dens: 330 }, () => { b.lathe([[[0, 0], [0.03, 0]], [[0.03, 0], [0.062, 0.006], [0.074, 0.013]], [[0.074, 0.013], [0.072, 0.0155], [0.03, 0.0065], [0, 0.0065]]], 32); });
    b.set({ color: '#f1f4f6', gloss: 0.65, dens: 360 }, () => { b.lathe([[[0.022, 0.008], [0.03, 0.014], [0.037, 0.04], [0.041, 0.078]], [[0.041, 0.078], [0.0395, 0.0805], [0.038, 0.078]], [[0.038, 0.078], [0.035, 0.05], [0.033, 0.045]]], 30); b.tube(curve([[0.038, 0.064, 0], [0.058, 0.066, 0], [0.066, 0.046, 0], [0.052, 0.028, 0], [0.034, 0.028, 0]], 18), 0.0042, 8); });
    b.set({ color: RED, gloss: 0.6, dens: 200 }, () => b.lathe([[[0.0392, 0.056], [0.0402, 0.064]]], 30));
    b.set({ color: '#9a5f33', gloss: 0.7, dens: 300 }, () => b.lathe([[[0.0375, 0.071], [0, 0.071]]], 26));
  }));
  b.part('duck', () => b.at([0.655, D.y, -0.775], 0.5 - 0.95, () => {
    b.set({ color: '#e0a92c', gloss: 0.5, dens: 400 }, () => {
      b.at([0, 0.026, 0], 0, () => b.sheet(30, 16, 0.18, 0.09, (u, v) => { const a = u * Math.PI * 2, t = (v - 0.5) * Math.PI, c = Math.cos(t); const z = Math.cos(a) * 0.041 * c; return [Math.sin(a) * 0.03 * c, 0.026 * Math.sin(t) + (z < 0 ? (z * z) * 14 * (0.5 + 0.5 * Math.sin(t)) : 0), z]; }));
      b.at([0, 0.066, 0.018], 0, () => b.ball(0.0235, 32));
      for (const s of [-1, 1]) b.at([s * 0.027, 0.032, -0.006], [0.25, s * 0.15, 0], () => b.sheet(12, 6, 0.06, 0.02, (u, v) => { const a = u * Math.PI * 2, t = (v - 0.5) * Math.PI; return [Math.sin(a) * 0.006 * Math.cos(t), 0.012 * Math.sin(t), Math.cos(a) * 0.021 * Math.cos(t)]; }));
    });
    // a white cape, tied at the neck
    b.set({ color: '#f3f0e6', mat: 'fabric', gloss: 0.08, dens: 420 }, () => { b.at([0, 0.026, 0], 0, () => b.sheet(18, 12, 0.08, 0.05, (u, v) => { const a = Math.PI + (u - 0.5) * 2.3, t = 0.12 + v * 1.1, c = Math.cos(t), z = Math.cos(a) * 0.041 * c, k = 1.09 + 0.02 * Math.sin(u * 19) * (1 - v); return [Math.sin(a) * 0.03 * c * k, (0.026 * Math.sin(t) + z * z * 14 * (0.5 + 0.5 * Math.sin(t))) * 1.04 + 0.0022, z * k]; })); b.at([0, 0.0505, 0.0125], [0.28, 0, 0], () => b.tube(Array.from({ length: 29 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return [Math.sin(a) * 0.0192, 0, Math.cos(a) * 0.0192] as P3; }), 0.0019, 7)); });
    b.set({ color: '#c95f1e', gloss: 0.45, dens: 300 }, () => b.at([0, 0.062, 0.041], 0, () => b.sheet(10, 4, 0.04, 0.02, (u, v) => { const a = u * Math.PI * 2, t = (v - 0.5) * Math.PI; return [Math.sin(a) * 0.01 * Math.cos(t), 0.0042 * Math.sin(t), Math.cos(a) * 0.011 * Math.cos(t)]; })));
    b.set({ color: '#111111', gloss: 0.9, dens: 100 }, () => { for (const s of [-1, 1]) b.at([s * 0.0125, 0.0735, 0.0355], 0, () => b.ball(0.0031, 8)); });
  }));
  b.part('phone', () => b.at([0.8, D.y, -0.98], -0.42, () => {
    b.set({ color: RED, gloss: 0.62, dens: 300 }, () => {
      b.at([0, 0, 0], [-Math.PI / 2, 0, 0], () => b.loft([[{ w: 0.2, h: 0.2, r: 0.03, z: 0 }, { w: 0.196, h: 0.196, r: 0.03, z: 0.03, y: 0 }], [{ w: 0.196, h: 0.196, r: 0.03, z: 0.03 }, { w: 0.15, h: 0.12, r: 0.03, z: 0.085, y: 0.02 }], [{ w: 0.15, h: 0.12, r: 0.03, z: 0.085, y: 0.02 }, { w: 0.13, h: 0.1, r: 0.03, z: 0.09, y: 0.02 }, { w: 0.002, h: 0.002, r: 0.0008, z: 0.09, y: 0.02 }]], 5));
      // handset
      b.tube(curve([[-0.1, 0.108, -0.03], [-0.07, 0.126, -0.03], [0, 0.133, -0.03], [0.07, 0.126, -0.03], [0.1, 0.108, -0.03]], 20), (t) => 0.0125 + 0.006 * Math.abs(t * 2 - 1) ** 3, 12);
      for (const s of [-1, 1]) b.at([s * 0.098, 0.093, -0.03], [0, 0, s * 0.18], () => b.lathe([[[0, 0], [0.024, 0]], [[0.024, 0], [0.027, 0.006], [0.024, 0.017], [0.012, 0.024], [0, 0.026]]], 20));
    });
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.5, dens: 500 }, () => b.at([0, 0.0605, 0.072], [-0.81, 0, 0], () => b.sheet(24, 1, 0.09, 0.05, (u, v) => { const a = u * Math.PI * 2; return [Math.sin(a) * 0.043 * v, Math.cos(a) * 0.043 * v, 0.001]; }, { tex: tex('phone'), disc: true })));
  }));
  // a wooden box by the radio with four cassettes standing in two rows, labels to the front
  const BOX: [number, number, number] = [-0.668, D.y, -0.915], TURN = 0.1;
  b.part('tapebox', () => b.at(BOX, TURN, () => { b.set({ color: '#7a5230', mat: 'wood', gloss: 0.3, dens: 330 }, () => { b.at([0, 0.004, 0], 0, () => b.box(0.226, 0.008, 0.094, 0.001, 'xXYzZ', 1)); b.at([0, 0.03, -0.0255], 0, () => b.box(0.212, 0.044, 0.036, 0.001, 'YZ', 1)); b.at([0, 0.056, -0.0465], 0, () => b.box(0.226, 0.112, 0.006, 0.0015, 'xXYzZ', 1)); b.at([0, 0.013, 0.0465], 0, () => b.box(0.226, 0.026, 0.006, 0.0015, 'xXYzZ', 1)); for (const x of [-0.1115, 0.1115]) b.at([x, 0.036, 0], 0, () => b.box(0.006, 0.072, 0.094, 0.0015, 'xXYzZ', 1)); }); }));
  for (const [k, x, y, z] of [[0, -0.0525, 0.083, -0.026], [1, 0.0525, 0.083, -0.026], [2, -0.0525, 0.039, 0.018], [3, 0.0525, 0.039, 0.018]] as const) b.part(`tape${k}`, () => b.at(BOX, TURN, () => b.at([x, y, z], [1.27, 0, 0], () => cassette(`tape${k}`))), { loose: true }); // they travel to the deck, so they leave no shadow in the box
  // a handheld, the kind with a stylus
  b.part('pda', () => b.at([0.592, D.y, -0.652], -0.22, () => {
    b.set({ color: '#aeb7c1', metal: 0.35, gloss: 0.5, dens: 420 }, () => b.at([0, 0.0075, 0], 0, () => b.box(0.077, 0.014, 0.124, 0.006, 'xXYzZ', 3))); b.set({ color: '#1f242b', gloss: 0.6, dens: 300 }, () => b.at([0, 0.01465, -0.0125], [-Math.PI / 2, 0, 0], () => b.quad(0.064, 0.09)));
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.6, dens: 800 }, () => b.at([0, 0.0149, -0.0125], [-Math.PI / 2, 0, 0], () => b.quad(0.0535, 0.0835, tex('pda')))); b.set({ color: '#5d6874', gloss: 0.45, dens: 300 }, () => { for (const x of [-0.026, -0.0145, 0.0145, 0.026]) b.at([x, 0.0148, 0.0475], 0, () => b.cyl(0.0042, 0.0012, 12)); b.at([0, 0.0148, 0.0475], 0, () => b.cyl(0.0075, 0.0016, 16)); });
    b.set({ color: '#30363d', gloss: 0.5, dens: 200 }, () => b.at([0.05, 0.0028, -0.045], [Math.PI / 2, 0, 0.14], () => b.cyl(0.0024, 0.096, 8, 0.0005, 0.0016)));
  }));
  b.part('resume', () => b.at([-0.64, D.y + 0.001, -0.665], 0.24, () => { b.set({ color: PAPER, gloss: 0.08, dens: 330 }, () => { for (let i = 0; i < 3; i++) b.at([0.006 * i, 0.001 + i * 0.0012, -0.004 * i], -0.05 + i * 0.035, () => b.box(0.21, 0.001, 0.297, 0, 'xXYzZ')); }); b.set({ color: '#ffffff', mat: 'art', gloss: 0.08, dens: 480 }, () => b.at([0.005, 0.006, -0.003], [-Math.PI / 2, 0, 0.03], () => b.sheet(6, 8, 0.21, 0.297, (u, v) => [(u - 0.5) * 0.21, (v - 0.5) * 0.297, 0.013 * (Math.max(0, u - 0.6) / 0.4) ** 2 * (1 - v)], { tex: tex('resume') }))); }));
  b.part('report', () => b.at([-0.93, D.y + 0.001, -0.635], -0.2, () => {
    b.set({ color: '#4c3422', mat: 'wood', gloss: 0.4, dens: 260 }, () => b.at([0, 0.003, 0], 0, () => b.box(0.235, 0.006, 0.325, 0.002, 'xXYzZ', 1)));
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.1, dens: 460 }, () => b.at([0, 0.0085, 0.008], [-Math.PI / 2, 0, 0], () => b.quad(0.205, 0.29, tex('report'))));
    b.set({ color: '#b9bcc0', metal: 0.95, gloss: 0.65, dens: 300 }, () => { b.at([0, 0.012, -0.143], 0, () => b.box(0.1, 0.012, 0.03, 0.004, 'xXYzZ')); b.at([0, 0.02, -0.15], [0, 0, Math.PI / 2], () => b.at([0, -0.03, 0], 0, () => b.cyl(0.006, 0.06, 12))); });
  }));
  b.part('padlock', () => b.at([0.77, D.y, -0.67], -0.35, () => {
    b.set({ color: BRASS, metal: 0.95, gloss: 0.6, dens: 460 }, () => b.at([0, 0.012, 0], 0, () => b.box(0.056, 0.022, 0.046, 0.006, 'xXYzZ', 3)));
    b.set({ color: '#c3c7cb', metal: 1, gloss: 0.75, dens: 300 }, () => b.tube(curve([[-0.019, 0.012, -0.02], [-0.019, 0.012, -0.045], [-0.012, 0.012, -0.061], [0, 0.012, -0.066], [0.012, 0.012, -0.061], [0.019, 0.012, -0.045], [0.019, 0.012, -0.02]], 24), 0.0045, 10));
    b.set({ color: '#2a2018', dens: 300 }, () => b.at([0, 0.0232, 0.003], [-Math.PI / 2, 0, 0], () => b.lathe([[[0.0045, 0], [0, 0.0005]]], 12)));
    // two picks and a tension wrench
    b.set({ color: '#8f9499', metal: 0.95, gloss: 0.55, dens: 260 }, () => { for (const [x, a] of [[-0.062, 0.12], [-0.078, 0.02], [-0.094, -0.09]]) b.at([x, 0.0015, 0.004], a, () => { b.box(0.0055, 0.0018, 0.052, 0.0008, 'xXYzZ', 1); b.at([0, 0, -0.052], 0, () => b.box(0.0022, 0.0014, 0.055, 0, 'xXYz')); b.at([0.002, 0, -0.08], 0.7, () => b.box(0.0018, 0.0014, 0.009, 0, 'xXYz')); }); });
  }));

  // ------------------------------------------------------------------ cork board with the attack path
  b.part('board', () => b.at([-0.06, 1.83, R.z0 + 0.012], 0, () => {
    b.set({ color: '#ad9b86', mat: 'cork', gloss: 0.05, dens: 330 }, () => b.at([0, 0, 0.004], 0, () => b.quad(1.14, 0.62, tex('cork'))));
    b.set({ color: PINE, mat: 'wood', gloss: 0.35, dens: 260 }, () => { b.at([0, 0.325, 0.004], 0, () => b.box(1.2, 0.034, 0.03, 0.005, 'xXyYZ')); b.at([0, -0.325, 0.004], 0, () => b.box(1.2, 0.034, 0.03, 0.005, 'xXyYZ')); for (const s of [-1, 1]) b.at([s * 0.585, 0, 0.004], 0, () => b.box(0.034, 0.616, 0.03, 0.005, 'xXZ')); });
    const spots: [number, number, number][] = [[-0.43, 0.15, 0.05], [-0.04, 0.17, -0.04], [0.4, 0.13, 0.06], [-0.38, -0.15, -0.05], [0.04, -0.14, 0.03], [0.42, -0.17, -0.06]];
    spots.forEach(([x, y, r], i) => b.set({ color: '#ffffff', mat: 'art', gloss: 0.07, dens: 420 }, () => b.at([x, y, 0.0085], [0, 0, r], () => b.sheet(5, 4, 0.22, 0.155, (u, v) => [(u - 0.5) * 0.22, (v - 0.5) * 0.155, 0.012 * (1 - v) ** 2 * (0.5 + 0.8 * Math.abs(u - 0.5))], { tex: tex(`card${i}` as 'card0') }))));
    const pin = spots.map(([x, y]) => [x, y + 0.062, 0.024] as P3);
    b.set({ color: '#f0a21c', gloss: 0.6, dens: 200 }, () => pin.forEach((p) => b.at([p[0], p[1], 0.01], [Math.PI / 2, 0, 0], () => b.lathe([[[0.0035, 0], [0.004, 0.009], [0.0085, 0.013], [0.007, 0.02], [0, 0.0215]]], 14))));
    // blue thread: 1 > 2 > 3 > 4 > 5 > 6
    b.set({ color: '#d9472b', mat: 'fabric', gloss: 0.1, dens: 120 }, () => { for (let i = 0; i < 5; i++) { const p = pin[i], q = pin[i + 1], m: P3 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.018, 0.026]; b.tube(curve([p, m, q], 12), 0.0026, 6); } });
  }));

  // ------------------------------------------------------------------ frames and poster, left of the board
  const frame = (w: number, h: number, art: 'cert' | 'stitch', col: string, bar = 0.022, mount = 0) => {
    b.set({ color: col, mat: 'wood', gloss: 0.5, dens: 260 }, () => { b.at([0, (h + bar) / 2, 0.012], 0, () => b.box(w + bar * 2, bar, 0.024, 0.004, 'xXyYZ')); b.at([0, -(h + bar) / 2, 0.012], 0, () => b.box(w + bar * 2, bar, 0.024, 0.004, 'xXyYZ')); for (const s of [-1, 1]) b.at([(s * (w + bar)) / 2, 0, 0.012], 0, () => b.box(bar, h, 0.024, 0.004, 'xXZ')); });
    if (mount) b.set({ color: PAPER, gloss: 0.05, dens: 200 }, () => b.at([0, 0, 0.006], 0, () => b.quad(w, h)));
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.4, dens: 420 }, () => b.at([0, 0, 0.0075], 0, () => b.quad(w - mount * 2, h - mount * 2, tex(art))));
  };
  // a printed sheet on a wall: thin, with the white of the paper along its cut edge, not quite flat, and lifting off the wall at the foot
  const print = (w: number, h: number, art: 'poster' | 'game1' | 'game2' | 'game3', lift: number, foot: number) => {
    const at = (u: number, v: number): P3 => [(u - 0.5) * w, (v - 0.5) * h, 0.002 + lift * (Math.max(0, foot - v) / foot) ** 2 * (0.3 + u) + 0.0009 * Math.sin(u * 7 + v * 4) * Math.sin(v * 9) * Math.min(1, 8 * (1 - v))];
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.12, dens: 300 }, () => b.sheet(8, 10, w, h, at, { tex: tex(art) }));
    b.aside(() => b.set({ color: '#e9e4d6', gloss: 0.06, dens: 60 }, () => { const e = 0.0013, side = (n: number, f: (q: number) => [number, number], ox: number, oy: number) => b.sheet(n, 1, 0.5, e, (q, k) => { const [u, v] = f(q), p = at(u, v); return [p[0] + ox * e * k, p[1] + oy * e * k, p[2] + 0.0001 - 0.0007 * k]; }); side(10, (q) => [0, q], -1, 0); side(10, (q) => [1, q], 1, 0); side(8, (q) => [q, 0], 0, -1); side(8, (q) => [q, 1], 0, 1); }));
  };
  b.part('cert', () => b.at([-0.985, 1.8, R.z0 + 0.002], 0, () => frame(0.40, 0.2875, 'cert', WOOD_D)));
  b.part('poster', () => b.at([-1.55, 1.72, R.z0 + 0.003], [0, 0, -0.012], () => { print(0.46, 0.644, 'poster', 0.02, 0.18); b.set({ color: '#cfe0ea', gloss: 0.3, dens: 150 }, () => { for (const s of [-1, 1]) b.at([s * 0.2, 0.32, 0.004], [0, 0, s * -0.6], () => b.quad(0.075, 0.026)); }); }));
  b.part('stitch', () => b.at([-0.985, 1.42, R.z0 + 0.002], 0, () => frame(0.2, 0.2, 'stitch', PINE, 0.016)));

  // ------------------------------------------------------------------ shelves, right. The books are added in the browser, one per writeup
  b.part('shelf', () => {
    const w = S.x1 - S.x0, cx = (S.x0 + S.x1) / 2, cz = R.z0 + S.depth / 2;
    b.set({ color: WOOD, mat: 'wood', gloss: 0.42, dens: 230 }, () => { for (const y of S.y) b.at([cx, y - 0.013, cz], 0, () => b.box(w, 0.026, S.depth, 0.004)); for (const x of [S.x0 + 0.013, S.x1 - 0.013]) b.at([x, (S.y[0] + S.y[2]) / 2, cz], 0, () => b.box(0.026, S.y[2] - S.y[0] - 0.026, S.depth, 0.004, 'xXZ')); });
    b.set({ color: WOOD_D, mat: 'wood', gloss: 0.2, dens: 150 }, () => b.at([cx, (S.y[0] + S.y[2]) / 2 - 0.013, R.z0 + 0.004], 0, () => b.quad(w - 0.05, S.y[2] - S.y[0] - 0.026)));
    // light strips tucked under the two upper boards
    b.set({ color: '#ffffff', mat: 'glow', glow: 0.8, dens: 20 }, () => { for (const y of [S.y[1], S.y[2]]) b.at([cx, y - 0.029, R.z0 + S.depth - 0.03], 0, () => b.box(w - 0.12, 0.005, 0.009, 0, 'yzZ')); });
  });
  for (const [i, y] of [S.y[0], S.y[1]].entries()) {
    // a plain block stands in for the books when the light is worked out, and a ghost panel in front of it records that light
    // (only as wide as the row is: the light reaches the empty end of the shelf)
    b.part('books-block', () => b.set({ color: '#7a7a78', dens: 8 }, () => b.at([S.bx0 + S.row / 2, y + 0.115, R.z0 + 0.095], 0, () => b.box(S.row, 0.23, 0.16, 0))), { hidden: true });
    b.part(`books-light${i}`, () => b.set({ dens: 150 }, () => b.at([(S.bx0 + S.bx1) / 2, y + 0.14, R.z0 + 0.178], 0, () => b.quad(S.bx1 - S.bx0, 0.28))), { ghost: true });
  }
  b.part('trophy', () => b.at([0.92, S.y[2], R.z0 + 0.12], -0.2, () => {
    b.set({ color: '#c79a3e', metal: 1, gloss: 0.72, dens: 300 }, () => {
      b.at([0, 0.05, 0], 0, () => b.lathe([[[0.034, 0], [0.03, 0.006], [0.012, 0.018], [0.009, 0.045], [0.014, 0.055], [0.01, 0.062]], [[0.01, 0.062], [0.034, 0.078], [0.052, 0.11], [0.058, 0.165]], [[0.058, 0.165], [0.056, 0.168], [0.054, 0.165]], [[0.054, 0.165], [0.046, 0.11], [0.02, 0.085], [0, 0.082]]], 32));
      for (const s of [-1, 1]) b.tube(curve([[s * 0.052, 0.198, 0], [s * 0.085, 0.196, 0], [s * 0.088, 0.16, 0], [s * 0.066, 0.138, 0], [s * 0.044, 0.142, 0]], 20), 0.0048, 8);
    });
    b.set({ color: '#24364c', mat: 'wood', gloss: 0.55, dens: 300 }, () => b.at([0, 0.025, 0], 0, () => b.box(0.105, 0.05, 0.09, 0.005, 'xXYzZ')));
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.5, metal: 0.3, dens: 500 }, () => b.at([0, 0.025, 0.0455], 0, () => b.quad(0.084, 0.021, tex('plaque'))));
  }));
  // a knight's great helm, small enough for a shelf: a ridge down the front, a slit to see through, a brass cross and a red plume
  b.part('helm', () => b.at([1.2, S.y[2], R.z0 + 0.13], -0.42, () => {
    const H = 0.196, rad = (y: number, a: number, out = 0): [number, number] => { const t = y / H, k = 1 + 0.09 * Math.max(0, 0.42 - t) - 0.2 * Math.max(0, t - 0.62) / 0.38, ridge = 0.02 * Math.max(0, Math.cos(a)) ** 9 * (1.15 - 0.5 * Math.abs(t - 0.45)); return [Math.sin(a) * (0.066 * k + out), Math.cos(a) * (0.074 * k + out) + ridge]; };
    const dip = (a: number, y: number) => y - 0.022 * Math.max(0, Math.cos(a)) ** 5 * Math.max(0, 1 - y / 0.07);
    const band = (y0: number, y1: number, n: number, out = 0, a0 = 0, a1 = Math.PI * 2, m = 48) => b.sheet(m, n, 0.07 * Math.abs(a1 - a0), y1 - y0, (u, v) => { const y = y0 + (y1 - y0) * v, a = a0 + (a1 - a0) * u, [x, z] = rad(y, a, out); return [x, dip(a, y) + 0.022, z]; });
    b.set({ color: '#d3dae2', metal: 0.5, gloss: 0.62, dens: 420 }, () => { band(0, H, 18); b.sheet(48, 6, 0.42, 0.06, (u, v) => { const a = u * Math.PI * 2, [x, z] = rad(H, a), k = Math.cos((v * Math.PI) / 2); return [x * k, H + 0.022 + 0.026 * Math.sin((v * Math.PI) / 2), z * k]; }); });
    b.set({ color: '#aeb7c1', metal: 0.6, gloss: 0.55, dens: 330 }, () => { band(0, 0.012, 1, 0.003); band(H - 0.014, H, 1, 0.0026); });
    b.set({ color: '#050607', gloss: 0.05, dens: 200 }, () => { for (const s of [-1, 1]) { band(0.121, 0.133, 1, 0.0022, s * 0.13, s * 0.86, 12); for (let i = 0; i < 12; i++) { const a = s * (0.3 + (i % 4) * 0.13), y = 0.052 + Math.floor(i / 4) * 0.015; band(y, y + 0.0058, 1, 0.002, a - 0.036, a + 0.036, 2); } } });
    b.set({ color: '#d9a83f', metal: 0.75, gloss: 0.66, dens: 420 }, () => { band(0.008, H - 0.002, 14, 0.0042, -0.085, 0.085, 6); band(0.135, 0.1455, 1, 0.0036, -1.0, 1.0, 22); band(0.1085, 0.119, 1, 0.0036, -1.0, 1.0, 22); });
    b.set({ color: '#a8281c', mat: 'fabric', gloss: 0.12, dens: 330 }, () => { for (let k = 0; k < 5; k++) { const o = (k - 2) * 0.006; b.tube(curve([[o * 0.3, H + 0.046, 0.004], [o, H + 0.088, -0.012], [o * 1.8, H + 0.1, -0.05], [o * 2.4, H + 0.06, -0.092], [o * 2.8, H + 0.008, -0.108]], 20), (t) => 0.0105 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.84)) ** 0.7 + 0.001, 9); } });
  }));
  b.part('router', () => b.at([1.72, S.y[2], R.z0 + 0.12], -0.3, () => {
    b.set({ color: '#23262b', gloss: 0.35, dens: 220 }, () => { b.at([0, 0.019, 0], 0, () => b.box(0.23, 0.032, 0.14, 0.008, 'xXYzZ', 3)); for (const [x, a] of [[-0.09, 0.14], [0, 0], [0.09, -0.12]]) b.at([x, 0.03, -0.062], [0, 0, a], () => b.cyl(0.0065, 0.17, 12, 0.003, 0.0048)); });
  }));
  b.part('cactus', () => b.at([1.47, S.y[2], R.z0 + 0.13], 0, () => {
    b.set({ color: '#dfe5e9', gloss: 0.5, dens: 260 }, () => b.lathe([[[0, 0], [0.034, 0]], [[0.034, 0], [0.042, 0.055]], [[0.042, 0.055], [0.04, 0.058], [0.037, 0.052], [0, 0.05]]], 40));
    b.set({ color: '#4d7a4a', gloss: 0.2, dens: 330 }, () => { const rib = (r: number, h: number) => b.sheet(54, 10, r * 6.3, h, (u, v) => { const a = u * Math.PI * 2, t = Math.min(1, v * 1.02), rr = r * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.55) / 0.45) ** 2)) * (1 + 0.09 * Math.cos(a * 9)); return [Math.sin(a) * rr, h * t, Math.cos(a) * rr]; }); b.at([0, 0.045, 0], 0, () => rib(0.026, 0.12)); b.at([0.022, 0.095, 0.004], [0, 0, -0.75], () => rib(0.012, 0.055)); });
    // its spines: small stars along every rib
    b.aside(() => b.set({ color: '#e6dcb4', gloss: 0.2, dens: 8 }, () => { const prick = (r: number, h: number, rows: number) => { for (let k = 0; k < 9; k++) { // one strip for a whole rib: between two spines it has no width, so nobody sees it
      const L: P3[] = [], a = (k / 9) * Math.PI * 2, S1 = Math.sin(a), C1 = Math.cos(a); for (let j = 0; j < rows; j++) for (let q = 0; q < 3; q++) { const t = 0.08 + (0.86 * (j + (k % 2) * 0.5)) / rows, rr = r * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.55) / 0.45) ** 2)) * 1.09, g = q * 2.1 + k + j, l = r * 0.2, at = (x: number, y: number, z: number): P3 => [S1 * (rr + z) + C1 * x, h * t + y, C1 * (rr + z) - S1 * x], tip = at(Math.cos(g) * l, Math.sin(g) * l, l * 0.8), foot = at(0, 0, 0); L.push(foot, foot, at(-0.0003, 0, 0), at(0.0003, 0, 0), tip, tip); }
      b.grid(1, L.length / 2 - 1, L, L.map(() => [S1, 0, C1] as P3), 0.001, h); } }; b.at([0, 0.045, 0], 0, () => prick(0.026, 0.12, 9)); b.at([0.022, 0.095, 0.004], [0, 0, -0.75], () => prick(0.012, 0.055, 6)); }));
  }));

  // ------------------------------------------------------------------ filing cabinet, with the AI rig on top
  b.part('cabinet', () => b.at([1.42, 0, -1.04], -0.04, () => {
    b.set({ color: '#66738c', gloss: 0.42, dens: 200 }, () => { b.at([0, 0.29, 0], 0, () => b.box(0.46, 0.58, 0.52, 0.007, 'xXYz')); b.at([0, 0.29, 0.245], 0, () => b.box(0.445, 0.565, 0.02, 0.002, 'Z', 1)); });
  }));
  // the locked drawer. The padlock on its hasp comes off when somebody picks the one on the desk
  b.part('lower', () => b.at([1.42, 0, -1.04], -0.04, () => {
    b.set({ color: '#66738c', gloss: 0.42, dens: 240 }, () => b.at([0, 0.153, 0.262], 0, () => b.box(0.43, 0.262, 0.018, 0.005, 'xXyYZ')));
    b.set({ color: '#ffffff', mat: 'art', dens: 420 }, () => b.at([0, 0.215, 0.2716], 0, () => b.quad(0.09, 0.045, tex('label1')))); b.set({ color: '#b9bcc0', metal: 0.95, gloss: 0.6, dens: 260 }, () => b.at([0, 0.165, 0.272], 0, () => b.tube(curve([[-0.05, 0, 0], [-0.048, 0, 0.02], [0, 0, 0.024], [0.048, 0, 0.02], [0.05, 0, 0]], 16), 0.005, 8)));
    b.inside(PULL.cabinet, () => {
      b.set({ color: '#56627a', gloss: 0.3, dens: 150 }, () => { b.at([0, 0.153, 0.2525], [0, Math.PI, 0], () => b.quad(0.42, 0.24)); b.at([0, 0.06, 0.03], [-Math.PI / 2, 0, 0], () => b.quad(0.4, 0.44)); for (const s of [-1, 1]) b.at([s * 0.2, 0.13, 0.03], 0, () => b.box(0.004, 0.14, 0.44, 0, 'xXY')); });
      // a folder with drawings, and a pair of paper 3D glasses on it
      b.set({ color: '#caa866', gloss: 0.06, dens: 260 }, () => b.at([0, 0.085, 0.09], [0.08, 0.06, 0], () => b.box(0.31, 0.02, 0.22, 0.002, 'xXYzZ', 1))); b.set({ color: '#ffffff', mat: 'art', gloss: 0.08, dens: 500 }, () => b.at([-0.07, 0.0995, 0.13], [-Math.PI / 2 + 0.08, 0, 0.06], () => b.quad(0.11, 0.042, tex('prize'))));
      b.at([0.055, 0.104, 0.075], [0.08, -0.25, 0], () => { b.set({ color: '#f1ece0', gloss: 0.1, dens: 420 }, () => { b.at([0, 0.001, 0], 0, () => b.box(0.145, 0.0014, 0.045, 0, 'xXYzZ')); for (const s of [-1, 1]) b.at([s * 0.078, 0.006, -0.045], [0.06, s * 0.22, 0], () => b.box(0.013, 0.0014, 0.1, 0, 'xXYzZ')); }); for (const [s, c] of [[-1, '#d8402c'], [1, '#2f8fd0']] as const) b.set({ color: c, gloss: 0.85, dens: 330 }, () => b.at([s * 0.036, 0.0021, -0.001], [-Math.PI / 2, 0, 0], () => b.quad(0.052, 0.031))); });
    });
  }));
  b.part('drawer', () => b.at([1.42, 0, -1.04], -0.04, () => {
    b.set({ color: '#66738c', gloss: 0.42, dens: 240 }, () => { b.at([0, 0.431, 0.262], 0, () => b.box(0.43, 0.262, 0.018, 0.005, 'xXyYZ')); b.inside(PULL.cabinet, () => { b.at([0, 0.43, 0.2525], [0, Math.PI, 0], () => b.quad(0.42, 0.24)); b.at([0, 0.36, 0.03], 0, () => b.box(0.4, 0.006, 0.44, 0, 'Y')); for (const s of [-1, 1]) b.at([s * 0.2, 0.42, 0.03], 0, () => b.box(0.004, 0.12, 0.44, 0, 'xXY')); }); });
    b.inside(PULL.cabinet, () => { for (let i = 0; i < 6; i++) { const x = (i % 2) * 0.01, z = 0.2 - i * 0.055, t = (i % 3) - 1; b.set({ color: ['#c9a86a', '#b9c3cf', '#c9a86a', '#8fae8b', '#c9a86a', '#d0a08a'][i], gloss: 0.05, dens: 170 }, () => { b.at([x, 0.43, z], [-0.1, 0, 0], () => b.box(0.37, 0.15, 0.004, 0, 'YZxX')); b.at([x + t * 0.12, 0.512, z - 0.0085], [-0.1, 0, 0], () => b.box(0.09, 0.022, 0.003, 0.001, 'YZxX', 1)); }); b.set({ color: '#f1ede2', gloss: 0.04, dens: 120 }, () => b.at([x, 0.433, z - 0.012], [-0.1, 0, 0], () => b.box(0.35, 0.148, 0.01, 0, 'YZ'))); } });
    b.set({ color: '#ffffff', mat: 'art', dens: 420 }, () => b.at([0, 0.493, 0.2716], 0, () => b.quad(0.09, 0.045, tex('label0'))));
    b.set({ color: '#b9bcc0', metal: 0.95, gloss: 0.6, dens: 260 }, () => b.at([0, 0.443, 0.272], 0, () => b.tube(curve([[-0.05, 0, 0], [-0.048, 0, 0.02], [0, 0, 0.024], [0.048, 0, 0.02], [0.05, 0, 0]], 16), 0.005, 8)));
  }));
  b.part('rig', () => b.at([1.44, 0.581, -1.06], -0.3, () => {
    const w = 0.21, h = 0.43, d = 0.4;
    b.set({ color: '#3b4148', gloss: 0.45, dens: 230 }, () => { b.at([0, h / 2, 0], 0, () => b.box(w, h, d, 0.006, 'XYz')); b.at([0, h / 2, d / 2], 0, () => b.box(w, h, 0.012, 0.005, 'xXyYZ')); for (const y of [0.008, h - 0.008]) b.at([-w / 2 + 0.004, y, 0], 0, () => b.box(0.008, 0.016, d, 0.001, 'xXyY', 1)); for (const z of [-d / 2 + 0.008, d / 2 - 0.008]) b.at([-w / 2 + 0.004, h / 2, z], 0, () => b.box(0.008, h - 0.03, 0.016, 0.001, 'xXzZ', 1)); });
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.4, dens: 420 }, () => b.at([0, h / 2, d / 2 + 0.0063], 0, () => b.quad(0.19, 0.356, tex('tower'))));
    // inside, seen through the side panel: board, card, fans
    b.set({ color: '#4a5058', dens: 150, gloss: 0.3 }, () => { b.at([w / 2 - 0.012, h / 2, 0], [0, -Math.PI / 2, 0], () => b.quad(d - 0.02, h - 0.02)); b.at([-0.01, 0.06, 0], 0, () => b.box(0.17, 0.09, d - 0.03, 0.003, 'xYzZ', 1)); });
    b.set({ color: '#2d5f9a', dens: 150, gloss: 0.3 }, () => b.at([w / 2 - 0.02, 0.27, -0.03], 0, () => b.box(0.006, 0.26, 0.24, 0, 'xYyzZ')));
    b.set({ color: '#58b030', gloss: 0.5, dens: 260 }, () => b.at([0.01, 0.2, -0.02], 0, () => b.box(0.13, 0.05, 0.27, 0.005)));
    b.set({ color: '#a7abb0', metal: 0.9, gloss: 0.5, dens: 200 }, () => b.at([0.03, 0.32, -0.05], 0, () => b.box(0.07, 0.1, 0.1, 0.002)));
    b.set({ color: '#48b8ff', mat: 'glow', glow: 0.55, dens: 60 }, () => b.at([-0.0565, 0.2, -0.02], 0, () => b.box(0.002, 0.006, 0.2, 0, 'x')));
  }));

  // ------------------------------------------------------------------ chair
  b.part('chair', () => b.at(CHAIR.p, CHAIR.yaw, () => {
    b.set({ color: '#2f656b', mat: 'fabric', gloss: 0.1, dens: 190 }, () => {
      b.at([0, 0.47, 0], 0, () => b.box(0.48, 0.075, 0.46, 0.03, undefined, 3));
      // the backrest: one closed cushion, round at every edge
      const h2 = (BACK.y1 - BACK.y0) / 2, ym = BACK.y0 + h2, r = BACK.t * 0.95, arc = (n: number, f: (k: number) => [number, number]) => Array.from({ length: n + 1 }, (_, k) => f(k / n)), q = Math.PI / 2;
      const prof = [...arc(5, (k) => [-h2 + r - r * Math.cos(k * q), r * Math.sin(k * q)]), ...arc(10, (k) => [-h2 + r + (2 * h2 - 2 * r) * k, r]).slice(1), ...arc(5, (k) => [h2 - r + r * Math.sin(k * q), r * Math.cos(k * q)]).slice(1)], e = 0.88;
      for (const s of [1, -1]) b.sheet(28, prof.length - 1, 0.46, 0.4, (u, v) => { const [dy, dz] = prof[Math.round(v * (prof.length - 1))], y = ym + dy, W = BACK.w(y), a = (u - 0.5) * 2, m = Math.abs(a), t = m < e ? 0 : (m - e) / (1 - e), x = Math.sign(a) * (m < e ? (m / e) * (W - r) : W - r + r * Math.sin(t * q)) * (1 - 0.06 * (1 - dz / r)); return [x, y, BACK.z(x, y) + s * dz * Math.cos(t * q)]; });
    });
    b.set({ color: '#4b4f54', metal: 0.8, gloss: 0.5, dens: 120 }, () => { b.at([0, 0.09, 0], 0, () => b.cyl(0.024, 0.35, 14)); b.tube(curve([[0, 0.43, -0.1], [0, 0.42, -0.26], [0, 0.55, -0.305], [0, 0.72, -0.29]], 14), 0.013, 8); for (const s of [-1, 1]) b.tube(curve([[s * 0.2, 0.438, 0.02], [s * 0.262, 0.445, 0.02], [s * 0.284, 0.5, 0.012], [s * 0.284, 0.6, 0.0], [s * 0.284, 0.652, 0.0]], 18), 0.0105, 8); for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; b.tube([[0, 0.1, 0], [Math.sin(a) * 0.15, 0.085, Math.cos(a) * 0.15], [Math.sin(a) * 0.27, 0.06, Math.cos(a) * 0.27]], 0.013, 8); b.at([Math.sin(a) * 0.27, 0.027, Math.cos(a) * 0.27], [0, a, Math.PI / 2], () => b.at([0, -0.012, 0], 0, () => b.cyl(0.026, 0.024, 14))); } });
    b.set({ color: '#23262a', gloss: 0.3, dens: 200 }, () => { for (const s of [-1, 1]) b.at([s * 0.284, 0.662, -0.005], 0, () => b.box(0.05, 0.024, 0.21, 0.011, undefined, 3)); });
  }));

  // a canvas backpack dropped on the seat. It belongs to the chair: when one turns, so does the other
  b.part('bag', () => b.at(CHAIR.p, CHAIR.yaw, () => b.at([0.015, 0.7, -0.045], [-0.13, 0.12, 0.05], () => {
    b.set({ color: '#c08a34', mat: 'fabric', gloss: 0.08, dens: 260 }, () => {
      b.loft([[{ w: 0.002, h: 0.002, r: 0.0008, z: -0.076 }, { w: 0.22, h: 0.3, r: 0.07, z: -0.075 }, { w: 0.27, h: 0.36, r: 0.085, z: -0.06 }, { w: 0.29, h: 0.385, r: 0.09, z: -0.03 }, { w: 0.29, h: 0.385, r: 0.09, z: 0.025 }, { w: 0.27, h: 0.365, r: 0.085, z: 0.055 }, { w: 0.21, h: 0.3, r: 0.07, z: 0.07 }, { w: 0.002, h: 0.002, r: 0.0008, z: 0.074 }]], 7);
      b.loft([[{ w: 0.225, h: 0.165, r: 0.04, z: 0.05, y: -0.085 }, { w: 0.225, h: 0.165, r: 0.04, z: 0.092, y: -0.085 }, { w: 0.205, h: 0.145, r: 0.035, z: 0.106, y: -0.085 }, { w: 0.15, h: 0.095, r: 0.03, z: 0.111, y: -0.085 }, { w: 0.002, h: 0.002, r: 0.0008, z: 0.112, y: -0.085 }]], 6);
    });
    b.set({ color: '#5a3420', gloss: 0.35, dens: 260 }, () => { b.tube(curve([[-0.045, 0.186, -0.03], [-0.04, 0.226, -0.03], [0, 0.238, -0.03], [0.04, 0.226, -0.03], [0.045, 0.186, -0.03]], 16), 0.0075, 8); for (const s of [-1, 1]) { b.at([s * 0.062, 0.0, 0.112], [0, 0, 0], () => b.box(0.021, 0.085, 0.006, 0.002, 'xXyYZ', 1)); b.tube(curve([[s * 0.09, 0.15, -0.07], [s * 0.115, 0.05, -0.1], [s * 0.12, -0.08, -0.098], [s * 0.1, -0.165, -0.066]], 18), 0.011, 8); } b.at([0, 0.075, 0.0735], [-0.12, 0, 0], () => b.box(0.062, 0.044, 0.005, 0.002, 'xXyYZ', 1)); });
    b.set({ color: BRASS, metal: 0.85, gloss: 0.6, dens: 260 }, () => { for (const s of [-1, 1]) b.at([s * 0.062, -0.028, 0.117], 0, () => b.box(0.027, 0.017, 0.004, 0.001, 'xXyYZ', 1)); b.tube(curve([[-0.142, -0.05, 0.03], [-0.143, 0.06, 0.03], [-0.115, 0.158, 0.03], [0, 0.189, 0.03], [0.115, 0.158, 0.03], [0.143, 0.06, 0.03], [0.142, -0.05, 0.03]], 40), 0.0026, 5); b.at([0.143, -0.06, 0.032], 0, () => b.box(0.007, 0.022, 0.003, 0.001, 'xXyYZz', 1)); });
  })));

  // ------------------------------------------------------------------ floor: rug, basket, cable
  b.part('rug', () => b.at([0.02, 0.006, 0.34], 0.03, () => { b.set({ color: '#ffffff', mat: 'art', gloss: 0.04, dens: 170 }, () => b.at([0, 0.002, 0], [-Math.PI / 2, 0, 0], () => b.quad(1.9, 1.21, tex('rug')))); b.set({ color: '#dfe8ee', mat: 'fabric', dens: 60 }, () => { for (const s of [-1, 1]) for (let i = 0; i < 46; i++) b.at([s * 0.972, 0, -0.59 + i * 0.0262], s * (b.rnd() - 0.5) * 0.4, () => b.box(0.045, 0.003, 0.007, 0, 'Y')); }); }));
  // a page somebody was not happy with: pressed into a ball, so all ridges and hollows
  const crumpled = (r: number, seed: number, flat = r) => { // flat: the size it has in the picture of the light
    const press = Array.from({ length: 18 }, (_, f) => { const g = f * 2.39996 + seed * 1.7, s = 1 - (2 * (f + 0.5)) / 18, c = Math.sqrt(1 - s * s), w = 0.9 + 0.12 * Math.sin(f * 12.9 + seed * 4.1); return [(c * Math.sin(g)) / w, s / w, (c * Math.cos(g)) / w]; }), nu = 30, nv = 18, pts: P3[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const a = (i / nu) * Math.PI * 2, t = (j / nv - 0.5) * Math.PI, x = Math.sin(a) * Math.cos(t), y = Math.sin(t), z = Math.cos(a) * Math.cos(t); let k = 1.14;
      // pressed in from many sides: flat pieces, and an edge where two of them meet. The small creases are in the surface (fine.ts)
      let most = 0; for (const p of press) most = Math.max(most, x * p[0] + y * p[1] + z * p[2]); k = Math.min(k, 1 / Math.max(most, 0.2));
      const q = 1 - Math.abs(Math.sin(x * 4.1 + y * 1.7 + seed) + Math.sin(y * 4.6 - z * 1.3 - seed * 2) + Math.sin(z * 4.4 + x * 1.1 + seed * 3)) / 3; k -= 0.13 * q ** 5; pts.push([x * r * k, y * r * k, z * r * k]);
    }
    b.grid(nu, nv, pts, null, flat * 6, flat * 3, { closed: true });
  };
  b.part('bin', () => b.at([-0.86, 0, -0.42], 0, () => {
    b.set({ color: '#8d9092', metal: 0.7, gloss: 0.4, dens: 180 }, () => b.lathe([[[0, 0.004], [0.095, 0.004]], [[0.095, 0], [0.128, 0.29]], [[0.128, 0.29], [0.133, 0.294], [0.128, 0.299], [0.123, 0.294]], [[0.123, 0.294], [0.092, 0.01], [0, 0.01]]], 30));
    b.set({ color: '#eef1f3', mat: 'crumple', gloss: 0.05, dens: 200 }, () => { for (const [x, y, z, r] of [[0.03, 0.24, 0.02, 0.048], [-0.045, 0.25, -0.02, 0.044], [0.0, 0.285, -0.045, 0.04], [0.055, 0.262, -0.05, 0.036]]) b.at([x, y, z], x * 40, () => b.aside(() => crumpled(r * 1.2, x * 90 + 3, r), 2)); });
  }));
  // a football, half under the desk
  b.part('ball', () => b.at([0.33, 0.108, -0.98], 0.6, () => b.set({ color: '#ffffff', mat: 'art', gloss: 0.38, dens: 330 }, () => b.sheet(32, 20, 0.66, 0.33, (u, v) => { const a = u * Math.PI * 2, t = (v - 0.5) * Math.PI; return [Math.sin(a) * Math.cos(t) * 0.108, Math.sin(t) * 0.108, Math.cos(a) * Math.cos(t) * 0.108]; }, { tex: tex('ball') }))), { loose: true });
  toys(b, (f) => b.at(MON.pos, MON.yaw, () => b.at([-0.12, MON.cy + 0.1966, 0.165], 0.06, f)));
  // a red scarf, pinned under the shelf
  b.part('scarf', () => b.at([1.36, 1.147, R.z0 + 0.012], 0, () => {
    const hang = (x: number) => -0.018 * (1 - (x / 0.5) ** 2) + 0.004 * Math.sin(x * 21); b.set({ color: '#ffffff', mat: 'art', gloss: 0.05, dens: 260 }, () => b.sheet(44, 6, 1, 0.115, (u, v) => { const x = (u - 0.5); return [x, (v - 0.5) * 0.115 + hang(x), 0.004 + 0.005 * Math.sin(x * 26 + v * 2) + 0.004 * Math.sin(x * 61)]; }, { tex: tex('scarf') }));
    b.set({ color: '#5e1916', mat: 'fabric', gloss: 0.04, dens: 90 }, () => { for (const s of [-1, 1]) for (let i = 0; i < 13; i++) b.at([s * 0.524, (i - 6) * 0.0088 + hang(0.5), 0.005], [0, 0, (b.rnd() - 0.5) * 0.3], () => b.box(0.05, 0.004, 0.003, 0, 'YyZ')); });
    b.set({ color: BRASS, metal: 0.9, gloss: 0.7, dens: 200 }, () => { for (const s of [-0.47, 0.47]) b.at([s, 0.04 + hang(s), 0.012], [Math.PI / 2, 0, 0], () => b.lathe([[[0.006, 0], [0.007, 0.003], [0, 0.006]]], 12)); });
  }));
  // pages from three old games above the cabinet, different sizes, taped up without a spirit level
  ([['game1', -0.98, 1.585, 0.34, 0.464, 0.014], ['game2', -0.545, 1.63, 0.44, 0.33, -0.016], ['game3', -0.11, 1.565, 0.33, 0.45, 0.021]] as const).forEach(([id, z, y, w, h, tilt]) => b.part(id, () => b.at([R.x1 - 0.003, y, z], -Math.PI / 2, () => b.at([0, 0, 0], [0, 0, tilt], () => {
    print(w, h, id, 0.016, 0.16);
    b.set({ color: '#cfe0ea', gloss: 0.3, dens: 150 }, () => { for (const s of [-1, 1]) b.at([s * (w / 2 - 0.026), h / 2 - 0.004, 0.004], [0, 0, s * -0.6 + tilt * 4], () => b.quad(0.062, 0.022)); });
  }))));
  // the whiteboard, on the open part of the right wall where you can walk up to it: what is going on now
  b.part('now', () => b.at([R.x1 - 0.002, 1.5, 0.62], -Math.PI / 2, () => {
    b.set({ color: '#ffffff', mat: 'art', gloss: 0.5, dens: 330 }, () => b.at([0, 0, 0.012], 0, () => b.quad(0.84, 0.56, tex('now')))); b.set({ color: '#b4bcc5', metal: 0.85, gloss: 0.5, dens: 200 }, () => { for (const s of [-1, 1]) { b.at([0, s * 0.289, 0.01], 0, () => b.box(0.876, 0.018, 0.022, 0.004, 'xXyYZ')); b.at([s * 0.429, 0, 0.01], 0, () => b.box(0.018, 0.56, 0.022, 0.004, 'xXZ')); } b.at([0, -0.302, 0.036], 0, () => b.box(0.4, 0.008, 0.06, 0.002, 'xXyYZ')); });
    for (const [x, c] of [[-0.12, '#1d3f8a'], [-0.03, '#b3301f'], [0.055, '#1f6e3a']] as const) b.at([x, -0.2915, 0.04], [0, 0.1, Math.PI / 2], () => { b.set({ color: '#eef1f3', gloss: 0.5, dens: 200 }, () => b.at([0, -0.03, 0], 0, () => b.cyl(0.0065, 0.055, 10))); b.set({ color: c, gloss: 0.5, dens: 200 }, () => b.at([0, 0.025, 0], 0, () => b.cyl(0.0068, 0.03, 10))); }); b.set({ color: '#3a4656', mat: 'fabric', dens: 200 }, () => b.at([0.14, -0.285, 0.04], 0, () => b.box(0.075, 0.026, 0.036, 0.004, 'xXYzZ', 1)));
  }));
  // a small stand in the corner with an old, loud printer on it
  b.part('stand', () => b.at([-1.6, 0, -1.07], 0.2, () => { b.set({ color: WOOD_D, mat: 'wood', gloss: 0.4, dens: 150 }, () => { b.at([0, 0.545, 0], 0, () => b.box(0.5, 0.026, 0.4, 0.005)); b.at([0, 0.2, 0], 0, () => b.box(0.44, 0.02, 0.34, 0.003, 'yYzZ')); for (const x of [-0.225, 0.225]) for (const z of [-0.175, 0.175]) b.at([x, 0.266, z], 0, () => b.box(0.034, 0.532, 0.034, 0.004, 'xXzZ')); }); b.set({ color: '#eef0ea', gloss: 0.06, dens: 170 }, () => b.at([0.02, 0.245, 0], 0.08, () => b.box(0.3, 0.07, 0.24, 0.001, 'xXYzZ', 1))); }));
  b.part('printer', () => b.at([-1.6, 0.558, -1.07], 0.2, () => {
    b.set({ color: '#cdc7b4', gloss: 0.25, dens: 260 }, () => { b.at([0, 0.055, 0], 0, () => b.box(0.42, 0.098, 0.3, 0.012, 'xXYzZ', 3)); b.at([0, 0.118, -0.09], 0, () => b.box(0.4, 0.034, 0.1, 0.01, 'xXYzZ', 3)); }); b.set({ color: '#2e3339', gloss: 0.7, dens: 200 }, () => { b.at([0, 0.119, 0.03], [0.16, 0, 0], () => b.box(0.39, 0.03, 0.105, 0.006, 'xXYzZ', 2)); b.at([0, 0.004, 0], 0, () => b.box(0.4, 0.008, 0.28, 0, 'xXzZ')); });
    b.set({ color: '#3a4047', gloss: 0.5, dens: 200 }, () => b.at([0.21, 0.09, -0.03], [0, 0, -Math.PI / 2], () => b.cyl(0.021, 0.022, 16))); b.set({ color: '#ffffff', mat: 'art', gloss: 0.3, dens: 500 }, () => b.at([0.105, 0.0655, 0.1505], 0, () => b.quad(0.176, 0.044, tex('panel'))));
  }));
  // the paper in it: comes up out of the slot and leans back; it climbs while the printer works
  b.part('sheet', () => b.at([-1.6, 0.558, -1.07], 0.2, () => b.set({ color: '#ffffff', mat: 'art', gloss: 0.05, dens: 300 }, () => b.sheet(4, 12, 0.32, 0.2, (u, v) => { const t = v * 1.15; return [(u - 0.5) * 0.32, 0.1 + 0.155 * Math.sin(t * 1.15), -0.034 - 0.09 * (1 - Math.cos(t * 1.25))]; }, { tex: tex('listing') }))));
  b.part('paper', () => b.set({ color: '#eef1f3', mat: 'crumple', gloss: 0.05, dens: 200 }, () => b.at(CRUMPLED.home, 0.7, () => b.aside(() => crumpled(0.0405, 1), 2))), { loose: true });
  b.part('cables', () => b.set({ color: '#1b1d20', gloss: 0.3, dens: 70 }, () => {
    b.tube(curve([[-0.12, 1.0, -1.2], [-0.16, 0.86, -1.3], [-0.2, 0.7, -1.33], [-0.1, 0.3, -1.3], [0.2, 0.06, -1.24], [0.7, 0.03, -1.2], [1.16, 0.05, -1.22]], 40), 0.0045, 6);
    b.tube(curve([[-0.7, 0.77, -1.2], [-0.72, 0.72, -1.33], [-0.66, 0.4, -1.31], [-0.5, 0.05, -1.26], [-0.1, 0.02, -1.22], [0.3, 0.02, -1.26]], 36), 0.0035, 6);
    b.set({ color: '#dfe4e8', dens: 160 }, () => b.at([0.42, 0.02, -1.22], 0.05, () => b.box(0.28, 0.035, 0.055, 0.006, 'xXYZ')));
  }));
  // switch by the window side: a plain light switch plate on the back wall
  // ------------------------------------------------------------------ the string of small bulbs
  b.part('string', () => {
    b.set({ color: '#141b18', gloss: 0.2, dens: 60 }, () => { b.tube(curve(STRING, 96), 0.0026, 5); for (const [x, y, z] of BULBS) b.at([x, y + 0.009, z], 0, () => b.cyl(0.0052, 0.016, 7)); });
    b.set({ color: '#ffffff', mat: 'glow', glow: 0.6, dens: 40 }, () => { for (const p of BULBS) b.at(p, 0, () => b.ball(0.0105, 9)); });
  });
  b.part('switch', () => b.at([0.62, 1.27, R.z0], 0, () => { b.set({ color: '#f0f3f5', gloss: 0.45, dens: 260 }, () => { b.at([0, 0, 0.004], 0, () => b.box(0.075, 0.115, 0.009, 0.003, 'xXyYZ')); b.at([0, 0, 0.0105], [0.12, 0, 0], () => b.box(0.028, 0.052, 0.008, 0.002, 'xXyYZ')); }); }));
  // under it, a dimmer for the whole room
  b.part('dimmer', () => b.at([0.62, 1.135, R.z0], 0, () => { b.set({ color: '#f0f3f5', gloss: 0.45, dens: 260 }, () => b.at([0, 0, 0.004], 0, () => b.box(0.075, 0.085, 0.009, 0.003, 'xXyYZ'))); b.set({ color: '#c3cad1', metal: 0.6, gloss: 0.55, dens: 330 }, () => b.at([0, 0, 0.008], [Math.PI / 2, 0, 0], () => b.lathe([[[0.022, 0], [0.0205, 0.012], [0.019, 0.014]], [[0.019, 0.014], [0, 0.0145]]], 26))); b.set({ color: '#d9472b', gloss: 0.4, dens: 200 }, () => b.at([0, 0.013, 0.0228], 0, () => b.box(0.0025, 0.009, 0.001, 0, 'xXyYZ'))); }));
  return b;
}
