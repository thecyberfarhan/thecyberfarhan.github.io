// Small things for people who look twice. All shapes of our own: the three toys come from the game pages on the wall (games.ts).
import { curve, type Builder, type P3 } from './geo.ts';
import { DESK as D, PULL } from './layout.ts';
import { TRAY } from './drawers.ts';
const bone = (b: Builder, P: P3[], r: number | ((t: number) => number), n = 12) => b.tube(P.length > 2 ? curve(P, n) : P, r, 10), knob = (b: Builder, p: P3, r: number, sy = 1) => b.at([p[0], p[1] - 0, p[2]], 0, () => b.ball(r, 14, sy));

// a fighter on one leg, on a round stand
function fighter(b: Builder) {
  const GI = '#f3efe2', SKIN = '#d99a6c', INK = '#1b1d21', RED = '#c8402a';
  b.set({ color: INK, gloss: 0.6, dens: 420 }, () => b.lathe([[[0.026, 0], [0.026, 0.0035]], [[0.026, 0.0035], [0.0245, 0.005], [0, 0.005]]], 30));
  b.set({ color: GI, gloss: 0.3, dens: 420 }, () => { bone(b, [[0, 0.053, 0], [0.002, 0.032, 0.001], [0, 0.013, 0]], (t) => 0.0074 - t * 0.0012); bone(b, [[0.001, 0.053, 0], [0.022, 0.0655, 0], [0.046, 0.079, 0]], (t) => 0.0074 - t * 0.0016); bone(b, [[0, 0.05, 0], [-0.005, 0.064, 0], [-0.012, 0.0785, 0]], (t) => 0.0088 + t * 0.0014); knob(b, [0, 0.053, 0], 0.0084); knob(b, [-0.012, 0.079, 0], 0.0098); bone(b, [[-0.009, 0.08, 0.007], [0.003, 0.074, 0.011]], 0.0046); bone(b, [[-0.016, 0.08, -0.006], [-0.028, 0.073, -0.007]], 0.0046); });
  b.set({ color: SKIN, gloss: 0.35, dens: 420 }, () => { bone(b, [[0, 0.013, 0], [0, 0.007, 0]], 0.0044); b.at([0.003, 0.0072, 0], 0, () => b.box(0.0155, 0.0045, 0.0075, 0.0018, undefined, 2)); bone(b, [[0.046, 0.079, 0], [0.051, 0.082, 0]], 0.0044); b.at([0.0535, 0.085, 0], [0, 0, 1.95], () => b.box(0.0155, 0.0045, 0.0075, 0.0018, undefined, 2)); bone(b, [[-0.0125, 0.086, 0], [-0.015, 0.0935, 0]], 0.0038); knob(b, [-0.0165, 0.0995, 0.0006], 0.0077, 1.12); bone(b, [[0.003, 0.074, 0.011], [0.0115, 0.0815, 0.0105]], 0.0036); bone(b, [[-0.028, 0.073, -0.007], [-0.0335, 0.0835, -0.004]], 0.0036); });
  b.set({ color: RED, gloss: 0.55, dens: 420 }, () => { knob(b, [0.0125, 0.0835, 0.0105], 0.0057); knob(b, [-0.034, 0.0855, -0.0035], 0.0057); });
  b.set({ color: INK, gloss: 0.3, dens: 420 }, () => { b.at([-0.0015, 0.0585, 0], [0, 0, 0.32], () => b.cyl(0.0102, 0.0036, 20)); bone(b, [[0.004, 0.06, 0.0095], [0.007, 0.05, 0.0125], [0.004, 0.043, 0.013]], 0.0012, 8); b.at([-0.0185, 0.1025, -0.0012], [0, 0, 0.35], () => b.ball(0.0083, 14, 0.9)); for (const [x, y, z, a] of [[-0.024, 0.108, 0, 0.6], [-0.019, 0.111, 0.002, 0.15], [-0.014, 0.1095, -0.001, -0.35], [-0.0265, 0.1025, 0.001, 1.15]]) b.at([x, y - 0.004, z], [0, 0, a], () => b.lathe([[[0.0034, 0], [0, 0.0085]]], 8)); });
}
// a white open car, as long as a finger
function car(b: Builder) {
  const W = '#f4f0e4';
  b.set({ color: W, gloss: 0.75, dens: 420 }, () => { b.at([0, 0.0135, 0], 0, () => b.box(0.108, 0.012, 0.045, 0.0055, undefined, 3)); b.at([0.034, 0.0205, 0], [0, 0, -0.05], () => b.box(0.036, 0.006, 0.041, 0.0028, undefined, 2)); b.at([-0.041, 0.0205, 0], [0, 0, 0.04], () => b.box(0.023, 0.006, 0.041, 0.0028, undefined, 2)); for (const s of [-1, 1]) b.at([-0.007, 0.0205, s * 0.0195], 0, () => b.box(0.05, 0.005, 0.0032, 0.0014, undefined, 1)); });
  b.set({ color: '#4fc9c4', gloss: 0.7, dens: 330 }, () => { for (const s of [-1, 1]) b.at([0, 0.0145, s * 0.0226], 0, () => b.box(0.1, 0.0022, 0.0006, 0, 'zZ')); });
  b.set({ color: '#8f2f3f', gloss: 0.35, dens: 330 }, () => { b.at([-0.006, 0.0198, 0], [-Math.PI / 2, 0, 0], () => b.quad(0.046, 0.036)); for (const z of [-0.009, 0.009]) { b.at([-0.013, 0.0215, z], 0, () => b.box(0.013, 0.004, 0.0135, 0.0015, undefined, 2)); b.at([-0.0205, 0.0265, z], [0, 0, 0.18], () => b.box(0.0036, 0.0125, 0.0135, 0.0016, undefined, 2)); } });
  b.set({ color: '#cfd6dc', metal: 0.9, gloss: 0.75, dens: 330 }, () => { b.tube([[0.0165, 0.022, -0.019], [0.0075, 0.0345, -0.0175], [0.0075, 0.0345, 0.0175], [0.0165, 0.022, 0.019]], 0.0008, 6); for (const s of [-1, 1]) b.at([s * 0.0545, 0.0105, 0], 0, () => b.box(0.0028, 0.0034, 0.043, 0.0012, undefined, 1)); b.at([0.0055, 0.0265, 0.009], [0, 0, -0.9], () => b.tube(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.sin(a) * 0.0042, 0, Math.cos(a) * 0.0042] as P3; }), 0.0006, 6)); });
  for (const x of [-0.033, 0.034]) for (const s of [-1, 1]) b.at([x, 0.0092, s * 0.0195], [Math.PI / 2, 0, 0], () => { b.set({ color: '#17181b', gloss: 0.25, dens: 330 }, () => b.at([0, -0.0036, 0], 0, () => b.lathe([[[0, 0], [0.0086, 0]], [[0.0086, 0], [0.0092, 0.0008], [0.0092, 0.0064], [0.0086, 0.0072]], [[0.0086, 0.0072], [0, 0.0072]]], 22))); b.set({ color: '#d5dbe0', metal: 0.9, gloss: 0.7, dens: 330 }, () => b.at([0, s > 0 ? 0.0037 : -0.0037, 0], s > 0 ? 0 : [Math.PI, 0, 0], () => b.lathe([[[0.0052, 0], [0.0046, 0.0007], [0, 0.0009]]], 18))); });
  b.set({ color: '#ffe7a0', gloss: 0.8, dens: 330 }, () => { for (const z of [-0.0145, 0.0145]) b.at([0.0538, 0.0165, z], 0, () => b.ball(0.0026, 10)); });
}
// a green plastic soldier who has found a good place to look from
function soldier(b: Builder) {
  b.set({ color: '#4c7a36', gloss: 0.42, dens: 420 }, () => {
    b.sheet(26, 1, 0.12, 0.012, (u, v) => { const a = u * Math.PI * 2, k = 1 - v; return [Math.sin(a) * 0.036 * k, 0.0018, Math.cos(a) * 0.0115 * k]; }); b.sheet(26, 1, 0.12, 0.002, (u, v) => { const a = u * Math.PI * 2; return [Math.sin(a) * 0.036, v * 0.0018, Math.cos(a) * 0.0115]; });
    bone(b, [[0.006, 0.0068, 0.002], [0.02, 0.0062, 0.0042], [0.033, 0.0046, 0.0052]], (t) => 0.0043 - t * 0.0012); bone(b, [[0.006, 0.0068, -0.002], [0.019, 0.0062, -0.0046], [0.031, 0.0046, -0.0066]], (t) => 0.0043 - t * 0.0012); for (const [x, z] of [[0.0335, 0.0053], [0.0315, -0.0068]]) knob(b, [x, 0.0046, z], 0.0032);
    bone(b, [[0.007, 0.0072, 0], [-0.004, 0.0098, 0], [-0.0145, 0.0145, 0]], (t) => 0.0054 + t * 0.0006); knob(b, [0.007, 0.0072, 0], 0.0053); knob(b, [-0.0145, 0.0145, 0], 0.0058); b.at([-0.003, 0.0165, 0], [0, 0, -0.35], () => b.box(0.012, 0.0062, 0.0082, 0.0018, undefined, 2));
    knob(b, [-0.0205, 0.0215, 0], 0.0048); b.at([-0.02, 0.0232, 0], [0, 0, 0.12], () => b.lathe([[[0.0072, 0], [0.0073, 0.0011], [0.0062, 0.0012], [0.0058, 0.0036], [0.0036, 0.0056], [0, 0.0062]]], 20));
    for (const s of [-1, 1]) { bone(b, [[-0.013, 0.0135, s * 0.005], [-0.0195, 0.004, s * 0.0075], [-0.0265, 0.0185, s * 0.0036]], 0.0023, 14); bone(b, [[-0.0255, 0.0215, s * 0.0021], [-0.0325, 0.0212, s * 0.0021]], (t) => 0.0016 + t * 0.0005, 4); knob(b, [-0.0325, 0.0212, s * 0.0021], 0.0021); }
  });
}
// a cloth headband with a metal plate. Where others have the sign of their village there is a prompt
function headband(b: Builder) {
  b.set({ color: '#23366b', mat: 'fabric', gloss: 0.06, dens: 420 }, () => { b.sheet(30, 3, 0.1, 0.03, (u, v) => { const x = (u - 0.5) * 0.098; return [x, 0.0016 + 0.0009 * Math.sin(u * 23) * Math.min(1, Math.abs(u - 0.5) * 6), (0.5 - v) * 0.029 + 0.0006 * Math.sin(u * 17)]; }); for (const s of [-1, 1]) b.sheet(30, 1, 0.1, 0.002, (u, v) => { const x = (u - 0.5) * 0.098 * s; const U = 0.5 + (u - 0.5) * s; return [x, v * (0.0016 + 0.0009 * Math.sin(U * 23) * Math.min(1, Math.abs(U - 0.5) * 6)), s * 0.0145 + 0.0006 * Math.sin(U * 17)]; }); });
  b.set({ color: '#b9c1c9', metal: 0.95, gloss: 0.62, dens: 520 }, () => b.at([0, 0.0031, 0], 0, () => b.box(0.052, 0.0024, 0.0225, 0.001, 'xXYzZ', 2)));
  b.set({ color: '#20262d', gloss: 0.2, dens: 420 }, () => { const Y = 0.00442; for (const s of [-1, 1]) b.at([-0.0065, Y, s * 0.0024], [0, s * -0.62, 0], () => b.at([0, 0, 0], [-Math.PI / 2, 0, 0], () => b.quad(0.0092, 0.0017))); b.at([0.0065, Y, 0.0052], [-Math.PI / 2, 0, 0], () => b.quad(0.0095, 0.0017)); });
  b.set({ color: '#8d959e', metal: 0.9, gloss: 0.6, dens: 330 }, () => { for (const x of [-0.0225, 0.0225]) for (const z of [-0.0078, 0, 0.0078]) b.at([x, 0.0042, z], 0, () => b.lathe([[[0.0012, 0], [0.0009, 0.0005], [0, 0.0006]]], 10)); });
}
export function toys(b: Builder, monTop: (f: () => void) => void) {
  b.part('fighter', () => b.at([0.87, D.y, -0.665], -0.12, () => fighter(b))); b.part('car', () => b.at([1.335, 0.5815, -0.795], 0.24, () => car(b))); b.part('soldier', () => monTop(() => soldier(b)));
  b.part('headband', () => b.inside(PULL.desk, () => b.at([-0.733, TRAY, -0.717], 0.06, () => headband(b))));
}
