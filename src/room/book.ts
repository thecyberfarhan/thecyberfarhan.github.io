// One book as it is really made: two boards and a round back in cloth, a groove where the boards turn, and between them the pages, a little smaller
// than the boards all round. The shelf is filled with these, and the one that is taken off the shelf is the same shape.
// It stands on y = 0, its back to the front (z = 0), the front board to the right (+x), and reaches back to z = -dp.
import type { P3 } from './geo.ts';
// spine: uv 0..1 over the back. front: uv 0..1 over the front board. cloth: the other board and the edges. inside: the boards' inner sides. page: uv in metres, across the pages first. band: the little woven strip at the head
export type Side = 'spine' | 'front' | 'cloth' | 'edge' | 'inside' | 'page' | 'band';
export interface Face { side: Side; p: P3[]; n: P3[]; uv: [number, number][]; shade: number[] }
// foot: also what can only be seen of a book in the hand. squeezed: it stands between two others, so nobody sees the groove in its boards
export const BOARD = 0.0023, OVER = 0.0034;

export function bookShape(t: number, h: number, dp: number, o: { steps?: number; foot?: boolean; squeezed?: boolean } = {}): Face[] {
  const out: Face[] = [], T = t / 2, n = o.steps ?? 8, bulge = Math.min(0.0062, t * 0.2), c = Math.min(BOARD, t * 0.17), R = (T * T + bulge * bulge) / (2 * bulge), a0 = Math.asin(Math.min(1, T / R));
  const quad = (side: Side, p: P3[], nn: P3[] | P3, uv: [number, number][], shade: number[] = [1, 1, 1, 1]) => out.push({ side, p, n: Array.isArray(nn[0]) ? (nn as P3[]) : [nn as P3, nn as P3, nn as P3, nn as P3], uv, shade });
  // the round back, then the outline of each board from the back of the shelf to the front: the groove, then flat
  const arc = (r: number, k: number): [number, number, number, number] => { const a = -a0 + (2 * a0 * k) / n; return [r * Math.sin(a), r * Math.cos(a) - R, Math.sin(a), Math.cos(a)]; };
  for (let k = 0; k < n; k++) { const A = arc(R, k), B = arc(R, k + 1); quad('spine', [[A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], h, B[1]], [A[0], h, A[1]]], [[A[2], 0, A[3]], [B[2], 0, B[3]], [B[2], 0, B[3]], [A[2], 0, A[3]]], [[k / n, 0], [(k + 1) / n, 0], [(k + 1) / n, 1], [k / n, 1]]); const a = arc(R - c, k), b = arc(R - c, k + 1); quad('edge', [[A[0], h, A[1]], [B[0], h, B[1]], [b[0], h, b[1]], [a[0], h, a[1]]], [0, 1, 0], [[A[0], A[1]], [B[0], B[1]], [b[0], b[1]], [a[0], a[1]]]); quad('inside', [[a[0], h, a[1]], [b[0], h, b[1]], [b[0], h - OVER, b[1]], [a[0], h - OVER, a[1]]], [0, 0, -1], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.8, 0.8, 0.35, 0.35]); }
  const g = Math.min(0.0011, t * 0.06), line: [number, number, number][] = o.squeezed ? [[T, -bulge, 0], [T, -dp, 0]] : [[T, -bulge, 0.4], [T - g, -bulge - 0.0026, 0], [T - g, -bulge - 0.0044, -0.3], [T, -bulge - 0.0078, 0], [T, -dp, 0]];
  for (const s of [1, -1]) for (let i = 0; i + 1 < line.length; i++) {
    const [x0, z0, n0] = line[i], [x1, z1, n1] = line[i + 1], N = (v: number): P3 => { const l = Math.hypot(1, v); return [s / l, 0, (v / l)]; }, d0 = i === 1 || i === 2 ? 0.7 : 1, d1 = !o.squeezed && i < 2 ? 0.7 : 1;
    quad(s > 0 ? 'front' : 'cloth', [[s * x0, 0, z0], [s * x1, 0, z1], [s * x1, h, z1], [s * x0, h, z0]], [N(n0), N(n1), N(n1), N(n0)], [[-z0 / dp, 0], [-z1 / dp, 0], [-z1 / dp, 1], [-z0 / dp, 1]], [d0, d1, d1, d0]);
    quad('edge', [[s * x0, h, z0], [s * x1, h, z1], [s * (x1 - c), h, z1], [s * (x0 - c), h, z0]], [0, 1, 0], [[x0, z0], [x1, z1], [x1 - c, z1], [x0 - c, z0]]);
    quad('inside', [[s * (x0 - c), h, z0], [s * (x1 - c), h, z1], [s * (x1 - c), h - OVER, z1], [s * (x0 - c), h - OVER, z0]], [-s, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [0.8, 0.8, 0.35, 0.35]);
  }
  for (const s of [1, -1]) quad('edge', [[s * T, 0, -dp], [s * (T - c), 0, -dp], [s * (T - c), h, -dp], [s * T, h, -dp]], [0, 0, -1], [[0, 0], [c, 0], [c, h], [0, h]]);
  // the pages: their upper edge, darker towards the wall and into the corners, their front, and (for a book in the hand) their foot
  const top = h - OVER, back = -dp + OVER, w = T - c, m = o.squeezed ? 4 : 6; for (let k = 0; k < m; k++) { const x0 = -w + (2 * w * k) / m, x1 = -w + (2 * w * (k + 1)) / m, z = (x: number) => Math.sqrt(Math.max(0, (R - c) ** 2 - x * x)) - R - 0.0004, e = (x: number) => 0.62 + 0.38 * Math.min(1, (w - Math.abs(x)) / 0.003); for (const [q0, q1, s0, s1] of [[0, 0.3, 1, 0.86], [0.3, 1, 0.86, 0.42]] as const) { const Z = (x: number, q: number) => z(x) + (back - z(x)) * q; quad('page', [[x0, top, Z(x0, q0)], [x1, top, Z(x1, q0)], [x1, top, Z(x1, q1)], [x0, top, Z(x0, q1)]], [0, 1, 0], [[x0, Z(x0, q0)], [x1, Z(x1, q0)], [x1, Z(x1, q1)], [x0, Z(x0, q1)]], [s0 * e(x0), s0 * e(x1), s1 * e(x1), s1 * e(x0)]); }
    quad('band', [[x0, top + 0.0013, z(x0)], [x1, top + 0.0013, z(x1)], [x1, top + 0.0013, z(x1) - 0.0016], [x0, top + 0.0013, z(x0) - 0.0016]], [0, 1, 0], [[k, 0], [k + 1, 0], [k + 1, 1], [k, 1]]); quad('band', [[x0, top + 0.0013, z(x0) - 0.0016], [x1, top + 0.0013, z(x1) - 0.0016], [x1, top, z(x1) - 0.0018], [x0, top, z(x0) - 0.0018]], [0, 0, -1], [[k, 0], [k + 1, 0], [k + 1, 1], [k, 1]], [0.8, 0.8, 0.5, 0.5]);
    if (o.foot) quad('page', [[x0, OVER, z(x0)], [x1, OVER, z(x1)], [x1, OVER, back], [x0, OVER, back]], [0, -1, 0], [[x0, 0], [x1, 0], [x1, dp], [x0, dp]], [0.6, 0.6, 0.6, 0.6]); }
  if (o.foot) quad('page', [[w, OVER, back], [-w, OVER, back], [-w, top, back], [w, top, back]], [0, 0, -1], [[w, 0], [-w, 0], [-w, h], [w, h]], [0.8, 0.8, 0.9, 0.9]);
  return out;
}
