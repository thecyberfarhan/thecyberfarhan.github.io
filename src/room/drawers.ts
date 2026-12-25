// What lies in the two desk drawers. Every thing is a part of its own, so it can be picked up by itself.
import { curve, type Builder, type P3 } from './geo.ts';
import { DESK as D, PULL, tex, type ArtKey } from './layout.ts';
export const TRAY = D.y - 0.1345;
type P2 = [number, number];

// a flat piece with a rounded top edge, lying on y = 0: between two lines that run side by side (or, closed, between a hole and an outline)
function slab(b: Builder, n: number, A: (t: number) => P2, B: (t: number) => P2, h: number, wide: number, long: number) {
  const e = Math.min(0.0005, h * 0.3), mix = (p: P2, q: P2, k: number): P2 => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0] + ((q[0] - p[0]) * k) / l, p[1] + ((q[1] - p[1]) * k) / l]; };
  b.sheet(n, 1, long, wide, (u, v) => { const p = A(u), q = B(u), r = v ? mix(q, p, e) : mix(p, q, e); return [r[0], h, r[1]]; });
  for (const [P, Q] of [[A, B], [B, A]]) b.sheet(n, 2, long, h, (u, v) => { const p = P(u); if (v < 0.4) return [p[0], 0, p[1]]; if (v < 0.9) return [p[0], h - e, p[1]]; const r = mix(p, Q(u), e); return [r[0], h, r[1]]; });
}
const ring = (b: Builder, r: number, t: number, sq = 1, y = t, seg = 28) => b.tube(Array.from({ length: seg + 1 }, (_, i) => { const a = (i / seg) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r * sq] as P3; }), t, 8);
const lying = (b: Builder, len: number, r: number, fn: () => void) => b.at([0, r, -len / 2], [Math.PI / 2, 0, 0], fn); // a turned thing, on its side along z

// ---- left: two floppies, three pencils, two batteries
const floppy = (b: Builder, k: ArtKey, col: string, dark: string) => {
  b.set({ color: col, gloss: 0.34, dens: 330 }, () => { b.at([0, 0.0017, 0.0035], 0, () => b.box(0.09, 0.0033, 0.087, 0.0009, 'xXYZ', 2)); b.at([-0.0035, 0.0017, -0.0435], 0, () => b.box(0.083, 0.0033, 0.0075, 0.0009, 'xXYz', 2)); });
  b.set({ color: dark, gloss: 0.2, dens: 330 }, () => { b.at([0.008, 0.00342, -0.031], [-Math.PI / 2, 0, 0], () => b.quad(0.064, 0.0315)); b.at([-0.0395, 0.0035, 0.0405], [-Math.PI / 2, 0, 0], () => b.quad(0.0048, 0.0048)); for (let i = 0; i < 3; i++) b.at([0.0395, 0.00345, 0.036 + i * 0.003], [-Math.PI / 2, 0, 0], () => b.quad(0.006, 0.0011)); });
  // the metal shutter, with its slot and the little arrow
  b.set({ color: '#ccd2d8', metal: 0.95, gloss: 0.62, dens: 420 }, () => { const w = 0.048, s0 = 0.007, s1 = 0.021; for (const [x0, x1, z0, z1] of [[0, s0, 0, 0.031], [s1, w, 0, 0.031], [s0, s1, 0, 0.004], [s0, s1, 0.027, 0.031]]) b.at([-0.022 + (x0 + x1) / 2, 0.0041, -0.0465 + (z0 + z1) / 2], 0, () => b.box(x1 - x0, 0.0011, z1 - z0, 0.0002, 'xXYzZ', 1)); });
  b.set({ color: '#2a1d14', gloss: 0.75, dens: 330 }, () => b.at([-0.008, 0.0036, -0.031], [-Math.PI / 2, 0, 0], () => b.quad(0.0145, 0.0235)));
  b.set({ color: '#ffffff', mat: 'art', gloss: 0.14, dens: 700 }, () => b.at([0, 0.0038, 0.0165], [-Math.PI / 2, 0, 0], () => b.quad(0.07, 0.056, tex(k))));
};
const pencil = (b: Builder, len: number, col: string, band: string) => {
  const r = 0.0039, c = Math.cos(Math.PI / 6);
  lying(b, len, r * 1.05, () => {
    // six flat sides, pushed back at the sharp end where the knife cut into the paint
    b.set({ color: col, gloss: 0.62, dens: 420 }, () => { for (let i = 0; i < 6; i++) { const p = (a: number, y: number): P3 => [Math.sin(a) * r, y, Math.cos(a) * r], a0 = (i * Math.PI) / 3, a1 = a0 + Math.PI / 3; b.sheet(4, 1, 0.004, len - 0.034, (u, v) => { const q = p(a0, 0), w = p(a1, 0); return [q[0] + (w[0] - q[0]) * u, 0.012 + v * (len - 0.034 + 0.0032 * (4 * u * (1 - u))), q[2] + (w[2] - q[2]) * u]; }); } });
    b.set({ color: band, gloss: 0.6, dens: 300 }, () => b.at([0, 0.016, 0], 0, () => b.lathe([[[r * 1.012, 0], [r * 1.012, 0.004]]], 6)));
    b.set({ color: '#c9cdd2', metal: 0.95, gloss: 0.62, dens: 420 }, () => b.lathe([Array.from({ length: 15 }, (_, i): P2 => [r * 1.03 + (i % 2 ? 0.00022 : 0), 0.0045 + i * 0.00062])], 20));
    b.set({ color: '#d98a92', gloss: 0.08, dens: 330 }, () => b.lathe([[[0, 0], [r * 0.6, 0.0002], [r * 0.93, 0.0014], [r * 0.96, 0.0046]]], 18));
    b.at([0, len - 0.0225, 0], 0, () => { b.set({ color: '#e0bb86', gloss: 0.12, dens: 420 }, () => b.lathe([[[r * 0.99, 0], [r * 0.3, 0.0168]]], 20)); b.set({ color: '#25272b', gloss: 0.5, metal: 0.3, dens: 330 }, () => b.lathe([[[r * 0.3, 0.0168], [0.00025, 0.0222], [0, 0.0225]]], 14)); });
  });
};
const battery = (b: Builder) => lying(b, 0.0505, 0.0072, () => {
  const r = 0.0072;
  b.set({ color: '#cdd2d7', metal: 0.95, gloss: 0.66, dens: 420 }, () => { b.lathe([[[0, 0.0002], [r * 0.7, 0.0002]], [[r * 0.7, 0.0002], [r * 0.74, 0], [r * 0.9, 0.0002], [r * 0.95, 0.001]]], 26); b.at([0, 0.0488, 0], 0, () => b.lathe([[[r * 0.88, 0], [r * 0.4, 0.0001]], [[r * 0.4, 0.0001], [0.0027, 0.0003], [0.0027, 0.0013], [0.0023, 0.0017]], [[0.0023, 0.0017], [0, 0.0017]]], 26)); });
  // the paper sleeve: cream, a red end and a thin green line
  const sleeve = (y0: number, y1: number, c: string) => b.set({ color: c, gloss: 0.5, dens: 420 }, () => b.lathe([[[r, y0], [r, y1]]], 30));
  b.set({ color: '#e9e2cf', gloss: 0.5, dens: 420 }, () => b.lathe([[[r * 0.93, 0.0008], [r * 0.99, 0.0011], [r, 0.0018]]], 30)); sleeve(0.0018, 0.0285, '#e9e2cf'); sleeve(0.0285, 0.0297, '#1f6b4a'); sleeve(0.0297, 0.0308, '#e9e2cf'); sleeve(0.0308, 0.0478, '#b2352a'); b.set({ color: '#b2352a', gloss: 0.5, dens: 420 }, () => b.lathe([[[r, 0.0478], [r * 0.98, 0.0486], [r * 0.88, 0.0489]]], 30));
  // plus and minus, printed on the side that faces up
  b.set({ color: '#fbf7ea', gloss: 0.4, dens: 420 }, () => { b.at([0, 0.0425, -r - 0.00005], [0, Math.PI, 0], () => { b.quad(0.0046, 0.0012); b.quad(0.0012, 0.0046); }); }); b.set({ color: '#23262b', gloss: 0.4, dens: 420 }, () => b.at([0, 0.0075, -r - 0.00005], [0, Math.PI, 0], () => b.quad(0.0046, 0.0012)));
});
export function leftDrawer(b: Builder, x: number) {
  const put = (id: string, fn: () => void) => b.part(id, () => b.inside(PULL.desk, fn));
  put('floppies', () => { b.at([x - 0.13, TRAY, -0.648], 0.1, () => floppy(b, 'floppy0', '#2c4f8c', '#1c3566')); b.at([x - 0.115, TRAY + 0.0001, -0.775], -0.16, () => floppy(b, 'floppy1', '#30343a', '#1b1e22')); });
  put('pencils', () => { for (const [px, pz, a, l, c, k] of [[0.075, -0.812, 1.46, 0.172, '#d9a441', '#2a2d33'], [0.088, -0.789, 1.68, 0.151, '#3f7d4e', '#e9e2cf'], [0.07, -0.842, 1.56, 0.135, '#a43a2a', '#d9a441']] as const) b.at([x + px, TRAY, pz], a, () => pencil(b, l, c, k)); });
  put('batteries', () => { b.at([x + 0.168, TRAY, -0.652], 0.22, () => battery(b)); b.at([x + 0.147, TRAY, -0.716], 1.25, () => battery(b)); });
}

// ---- right: a torch, a bunch of keys, a memory stick, rubber bands
function torch(b: Builder) {
  const L = 0.152, r = 0.0125, RED = '#a5281d', STEEL = '#c4cad0';
  lying(b, L, 0.0186, () => {
    b.set({ color: STEEL, metal: 0.95, gloss: 0.68, dens: 420 }, () => { b.lathe([[[r * 0.98, 0.0165], [r * 1.05, 0.0171], [r * 1.05, 0.0189], [r * 0.98, 0.0195]], [[r * 0.98, 0.0915], [r * 1.06, 0.0922], [r * 1.06, 0.0948], [r * 0.98, 0.0955]]], 36); b.lathe([[[0.0166, 0.1435], [0.0184, 0.1441], [0.0187, 0.1455], [0.0187, 0.1495], [0.0181, 0.151], [0.0169, 0.1518], [0.0162, 0.1512]]], 40); });
    // tail cap with a rubber button, and the loop it hangs on
    b.set({ color: RED, metal: 0.75, gloss: 0.6, dens: 420 }, () => b.lathe([[[0.0078, 0.0006], [0.0103, 0.001], [0.0119, 0.0024], [r, 0.0046]], [[r, 0.0046], [r, 0.0165]]], 36));
    b.set({ color: '#1c1f23', gloss: 0.2, dens: 330 }, () => b.lathe([[[0, -0.0012], [0.004, -0.0009], [0.0068, 0.0004], [0.0078, 0.0016]]], 24));
    // the grip: sixteen flutes cut along it
    b.set({ color: RED, metal: 0.75, gloss: 0.55, dens: 420 }, () => { b.sheet(96, 6, 0.0785, 0.072, (u, v) => { const a = u * Math.PI * 2, k = Math.min(1, Math.min(v, 1 - v) * 9), f = 1 - 0.075 * k * Math.max(0, Math.cos(a * 16)) ** 0.7; return [Math.sin(a) * r * f, 0.0195 + v * 0.072, Math.cos(a) * r * f]; }); });
    // neck and head, with three cooling grooves
    b.set({ color: RED, metal: 0.75, gloss: 0.6, dens: 420 }, () => { b.lathe([[[r, 0.0955], [r, 0.1035]], [[r, 0.1035], [0.0138, 0.108], [0.0161, 0.1135], [0.0176, 0.1178], [0.0179, 0.1195]], [[0.0179, 0.1355], [0.0179, 0.1435]]], 40); for (let i = 0; i < 3; i++) { const y = 0.1195 + i * 0.0054; b.lathe([[[0.0179, y], [0.0179, y + 0.0009], [0.0164, y + 0.0016]], [[0.0164, y + 0.0016], [0.0164, y + 0.0036]], [[0.0164, y + 0.0036], [0.0179, y + 0.0043], [0.0179, y + 0.0054]]], 36); } });
    // inside: a silvered bowl, the little bulb
    b.set({ color: '#e8edf1', metal: 0.9, gloss: 0.85, dens: 420 }, () => b.lathe([[[0.0162, 0.1512], [0.0143, 0.1455], [0.0108, 0.1398], [0.006, 0.1362], [0.0022, 0.135]]], 36)); b.set({ color: '#fff3cf', gloss: 0.8, dens: 330 }, () => { b.at([0, 0.139, 0], 0, () => b.ball(0.0023, 14, 1.5)); });
    // the switch, on the side that faces up
    b.at([0, 0.1005, -r + 0.0004], [0, Math.PI, 0], () => { b.set({ color: '#1c1f23', gloss: 0.3, dens: 420 }, () => { b.box(0.0092, 0.0185, 0.0026, 0.0012, 'xXyYZ', 2); }); b.set({ color: '#d9dee3', gloss: 0.4, dens: 420 }, () => { for (let i = 0; i < 4; i++) b.at([0, -0.0052 + i * 0.0018, 0.00145], 0, () => b.box(0.0058, 0.0008, 0.0009, 0.0002, 'xXyYZ', 1)); }); });
    b.set({ color: STEEL, metal: 0.95, gloss: 0.6, dens: 330 }, () => b.at([0, 0.0082, -0.0118], [Math.PI / 2, 0, 0], () => ring(b, 0.0052, 0.0007, 1, 0, 22)));
  });
}
// one key: a head with a hole, a neck, and a blade with its cuts along one side
function key(b: Builder, metal: string, head: 'round' | 'square' | 'black', cuts: number[], len = 0.031) {
  const h = 0.0021, R = 0.0108, C: P2 = [0, 0.0085], sq = (a: number) => (head === 'round' ? 1 : Math.min(1.24, 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))) * 0.9), at = (t: number, k: number, r: number): P2 => { const a = t * Math.PI * 2; return [C[0] + Math.sin(a) * r * k, C[1] + Math.cos(a) * r * k]; };
  const black = head === 'black'; b.set(black ? { color: '#202327', gloss: 0.28, metal: 0, dens: 420 } : { color: metal, metal: 0.95, gloss: 0.6, dens: 420 }, () => { slab(b, 36, (t) => { const p = at(t, 1, 0.0028); return [p[0], p[1] - 0.0042]; }, (t) => at(t, sq(t * Math.PI * 2), R), black ? h * 1.7 : h, 0.008, 0.06); if (!black) b.at([0, h, 0.0125], [-Math.PI / 2, 0, 0], () => b.quad(0.009, 0.0008)); });
  b.set({ color: metal, metal: 0.95, gloss: 0.62, dens: 420 }, () => {
    const z0 = C[1] + R * (head === 'round' ? 0.86 : 0.88), w = 0.0072; slab(b, 1, (t) => [-w * 0.72, z0 + t * 0.0044], (t) => [w * 0.72, z0 + t * 0.0044], h, w * 1.4, 0.0044);
    const n = cuts.length * 6, edge = (t: number) => { const q = t * cuts.length, i = Math.min(cuts.length - 1, Math.floor(q)), f = q - i, dip = cuts[i] * Math.max(0, 1 - Math.abs(f - 0.5) * 2.6), tip = Math.max(0, (t - 0.9) / 0.1); return w / 2 - 0.0033 * dip - tip * 0.0034; }, low = (t: number) => -w / 2 + Math.max(0, (t - 0.94) / 0.06) * 0.0026;
    slab(b, n, (t) => [low(t), z0 + 0.004 + t * len], (t) => [edge(t), z0 + 0.004 + t * len], h * 0.92, w, len);
  });
  // the groove along the blade
  b.set({ color: '#5a4a2a', metal: 0.6, gloss: 0.3, dens: 330 }, () => { const z0 = C[1] + R * 0.87 + 0.004; b.at([-0.0016, h * 0.93 + 0.00006, z0 + len * 0.47], [-Math.PI / 2, 0, 0], () => b.quad(0.0009, len * 0.9)); });
}
function keys(b: Builder) {
  // the split ring: the wire goes round twice
  b.set({ color: '#c9ced4', metal: 1, gloss: 0.7, dens: 420 }, () => b.tube(Array.from({ length: 53 }, (_, i) => { const a = (i / 52) * Math.PI * 4 - 0.4; return [Math.sin(a) * 0.0135, 0.0011 + 0.0019 * (i / 52), Math.cos(a) * 0.0135] as P3; }), 0.00095, 8));
  for (const [a, y, t, m, k, c] of [[-0.42, 0.0006, 0.012, '#c79a4a', 'round', [0.5, 0.95, 0.3, 0.75, 0.55]], [0.14, 0.0022, 0.0, '#c3c9cf', 'square', [0.8, 0.35, 0.9, 0.5, 0.7]], [0.68, 0.0008, 0.016, '#c3c9cf', 'black', [0.4, 0.8, 0.6, 0.9]]] as const) b.at([0, y, 0], a, () => b.at([0, 0, 0.0105], [t, 0, 0], () => key(b, m, k, [...c])));
  // a leather tag, with the stitching round its edge and a rivet
  b.at([0, 0.0006, 0], -2.3, () => { const w = (t: number) => 0.0088 * Math.min(1, 0.62 + t * 2.4) * (t > 0.86 ? Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) * 0.55 + 0.45 : 1), z = (t: number) => 0.0085 + t * 0.052; b.set({ color: '#8a4a26', mat: 'fabric', gloss: 0.3, dens: 420 }, () => slab(b, 22, (t) => [-w(t), z(t)], (t) => [w(t), z(t)], 0.0026, 0.0176, 0.052)); b.set({ color: '#e3c99a', gloss: 0.1, dens: 330 }, () => { for (let i = 0; i < 13; i++) for (const s of [-1, 1]) { const t = 0.17 + i * 0.058; b.at([s * (w(t) - 0.0017), 0.00265, z(t)], [-Math.PI / 2, 0, 0], () => b.quad(0.0005, 0.0019)); } }); b.set({ color: '#d2b26a', metal: 0.95, gloss: 0.65, dens: 420 }, () => b.at([0, 0.0026, 0.0142], 0, () => b.lathe([[[0.0024, 0], [0.0021, 0.0006], [0, 0.0009]]], 16))); });
}
function stick(b: Builder) {
  const BODY = '#1f6f8c';
  // the body, a cap line, and a label somebody left empty
  b.set({ color: BODY, gloss: 0.66, dens: 520 }, () => { b.at([0, 0.0047, 0.004], 0, () => b.box(0.0186, 0.0088, 0.039, 0.0028, 'xXYzZ', 3)); }); b.set({ color: '#123f50', gloss: 0.4, dens: 420 }, () => { for (let i = 0; i < 4; i++) b.at([0, 0.00915, 0.0175 - i * 0.0019], [-Math.PI / 2, 0, 0], () => b.quad(0.0105, 0.0008)); b.at([0, 0.0047, -0.0157], 0, () => b.box(0.0164, 0.0074, 0.0014, 0.001, 'xXYz', 1)); });
  b.set({ color: '#eef0ea', gloss: 0.16, dens: 520 }, () => b.at([0, 0.00915, -0.0008], [-Math.PI / 2, 0, 0], () => b.quad(0.0122, 0.0175))); b.set({ color: '#6fe08a', gloss: 0.8, dens: 330 }, () => b.at([0, 0.0091, -0.0128], 0, () => b.lathe([[[0.0009, 0], [0.0007, 0.0003], [0, 0.0004]]], 12)));
  // the plug: a folded steel sleeve with its two windows, the dark tongue inside
  b.set({ color: '#d0d5da', metal: 0.97, gloss: 0.62, dens: 520 }, () => { b.at([0, 0.0047, -0.0224], 0, () => b.box(0.0121, 0.0046, 0.0122, 0.0004, 'xXY', 1)); }); b.set({ color: '#0e1013', gloss: 0.3, dens: 420 }, () => { for (const s of [-1, 1]) b.at([s * 0.0029, 0.00706, -0.0236], [-Math.PI / 2, 0, 0], () => b.quad(0.0023, 0.0024)); b.at([0, 0.0047, -0.0284], [0, Math.PI, 0], () => b.quad(0.0112, 0.0038)); });
  // an eyelet and a bit of cord
  b.set({ color: BODY, gloss: 0.6, dens: 330 }, () => b.at([0, 0.0032, 0.0252], 0, () => ring(b, 0.003, 0.0013, 0.9, 0.0008, 18))); b.set({ color: '#e0a01c', mat: 'fabric', gloss: 0.05, dens: 330 }, () => b.tube(curve([[0, 0.0045, 0.0265], [0.004, 0.0024, 0.034], [0.013, 0.0014, 0.044], [0.0075, 0.0014, 0.0555], [-0.004, 0.0014, 0.0535], [-0.0065, 0.0014, 0.0425], [-0.0018, 0.0026, 0.033], [0, 0.0045, 0.0265]], 44), 0.0011, 7));
}
function bands(b: Builder) {
  // flat bands that never lie as a clean circle: some height, a wave, and one twist
  const band = (r: number, sq: number, wave: number, y: number, c: string) => b.set({ color: c, gloss: 0.32, dens: 420 }, () => { const at = (a: number, k: number): P3 => { const q = r * (1 + wave * Math.sin(a * 3 + r * 90) + wave * 0.6 * Math.sin(a * 2)); return [Math.sin(a) * q + k * Math.sin(a), 0, Math.cos(a) * q * sq + k * Math.cos(a)]; }; b.sheet(64, 8, r * 6.3, 0.008, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI * 2, lean = 0.5 * Math.sin(a * 1), p = at(a, Math.cos(t) * 0.0006 + Math.sin(t) * 0.0015 * lean); return [p[0], y + 0.0016 + Math.sin(t) * 0.0015, p[2]]; }); });
  b.at([0, 0, 0], 0.4, () => band(0.023, 0.8, 0.07, 0, '#c8a05a')); b.at([0.012, 0, -0.034], 1.3, () => band(0.026, 0.62, 0.09, 0.0006, '#b98d49')); b.at([-0.014, 0, -0.04], 0.2, () => band(0.018, 0.9, 0.06, 0.0012, '#9d3326')); b.at([-0.004, 0, -0.012], 2.2, () => band(0.0135, 0.8, 0.08, 0.002, '#2f6f8a'));
}
export function rightDrawer(b: Builder, x: number) {
  const put = (id: string, fn: () => void) => b.part(id, () => b.inside(PULL.desk, fn));
  put('bands', () => b.at([x - 0.148, TRAY, -0.635], 0, () => bands(b))); put('torch', () => b.at([x - 0.03, TRAY, -0.777], 1.47, () => torch(b)));
  put('keys', () => b.at([x + 0.148, TRAY, -0.8], -0.35, () => keys(b))); put('stick', () => b.at([x + 0.132, TRAY, -0.652], -0.45, () => stick(b)));
}
