// Three prints on the right wall, one for each of Farhan's favourite anime. All drawn here from simple shapes, in the colours of the
// "Trust no input" poster: scenes of our own, with no logos and nothing copied.
type G = CanvasRenderingContext2D;
const INK = '#14191f', CREAM = '#fbf4e0', TEAL = '#123f4c', SEA = '#1d6670', GOLD = '#f2b632', RED = '#d2502a', DARK = '#0d2a34';
const blob = (g: G, P: number[][], close = true) => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (const p of P.slice(1)) p.length === 2 ? g.lineTo(p[0], p[1]) : p.length === 4 ? g.quadraticCurveTo(p[0], p[1], p[2], p[3]) : g.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]); if (close) g.closePath(); };
// the lower part with the words, the same on all three
function words(g: G, w: number, h: number, top: number, bg: string, fg: string, lines: string[], name: string, n: number, serif: string, mono: string) {
  g.fillStyle = bg; g.fillRect(0, top, w, h - top); g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `400 62px ${serif}`; lines.forEach((t, i) => g.fillText(t, 28, top + 66 + i * 58)); g.font = `500 12px ${mono}`; g.fillText(name, 30, h - 24); g.textAlign = 'right'; g.fillText(`${n} / 3`, w - 28, h - 24); g.textAlign = 'left';
}
// 1. the wall, and what looks over it
export function wall(g: G, w: number, h: number, serif: string, mono: string) {
  const T = h * 0.7; g.fillStyle = RED; g.fillRect(0, 0, w, T); g.fillStyle = '#e8743a'; g.beginPath(); g.arc(w * 0.56, 176, 168, 0, 7); g.fill(); g.fillStyle = GOLD; g.beginPath(); g.arc(w * 0.56, 176, 132, 0, 7); g.fill();
  // the giant: head, neck and shoulders, with the light behind it
  g.fillStyle = INK; blob(g, [[60, 330], [70, 262, 128, 236, 190, 226], [198, 214, 200, 204, 198, 190], [176, 168, 172, 120, 190, 92], [206, 62, 290, 62, 306, 92], [324, 120, 320, 168, 298, 190], [296, 204, 298, 214, 306, 226], [368, 236, 426, 262, 436, 330]]); g.fill();
  // bare muscle: thin bands of light down the face, the neck and the shoulders
  g.strokeStyle = RED; g.lineCap = 'round'; g.lineWidth = 2.6; for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(248 + s * (52 - i * 4), 104 + i * 9); g.quadraticCurveTo(248 + s * (64 - i * 2), 142, 248 + s * (44 - i * 7), 186 - i * 1.5); g.stroke(); } for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(248 + s * (8 + i * 13), 86 - i * 1); g.quadraticCurveTo(248 + s * (12 + i * 17), 92, 248 + s * (14 + i * 17), 101); g.stroke(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(248 + s * (7 + i * 11), 200 + i); g.lineTo(248 + s * (5 + i * 12), 232 - i); g.stroke(); } for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(248 + s * (18 + i * 6), 240); g.quadraticCurveTo(248 + s * (44 + i * 22), 252 + i * 3, 248 + s * (62 + i * 24), 296); g.stroke(); } }
  // sunken eyes and bare teeth
  for (const s of [-1, 1]) { g.fillStyle = RED; blob(g, [[248 + s * 10, 124], [248 + s * 24, 104, 248 + s * 40, 112], [248 + s * 40, 126, 248 + s * 22, 130]]); g.fill(); g.fillStyle = INK; blob(g, [[248 + s * 13, 122], [248 + s * 25, 109, 248 + s * 37, 114], [248 + s * 36, 124, 248 + s * 22, 127]]); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.arc(248 + s * 25, 118.5, 3.4, 0, 7); g.fill(); }
  g.fillStyle = RED; blob(g, [[244, 136], [240, 146], [256, 146], [252, 136]]); g.fill(); for (const [y, d, k] of [[153, 10, 1], [165, 9, -1]]) for (let i = -5; i < 5; i++) { const m = i + 0.5, q = Math.abs(m); g.fillStyle = CREAM; g.beginPath(); g.roundRect(248 + m * 7.4 - 3.2, y + q * q * 0.22 * (k > 0 ? 1 : 0.7), 6.4, d - q * 0.5, 2); g.fill(); }
  // steam
  g.fillStyle = 'rgba(251,244,224,.9)'; for (const [x, y, r] of [[36, 236, 30], [68, 214, 24], [20, 200, 22], [54, 186, 16], [404, 214, 28], [430, 188, 24], [384, 190, 16], [418, 160, 14]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  // the wall
  const Y = 292; g.fillStyle = TEAL; g.fillRect(0, Y, w, T - Y); g.fillStyle = SEA; g.fillRect(0, Y, w, 16); g.strokeStyle = DARK; g.lineWidth = 2; for (let r = 0; r < 7; r++) { const y = Y + 16 + r * 19; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (r % 2) * 28 - 8; x < w; x += 56) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 19); g.stroke(); } }
  // its fingers over the edge
  for (const [x, n] of [[118, 4], [318, 4]]) for (let i = 0; i < n; i++) { g.fillStyle = INK; g.beginPath(); g.roundRect(x + i * 19, Y - 14 + Math.abs(i - 1.5) * 3, 16, 46 - Math.abs(i - 1.5) * 5, 8); g.fill(); g.strokeStyle = RED; g.lineWidth = 2; g.beginPath(); g.moveTo(x + i * 19 + 5, Y + 4); g.lineTo(x + i * 19 + 5, Y + 20); g.stroke(); }
  // somebody small who does not run
  g.save(); g.translate(56, Y); g.fillStyle = CREAM; blob(g, [[-3, -30], [-20, -20, -30, -4], [-14, -8], [-8, 0], [6, -2], [6, -26]]); g.fill(); g.fillStyle = INK; g.fillRect(-4, -14, 4, 14); g.fillRect(2, -14, 4, 14); g.beginPath(); g.arc(1, -35, 6, 0, 7); g.fill(); g.strokeStyle = CREAM; g.lineWidth = 1.8; g.beginPath(); g.moveTo(6, -18); g.lineTo(32, -34); g.moveTo(6, -14); g.lineTo(34, -16); g.stroke(); g.restore();
  words(g, w, h, T, GOLD, INK, ['Every wall', 'has a gap.'], 'ATTACK ON TITAN', 1, serif, mono);
}
// 2. the boy on the roof, and the nine tails behind him
export function tails(g: G, w: number, h: number, serif: string, mono: string) {
  const T = h * 0.7; g.fillStyle = TEAL; g.fillRect(0, 0, w, T); const cx = w / 2, cy = 322; g.fillStyle = CREAM; g.beginPath(); g.arc(cx, 186, 128, 0, 7); g.fill();
  // nine tails: each one follows a line that swings out and curls back up. The ones at the side are drawn first
  for (const k of [-4, 4, -3, 3, -2, 2, -1, 1, 0]) {
    const s = Math.sign(k) || 1, q = Math.abs(k), N = 40, L = [285, 285, 282, 266, 238][q], P: number[][] = []; let x = cx + k * 5, y = cy + 22 - q; for (let i = 0; i <= N; i++) { const t = i / N, a = -Math.PI / 2 + k * 0.33 + s * (q ? 0.78 : 0.62) * Math.cos(t * Math.PI * 1.3 + 0.15); P.push([x, y, a]); x += (Math.cos(a) * L) / N; y += (Math.sin(a) * L) / N; }
    const wide = (t: number) => (t >= 1 ? 0 : 5 * (1 - t) + 13.5 * Math.sin(Math.PI * t ** 1.5) ** 1.15), side = (d: number) => P.map(([X, Y, a], i) => [X - Math.sin(a) * wide(i / N) * d, Y + Math.cos(a) * wide(i / N) * d]), shape = () => blob(g, [...side(1), ...side(-1).reverse()]);
    shape(); g.strokeStyle = TEAL; g.lineWidth = 7; g.lineJoin = 'round'; g.stroke(); g.fillStyle = q % 2 ? '#e8743a' : RED; g.fill();
    g.save(); shape(); g.clip(); g.fillStyle = GOLD; const Z = (n: number, d: number) => { const [X, Y, a] = P[n]; return [X - Math.sin(a) * d, Y + Math.cos(a) * d]; }; blob(g, [Z(31, -26), Z(28, -9), Z(32, -3), Z(28, 4), Z(32, 10), Z(30, 26), Z(N, 40), [P[N][0] + Math.cos(P[N][2]) * 20, P[N][1] + Math.sin(P[N][2]) * 20], Z(N, -40)]); g.fill(); g.restore();
  }
  // the roof
  g.fillStyle = INK; blob(g, [[0, T], [0, 392], [110, 380, 170, 350], [270, 350], [330, 380, w, 392], [w, T]]); g.fill(); g.strokeStyle = SEA; g.lineWidth = 2; for (let i = -7; i <= 7; i++) { g.beginPath(); g.moveTo(cx + i * 15, 354); g.quadraticCurveTo(cx + i * 24, 382, cx + i * 40, T); g.stroke(); }
  // the boy, from behind: feet apart, fists closed
  g.save(); g.translate(cx, 354); g.fillStyle = INK; for (const s of [-1, 1]) { blob(g, [[s * 1, -34], [s * 15, -34], [s * 17, -16], [s * 21, 2], [s * 9, 2], [s * 7, -14]]); g.fill(); blob(g, [[s * 10, -70], [s * 23, -70, s * 25, -56], [s * 31, -38], [s * 32, -28], [s * 23, -26], [s * 20, -38], [s * 13, -52]]); g.fill(); g.beginPath(); g.arc(s * 28, -25, 5.6, 0, 7); g.fill(); }
  blob(g, [[-17, -70], [0, -75, 17, -70], [18, -50], [16, -32], [-16, -32], [-18, -50]]); g.fill(); g.fillRect(-5, -80, 10, 10);
  blob(g, [[-17, -84], [-27, -88], [-18, -94], [-29, -104], [-15, -104], [-19, -118], [-6, -108], [1, -123], [7, -108], [19, -118], [16, -104], [29, -103], [18, -94], [27, -87], [17, -84], [12, -74, 0, -74], [-12, -74, -17, -84]]); g.fill();
  g.strokeStyle = CREAM; g.lineCap = 'round'; g.lineWidth = 4; g.beginPath(); g.moveTo(-17, -92); g.quadraticCurveTo(0, -87, 17, -92); g.stroke(); g.lineWidth = 3.4; g.beginPath(); g.moveTo(1, -89); g.bezierCurveTo(8, -78, 16, -84, 25, -72); g.moveTo(1, -89); g.bezierCurveTo(4, -74, 12, -74, 15, -61); g.stroke(); g.fillStyle = CREAM; g.beginPath(); g.arc(1, -89, 3.4, 0, 7); g.fill(); g.restore();
  words(g, w, h, T, RED, CREAM, ['Believe it.', 'Then prove it.'], 'NARUTO', 2, serif, mono);
}
// 3. one glove
export function punch(g: G, w: number, h: number, serif: string, mono: string) {
  const T = h * 0.7; g.save(); g.beginPath(); g.rect(0, 0, w, T); g.clip(); g.fillStyle = GOLD; g.fillRect(0, 0, w, T); const cx = w / 2, cy = 214;
  let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 74; i++) { const a = (i / 74) * Math.PI * 2 + rnd() * 0.05, r = 168 + rnd() * 60, d = 0.008 + rnd() * 0.022; g.fillStyle = i % 3 ? INK : CREAM; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a - d) * 520, cy + Math.sin(a - d) * 520); g.lineTo(cx + Math.cos(a + d) * 520, cy + Math.sin(a + d) * 520); g.fill(); }
  g.fillStyle = CREAM; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 136 : 178 + (i % 4 ? 14 : 0); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke();
  // the fist, coming straight at you
  const O = () => { g.strokeStyle = INK; g.lineWidth = 6; g.stroke(); }; g.fillStyle = '#a93a1c'; blob(g, [[cx - 88, cy - 62], [cx - 96, cy - 96, cx - 60, cy - 100], [cx + 60, cy - 100], [cx + 98, cy - 96, cx + 92, cy - 56], [cx + 88, cy + 60], [cx + 78, cy + 98, cx + 30, cy + 98], [cx - 40, cy + 98], [cx - 86, cy + 94, cx - 90, cy + 50]]); g.fill(); O();
  for (let i = 0; i < 4; i++) { const x = cx - 92 + i * 46, y = cy - 88 + Math.abs(i - 1.4) * 5; g.fillStyle = RED; g.beginPath(); g.roundRect(x, y, 46, 104 - i * 4, [20, 20, 16, 16]); g.fill(); O(); g.fillStyle = '#ef8a5c'; g.beginPath(); g.roundRect(x + 11, y + 12, 9, 34, 5); g.fill(); }
  g.fillStyle = RED; blob(g, [[cx - 94, cy + 18], [cx - 60, cy + 2, cx - 20, cy + 14], [cx + 34, cy + 22, cx + 44, cy + 34], [cx + 56, cy + 52, cx + 36, cy + 64], [cx + 4, cy + 72, cx - 30, cy + 62], [cx - 60, cy + 70, cx - 84, cy + 60], [cx - 98, cy + 44, cx - 94, cy + 18]]); g.fill(); O(); g.strokeStyle = '#ef8a5c'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 72, cy + 28); g.quadraticCurveTo(cx - 40, cy + 20, cx - 4, cy + 32); g.stroke(); g.restore();
  words(g, w, h, T, TEAL, CREAM, ['One request', 'is enough.'], 'ONE PUNCH MAN', 3, serif, mono);
}
