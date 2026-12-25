// Three pages taped to the right wall, one for each game Farhan used to play. All drawn here from simple shapes:
// scenes of our own, with no logos, no characters and nothing copied from the games.
type G = CanvasRenderingContext2D; type P = [number, number];
const INK = '#14191f', CREAM = '#fbf4e0', TEAL = '#123f4c', SEA = '#1d6670', GOLD = '#f2b632', RED = '#d2502a', SKIN = '#e3a071';
const blob = (g: G, L: number[][], close = true) => { g.beginPath(); g.moveTo(L[0][0], L[0][1]); for (const p of L.slice(1)) p.length === 2 ? g.lineTo(p[0], p[1]) : p.length === 4 ? g.quadraticCurveTo(p[0], p[1], p[2], p[3]) : g.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]); if (close) g.closePath(); };
const dice = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// an arm or a leg: round at both ends, a different width at each
const limb = (g: G, a: P, b: P, ra: number, rb: number) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]); g.beginPath(); g.arc(a[0], a[1], ra, t + Math.PI / 2, t - Math.PI / 2); g.arc(b[0], b[1], rb, t - Math.PI / 2, t + Math.PI / 2); g.closePath(); g.fill(); };
type Bit = [string, P, P, number, number];
const body = (g: G, bits: Bit[], edge = 4.5) => { g.fillStyle = INK; for (const [, a, b, ra, rb] of bits) limb(g, a, b, ra + edge, rb + edge); for (const [c, a, b, ra, rb] of bits) { g.fillStyle = c; limb(g, a, b, ra, rb); } };
const small = (g: G, mono: string, t: string, x: number, y: number, c: string, px = 13) => { g.fillStyle = c; g.font = `500 ${px}px ${mono}`; g.textAlign = 'left'; g.fillText(t, x, y); };

// 1. Tekken 3: the last round
export function fight(g: G, w: number, h: number, serif: string, mono: string) {
  const T = 446, hx = 270, hy = 214; g.textBaseline = 'alphabetic'; g.fillStyle = RED; g.fillRect(0, 0, w, h);
  g.save(); g.beginPath(); g.rect(0, 0, w, T); g.clip(); const rnd = dice(11);
  for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2 + rnd() * 0.06, d = 0.02 + rnd() * 0.035; g.fillStyle = i % 2 ? '#a93a1c' : '#e8743a'; g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + Math.cos(a - d) * 620, hy + Math.sin(a - d) * 620); g.lineTo(hx + Math.cos(a + d) * 620, hy + Math.sin(a + d) * 620); g.fill(); }
  // the floor, in planks
  g.fillStyle = INK; g.fillRect(0, 414, w, 60); g.strokeStyle = '#39424c'; g.lineWidth = 2; for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(w / 2 + i * 34, 414); g.lineTo(w / 2 + i * 62, T); g.stroke(); }
  // where the kick lands
  g.fillStyle = GOLD; g.beginPath(); for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2 + 0.1, r = i % 2 ? 48 : 92 + (i % 4 ? 22 : 0); g.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r); } g.closePath(); g.fill();
  g.fillStyle = CREAM; g.beginPath(); for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = i % 2 ? 26 : 54; g.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r); } g.closePath(); g.fill();
  // right: caught, but the guard is up
  body(g, [[SKIN, [334, 224], [366, 250], 12, 10], [SKIN, [366, 250], [350, 208], 10, 11], [TEAL, [334, 304], [366, 356], 21, 16], [TEAL, [366, 356], [390, 404], 16, 14], [INK, [390, 410], [404, 412], 9, 7], [TEAL, [326, 304], [304, 362], 21, 16], [TEAL, [304, 362], [300, 404], 16, 14], [INK, [300, 410], [284, 412], 9, 7], [SEA, [330, 296], [334, 230], 22, 30], [SKIN, [334, 214], [336, 200], 10, 10], [SKIN, [338, 184], [338, 180], 20, 20], [SKIN, [318, 226], [298, 256], 13, 11], [SKIN, [298, 256], [300, 212], 11, 11], [INK, [300, 208], [300, 200], 13, 13]]);
  g.fillStyle = INK; blob(g, [[317, 178], [314, 156, 336, 152], [364, 150, 364, 182], [360, 198], [350, 180], [334, 172]]); g.fill(); g.fillRect(308, 288, 46, 9);
  // left: standing on one leg, the other one all the way out
  body(g, [[SKIN, [112, 214], [80, 238], 12, 10], [SKIN, [80, 238], [70, 204], 10, 11], [CREAM, [146, 298], [158, 354], 23, 18], [CREAM, [158, 354], [148, 398], 18, 18], [SKIN, [148, 408], [166, 412], 9, 8], [CREAM, [152, 290], [206, 258], 23, 18], [CREAM, [206, 258], [250, 226], 18, 16], [SKIN, [260, 220], [266, 204], 10, 8], [CREAM, [146, 288], [120, 228], 22, 29], [SKIN, [112, 206], [108, 192], 10, 10], [SKIN, [106, 176], [106, 172], 20, 20], [CREAM, [130, 224], [160, 236], 14, 13], [SKIN, [160, 236], [178, 206], 10, 11], [RED, [179, 204], [182, 197], 14, 14]]);
  g.strokeStyle = INK; g.lineWidth = 4; blob(g, [[104, 206], [134, 246], [140, 276]], false); g.stroke(); blob(g, [[126, 204], [134, 240]], false); g.stroke();
  g.fillStyle = INK; blob(g, [[122, 294], [166, 278], [170, 288], [126, 304]]); g.fill(); blob(g, [[128, 300], [104, 330], [114, 334], [138, 302]]); g.fill();
  blob(g, [[126, 172], [130, 150], [116, 156], [112, 138], [100, 152], [84, 142], [88, 158], [70, 160], [82, 172], [74, 186], [90, 188], [96, 174], [112, 168]]); g.fill();
  g.strokeStyle = GOLD; g.lineWidth = 5; g.lineCap = 'round'; for (const [r, a] of [[128, 0.5], [146, 0.42], [164, 0.32]]) { g.beginPath(); g.arc(150, 290, r, -0.55 + a * 0.4, -0.55 + a * 0.4 + a); g.stroke(); }
  // the bars at the top
  for (const s of [0, 1]) { const x = s ? 244 : 20, L = 176, full = s ? 34 : 118; g.fillStyle = INK; g.fillRect(x - 4, 22, L + 8, 26); g.fillStyle = '#5c1d10'; g.fillRect(x, 26, L, 18); g.fillStyle = GOLD; g.fillRect(s ? x : x + L - full, 26, full, 18); }
  g.fillStyle = INK; g.beginPath(); g.arc(w / 2, 36, 26, 0, 7); g.fill(); g.fillStyle = CREAM; g.font = `600 26px ${mono}`; g.textAlign = 'center'; g.fillText('08', w / 2, 45); g.font = `500 13px ${mono}`; g.textAlign = 'left'; g.fillText('1P', 20, 66); g.textAlign = 'right'; g.fillText('2P', w - 20, 66); g.restore();
  g.fillStyle = CREAM; g.fillRect(0, T, w, h - T); g.fillStyle = INK; g.textAlign = 'left'; g.font = `400 60px ${serif}`; g.fillText('Patched?', 24, T + 60); g.fillText('Rematch.', 24, T + 114); small(g, mono, 'TEKKEN 3', 26, h - 14, RED); g.textAlign = 'right'; g.fillText('1998', w - 26, h - 14); g.textAlign = 'left';
}

// 2. Vice City: the beach road at sunset
export function vice(g: G, w: number, h: number, serif: string, mono: string) {
  const Y = 356; g.textBaseline = 'alphabetic'; const sky = g.createLinearGradient(0, 0, 0, Y); sky.addColorStop(0, '#2b1650'); sky.addColorStop(0.45, '#a92f83'); sky.addColorStop(0.8, '#f0667a'); sky.addColorStop(1, '#f9b060'); g.fillStyle = sky; g.fillRect(0, 0, w, Y);
  g.save(); g.beginPath(); g.rect(0, 0, w, Y); g.clip(); const sun = g.createLinearGradient(0, 140, 0, Y); sun.addColorStop(0, '#ffe28a'); sun.addColorStop(1, '#ff7b6b'); g.fillStyle = sun; g.beginPath(); g.arc(452, 292, 138, 0, 7); g.fill(); g.clip(); g.fillStyle = '#ee6a7b'; for (let i = 0; i < 6; i++) g.fillRect(300, 262 + i * 17, 310, 2 + i * 1.6); g.restore();
  // hotels along the shore, some rooms still lit
  const rnd = dice(23); let x = 0; g.fillStyle = '#3a1a5e'; const B: number[][] = []; while (x < w) { const bw = 34 + rnd() * 42, bh = 34 + rnd() * 92 * (Math.abs(x - 450) < 120 ? 0.45 : 1); B.push([x, Y - bh, bw, bh]); x += bw + 2; }
  for (const [bx, by, bw, bh] of B) { g.fillStyle = '#3a1a5e'; g.fillRect(bx, by, bw, bh); if (bh > 60) g.fillRect(bx + bw * 0.3, by - 12, bw * 0.4, 12); for (let yy = by + 8; yy < Y - 10; yy += 12) for (let xx = bx + 6; xx < bx + bw - 7; xx += 10) if (rnd() > 0.62) { g.fillStyle = rnd() > 0.5 ? '#ffd27a' : '#5fe0dc'; g.fillRect(xx, yy, 5, 5); } }
  // the water, then the road
  const sea = g.createLinearGradient(0, Y, 0, 420); sea.addColorStop(0, '#f0667a'); sea.addColorStop(1, '#2f6f93'); g.fillStyle = sea; g.fillRect(0, Y, w, 66); for (let i = 0; i < 46; i++) { const yy = Y + 4 + rnd() * 58, near = Math.abs(rnd() - rnd()) * 230 * (rnd() > 0.5 ? 1 : -1); g.fillStyle = i % 3 ? 'rgba(255,214,138,.8)' : 'rgba(120,235,228,.7)'; g.fillRect(452 + near - 18, yy, 14 + rnd() * 34, 2.4); }
  g.fillStyle = '#1a1030'; g.fillRect(0, 420, w, h - 420); g.fillStyle = '#5fe0dc'; g.fillRect(0, 420, w, 4); g.fillStyle = '#ffd27a'; for (let i = 0; i < 7; i++) g.fillRect(-20 + i * 130, 490, 70, 5);
  // an open car, seen from the side
  g.save(); g.translate(408, 388); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(150, 84, 166, 9, 0, 0, 7); g.fill();
  g.fillStyle = '#fbf4e0'; blob(g, [[0, 56], [2, 34, 22, 30], [92, 26], [104, 34], [186, 34], [194, 27], [262, 31, 296, 44], [306, 50, 304, 66], [298, 72], [6, 72], [-2, 68, 0, 56]]); g.fill(); g.fillStyle = '#5fe0dc'; g.fillRect(8, 50, 288, 5);
  g.strokeStyle = '#fbf4e0'; g.lineWidth = 5; g.lineCap = 'round'; blob(g, [[194, 28], [172, 2]], false); g.stroke(); g.fillStyle = '#1a1030'; g.fillRect(102, 34, 84, 5); blob(g, [[104, 34], [100, 12, 112, 12], [120, 12, 120, 34]]); g.fill(); g.beginPath(); g.arc(142, 6, 11, 0, 7); g.fill(); blob(g, [[126, 36], [128, 16, 142, 16], [156, 18, 156, 36]]); g.fill(); g.strokeStyle = '#1a1030'; g.lineWidth = 6; blob(g, [[152, 24], [172, 26]], false); g.stroke();
  for (const cx of [58, 242]) { g.fillStyle = '#0c0718'; g.beginPath(); g.arc(cx, 68, 23, 0, 7); g.fill(); g.fillStyle = '#c9c3d6'; g.beginPath(); g.arc(cx, 68, 12, 0, 7); g.fill(); g.fillStyle = '#0c0718'; g.beginPath(); g.arc(cx, 68, 4, 0, 7); g.fill(); }
  g.fillStyle = '#ffe28a'; g.beginPath(); g.ellipse(300, 54, 5, 7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,226,138,.28)'; blob(g, [[304, 50], [430, 34], [430, 92], [304, 60]]); g.fill(); g.restore();
  // palms in front
  const palm = (px: number, py: number, tall: number, lean: number, k: number) => { const tx = px + lean, ty = py - tall; g.strokeStyle = '#1a1030'; g.lineCap = 'round'; for (let i = 0; i < 24; i++) { const t = i / 24, u = (i + 1) / 24, X = (v: number) => px + lean * v * v, Q = (v: number) => py - tall * v; g.lineWidth = (13 - 6 * t) * k; g.beginPath(); g.moveTo(X(t), Q(t)); g.lineTo(X(u), Q(u)); g.stroke(); } g.fillStyle = '#1a1030'; for (const a of [-2.95, -2.45, -1.95, -1.45, -0.95, -0.5, -0.05, 0.42, 2.72]) { const L = 104 * k, ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * 0.72 + 38 * k, mx = tx + Math.cos(a) * L * 0.55, my = ty + Math.sin(a) * L * 0.8 - 16 * k; blob(g, [[tx, ty - 4], [mx, my - 9 * k, ex, ey], [mx + 2, my + 15 * k, tx, ty + 6]]); g.fill(); g.lineWidth = 2.4 * k; for (let i = 2; i < 9; i++) { const t = i / 9, qx = (1 - t) ** 2 * tx + 2 * t * (1 - t) * mx + t * t * ex, qy = (1 - t) ** 2 * ty + 2 * t * (1 - t) * my + t * t * ey; g.beginPath(); g.moveTo(qx, qy); g.lineTo(qx + Math.cos(a) * 7 * k, qy + 21 * k * (1 - t * 0.45)); g.stroke(); } } for (const d of [-7, 5]) { g.beginPath(); g.arc(tx + d * k, ty + 8 * k, 7 * k, 0, 7); g.fill(); } };
  palm(96, 440, 306, 44, 1.15); palm(214, 430, 214, -26, 0.86); palm(744, 438, 262, -40, 1);
  // no stars at all
  g.textAlign = 'left'; g.strokeStyle = CREAM; g.lineWidth = 2.6; g.lineJoin = 'round'; for (let i = 0; i < 6; i++) { const cx = 598 + i * 32, cy = 42; g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 5.6 : 13; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.stroke(); }
  g.fillStyle = CREAM; g.font = `400 58px ${serif}`; g.fillText('No stars. Stay in scope.', 34, 566); small(g, mono, 'VICE CITY', 640, 540, '#5fe0dc', 14); small(g, mono, '2002', 640, 562, '#5fe0dc', 14);
}

// 3. I.G.I.: outside the fence
export function base(g: G, w: number, h: number, serif: string, mono: string) {
  const T = 440; g.textBaseline = 'alphabetic'; const sky = g.createLinearGradient(0, 0, 0, 320); sky.addColorStop(0, '#071a24'); sky.addColorStop(1, '#2a6c74'); g.fillStyle = sky; g.fillRect(0, 0, w, T); const rnd = dice(5);
  g.fillStyle = CREAM; for (let i = 0; i < 46; i++) { g.globalAlpha = 0.35 + rnd() * 0.6; g.fillRect(rnd() * w, rnd() * 170, 2, 2); } g.globalAlpha = 1;
  g.fillStyle = '#184d58'; blob(g, [[0, 262], [58, 196], [96, 226], [168, 150], [226, 214], [276, 176], [352, 240], [398, 204], [w, 236], [w, 330], [0, 330]]); g.fill(); g.fillStyle = '#cfe0dd'; for (const [px, py, s] of [[168, 150, 1], [58, 196, 0.62], [276, 176, 0.7], [398, 204, 0.6]]) { blob(g, [[px, py], [px + 34 * s, py + 38 * s], [px + 15 * s, py + 29 * s], [px + 4 * s, py + 44 * s], [px - 10 * s, py + 28 * s], [px - 32 * s, py + 35 * s]]); g.fill(); }
  // snow, buildings and a dish
  g.fillStyle = '#9fc0c0'; g.fillRect(0, 312, w, T - 312); g.fillStyle = '#0d2a34'; g.fillRect(214, 262, 112, 56); blob(g, [[206, 264], [270, 236], [334, 264]]); g.fill(); g.fillRect(22, 280, 74, 38); g.fillStyle = GOLD; for (const x of [230, 256, 296]) g.fillRect(x, 280, 13, 11); g.fillRect(38, 292, 11, 9);
  g.fillStyle = '#0d2a34'; g.fillRect(56, 246, 5, 36); g.save(); g.translate(58, 240); g.rotate(-0.6); g.beginPath(); g.arc(0, 0, 24, 0, Math.PI); g.fill(); g.fillRect(-1.5, -18, 3, 20); g.restore();
  // the tower and its light
  const lx = 362, ly = 150; const ray = g.createLinearGradient(lx, ly, 96, 372); ray.addColorStop(0, 'rgba(255,226,138,.85)'); ray.addColorStop(1, 'rgba(255,226,138,.12)'); g.fillStyle = ray; blob(g, [[lx, ly - 5], [44, 344], [176, 392], [lx, ly + 7]]); g.fill(); g.fillStyle = 'rgba(255,240,190,.6)'; g.beginPath(); g.ellipse(112, 370, 70, 17, 0.14, 0, 7); g.fill();
  g.strokeStyle = INK; g.lineWidth = 6; g.lineCap = 'butt'; for (const [a, b] of [[352, 334], [404, 422]]) { g.beginPath(); g.moveTo(a, 176); g.lineTo(b, 346); g.stroke(); } g.lineWidth = 3; for (let i = 0; i < 4; i++) { const y0 = 186 + i * 38, y1 = y0 + 38, o = (y: number) => ((y - 176) / 170) * 18; g.beginPath(); g.moveTo(352 - o(y0), y0); g.lineTo(404 + o(y1), y1); g.moveTo(404 + o(y0), y0); g.lineTo(352 - o(y1), y1); g.stroke(); }
  g.fillStyle = INK; g.fillRect(340, 160, 76, 18); blob(g, [[334, 122], [378, 98], [422, 122]]); g.fill(); g.fillRect(346, 120, 4, 42); g.fillRect(406, 120, 4, 42); g.beginPath(); g.arc(384, 138, 8, 0, 7); g.fill(); g.fillRect(376, 145, 17, 18); g.beginPath(); g.arc(lx, ly, 10, 0, 7); g.fill(); g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(lx - 3, ly + 1, 6.5, 0, 7); g.fill();
  // the fence, with a cut in it
  const F = 326, B = 398; g.save(); g.beginPath(); g.rect(0, F, w, B - F); blob(g, [[0, F], [w, F], [w, B], [264, B], [238, 348], [208, B], [0, B]]); g.clip(); g.strokeStyle = 'rgba(13,42,52,.75)'; g.lineWidth = 1.5; for (let i = -10; i < 52; i++) { g.beginPath(); g.moveTo(i * 12, F); g.lineTo(i * 12 + 72, B); g.moveTo(i * 12, F); g.lineTo(i * 12 - 72, B); g.stroke(); } g.restore(); g.fillStyle = INK; for (const x of [18, 128, 330, 428]) g.fillRect(x - 2.5, F - 16, 5, B - F + 18); g.fillRect(0, F - 2, w, 3); g.strokeStyle = INK; g.lineWidth = 1.8; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(i * 15.5, F - 11, 8.5, 0, 7); g.stroke(); }
  // our side: a bank of snow, and somebody lying on it with binoculars
  g.fillStyle = CREAM; blob(g, [[0, 420], [90, 384, 210, 402], [330, 420, w, 396], [w, T], [0, T]]); g.fill();
  g.fillStyle = INK; for (const [a, b, ra, rb] of [[[392, 408], [322, 402], 11, 14], [[402, 418], [330, 408], 10, 13], [[326, 402], [276, 388], 16, 17], [[280, 390], [252, 408], 9, 7], [[252, 408], [238, 382], 7, 6]] as [P, P, number, number][]) limb(g, a, b, ra, rb); g.beginPath(); g.arc(258, 370, 15, 0, 7); g.fill(); blob(g, [[242, 364], [250, 350, 266, 352], [278, 358, 274, 372]]); g.fill(); g.fillRect(220, 368, 26, 6); g.fillRect(220, 376, 26, 6); limb(g, [404, 414], [414, 404], 8, 5); limb(g, [320, 386], [292, 376], 12, 10);
  g.fillStyle = INK; g.fillRect(0, T, w, h - T); g.fillStyle = CREAM; g.textAlign = 'left'; g.font = `400 60px ${serif}`; g.fillText('I’m going in.', 24, T + 62); g.font = `400 33px ${serif}`; g.fillStyle = GOLD; g.fillText('With written permission.', 26, T + 106); small(g, mono, 'PROJECT I.G.I.', 26, h - 16, '#9fc0c0'); g.textAlign = 'right'; g.fillText('2000', w - 26, h - 16); g.textAlign = 'left';
}
