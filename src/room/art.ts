// Everything printed, stitched or handwritten in the room, drawn on one canvas. Words that state a fact come from the
// site's data (passed in as D), so they change when the site does.
import { ART, ATLAS, ATLAS_H, type ArtKey } from './layout';
import { base, fight, vice } from './games';
import { snake } from './snake';
import type { RoomData } from './types';
import { CASSETTES } from './tapes';

type G = CanvasRenderingContext2D;
// what the whiteboard says: straight from the site's data. Something with an end date disappears from it by itself when that day is over
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export function nowList(D: RoomData) {
  const now: [string, string, string?][] = D.now.filter((x) => !x.until || Date.parse(x.until) > Date.now()).map((x) => ['Working as', x.title, x.until ? `until ${day(x.until)}` : undefined]); const w = D.writeups[0], p = D.latest;
  if (w) now.push(['Last writeup', w.title, `${w.platform}, ${w.level}`]); if (p) now.push(['Last on', p.name, `updated ${day(p.when)}`]); return { now, next: D.next };
}
const SERIF = 'Georgia, "Times New Roman", serif', SANS = 'Tahoma, "Meadow UI", Verdana, sans-serif', BOLD = '"Franklin Gothic Medium", "Trebuchet MS", "Meadow UI", sans-serif', MONO = '"Lucida Console", "Meadow Mono", monospace', HAND = 'Caveat, cursive';
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function loadFonts() {
  return Promise.race([Promise.all([`400 20px "Meadow UI"`, `700 20px "Meadow UI"`, `400 20px "Meadow Mono"`, `600 40px Caveat`].map((f) => document.fonts.load(f).catch(() => null))), new Promise((r) => setTimeout(r, 2500))]);
}
export function wrap(g: G, text: string, x: number, y: number, w: number, lh: number, max = 9) {
  let line = '', n = 0;
  for (const word of text.split(' ')) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > w && line) { g.fillText(line, x, y + n * lh); line = word; if (++n >= max) return n; } else line = t; }
  g.fillText(line, x, y + n * lh); return n + 1;
}

const draw: Partial<Record<ArtKey, (g: G, w: number, h: number, D: RoomData) => void>> = {
  poster(g, w, h) { snake(g, w, h, SERIF, MONO); },
  game1(g, w, h) { fight(g, w, h, SERIF, MONO); }, game2(g, w, h) { vice(g, w, h, SERIF, MONO); }, game3(g, w, h) { base(g, w, h, SERIF, MONO); },
  cert(g, w, h, D) {
    const c = D.certs[0]; g.fillStyle = '#f3eee0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1d5560'; g.lineWidth = 3; g.strokeRect(24, 24, w - 48, h - 48); g.lineWidth = 1; g.strokeRect(32, 32, w - 64, h - 64);
    g.textAlign = 'center'; g.fillStyle = '#5b616b'; g.font = `500 15px ${MONO}`; g.fillText(c.issuer.toUpperCase(), w / 2, 88);
    g.fillStyle = '#14161a'; g.font = `400 84px ${SERIF}`; g.fillText(c.title, w / 2, 172); g.font = `italic 400 27px ${SERIF}`; g.fillText(c.detail ?? '', w / 2, 212);
    g.fillStyle = '#b3b9c2'; g.fillRect(w / 2 - 120, 238, 240, 1); g.fillStyle = '#14161a'; g.font = `400 46px ${SERIF}`; g.fillText(D.name, w / 2, 292);
    g.fillStyle = '#5b616b'; g.font = `500 15px ${MONO}`; g.fillText(`${c.when}   ·   ${c.ids[0]}`, w / 2, 330);
    g.fillStyle = '#d2502a'; g.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, r = i % 2 ? 33 : 38; g.lineTo(w / 2 + Math.cos(a) * r, 384 + Math.sin(a) * r); } g.fill(); g.strokeStyle = '#f3eee0'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2 - 13, 385); g.lineTo(w / 2 - 3, 395); g.lineTo(w / 2 + 15, 374); g.stroke(); g.textAlign = 'left';
  },
  stitch(g, w, h) {
    g.fillStyle = '#e6dcc4'; g.fillRect(0, 0, w, h); const n = 52, s = w / n; g.fillStyle = '#d6caad'; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) g.fillRect(x * s + s * 0.35, y * s + s * 0.35, s * 0.3, s * 0.3);
    const X = (x: number, y: number, c: string) => { g.strokeStyle = c; g.lineWidth = 3.4; g.beginPath(); g.moveTo(x * s + 1, y * s + 1); g.lineTo(x * s + s - 1, y * s + s - 1); g.moveTo(x * s + s - 1, y * s + 1); g.lineTo(x * s + 1, y * s + s - 1); g.stroke(); };
    for (let i = 3; i < n - 3; i++) if (i % 3) { const c = i % 6 < 3 ? '#d2502a' : '#1d6670'; X(i, 3, c); X(i, n - 4, c); X(3, i, c); X(n - 4, i, c); }
    const F: Record<string, string> = { H: '101101111101101', O: '111101101101111', M: '101111111101101', E: '111100110100111', S: '111100111001111', W: '101101111111101', T: '111010010010010', 1: '010110010010111', 2: '111001111100111', 7: '111001010010010', 0: '111101101101111', '.': '000000000000010' };
    const word = (t: string, y: number, c: string) => { let x = Math.round((n - t.length * 4 + 1) / 2); for (const ch of t) { [...(F[ch] ?? '')].forEach((b, i) => { if (b === '1') X(x + (i % 3), y + Math.floor(i / 3), c); }); x += 4; } };
    word('HOME', 8, '#0f4650'); word('SWEET', 15, '#0f4650'); word('127.0.0.1', 37, '#d2502a');
    for (let r = 0; r < 5; r++) for (let x = 26 - r - 1; x < 26 + r + 1; x++) X(x, 23 + r, '#d2502a'); for (let y = 28; y < 34; y++) for (let x = 22; x < 30; x++) if (!(y > 29 && x > 24 && x < 27)) X(x, y, '#b98d48');
  },
  resume(g, w, h, D) {
    g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#14161a'; g.font = `400 44px ${SERIF}`; g.fillText(D.name, 32, 66); g.fillStyle = '#d2502a'; g.font = `500 13px ${SANS}`; g.fillText(`${D.role}, ${D.focus}`, 33, 90); g.fillStyle = '#14161a'; g.fillRect(32, 104, w - 64, 1.5);
    let y = 128; for (const [t, n] of [['Summary', 4], ['Experience', 5], ['Skills', 7], ['Projects', 6], ['Education', 2]] as const) { g.fillStyle = '#14161a'; g.font = `600 13px ${SANS}`; g.fillText(t, 32, y); y += 10; g.fillStyle = '#a9adb4'; for (let i = 0; i < n; i++) { g.fillRect(32, y, (w - 64) * (i === n - 1 ? 0.55 : 0.88 + rnd() * 0.12), 4.5); y += 11; } y += 15; }
  },
  report(g, w, h) {
    g.fillStyle = '#f5f2ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1d24'; g.fillRect(0, 0, w, h * 0.42); g.fillStyle = '#ece8dc'; g.font = `400 46px ${SERIF}`; g.fillText('Penetration', 32, 128); g.fillText('test report', 32, 176); g.font = `500 13px ${MONO}`; g.fillStyle = '#f2b632'; g.fillText('SAMPLE', 33, 66);
    ['#a8301c', '#d2742a', '#c39a3a', '#5f7a8c'].forEach((c, i) => { g.fillStyle = c; g.fillRect(32, 300 + i * 42, [150, 240, 300, 190][i], 20); }); g.fillStyle = '#c4c0b4'; for (let i = 0; i < 6; i++) g.fillRect(32, 492 + i * 13, (w - 64) * (i === 5 ? 0.5 : 0.95), 5);
    g.save(); g.translate(w - 110, 268); g.rotate(-0.2); g.strokeStyle = '#d2502a'; g.lineWidth = 4; g.strokeRect(-74, -24, 148, 48); g.fillStyle = '#d2502a'; g.font = `600 25px ${SANS}`; g.textAlign = 'center'; g.fillText('FICTIONAL', 0, 9); g.restore();
  },
  radio(g, w, h) {
    g.fillStyle = '#26282c'; g.fillRect(0, 0, w, h);
    for (const cx of [88, w - 88]) { g.fillStyle = '#0d0e10'; g.beginPath(); g.arc(cx, 128, 72, 0, 7); g.fill(); }
    // the level meter. Its needle is a real thing (scene.ts)
    g.fillStyle = '#e6dfca'; g.fillRect(176, 18, 148, 44); g.fillStyle = '#1a1d22'; g.fillRect(186, 46, 90, 2); g.fillStyle = '#b4232c'; g.fillRect(276, 44, 38, 5); g.font = `500 10.5px ${MONO}`; g.textAlign = 'center'; for (const [t, x] of [['20', 195], ['10', 216], ['5', 242], ['0', 276], ['+3', 306]] as const) { g.fillStyle = x > 270 ? '#b4232c' : '#1a1d22'; g.fillText(t, x, 33); g.fillRect(x - 0.7, 37, 1.4, 9); } g.fillStyle = '#1a1d22'; g.font = `600 9px ${SANS}`; g.textAlign = 'left'; g.fillText('LEVEL', 200, 58);
    g.fillStyle = '#121417'; g.fillRect(180, 82, 140, 84); g.strokeStyle = '#7d8187'; g.lineWidth = 2; g.strokeRect(180, 82, 140, 84); g.fillStyle = '#cfc6ae'; g.fillRect(192, 92, 116, 64); g.fillStyle = '#d2502a'; g.fillRect(192, 92, 116, 14); g.fillStyle = '#23262b'; g.fillRect(208, 118, 84, 24); for (const x of [222, 278]) { g.fillStyle = '#efe8d6'; g.beginPath(); g.arc(x, 130, 9, 0, 7); g.fill(); g.fillStyle = '#23262b'; g.beginPath(); g.arc(x, 130, 4, 0, 7); g.fill(); }
    g.fillStyle = '#8d9197'; g.font = `600 13px ${SANS}`; g.fillText('TAPE DECK', 214, 196);
  },
  brand(g, w, h) { g.fillStyle = '#d2cfc1'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b5f63'; g.font = `600 25px ${SANS}`; g.textBaseline = 'middle'; g.fillText('meadow 17', 26, h / 2 + 1); },
  // the five keys on top of the player: back, play and pause, stop, next, eject
  keys(g, w, h) { const c = w / 5; for (let i = 0; i < 5; i++) { g.fillStyle = i === 1 ? '#c98a2b' : '#c4c8cd'; g.fillRect(i * c, 0, c, h); g.save(); g.translate(i * c + c / 2, h / 2); g.fillStyle = '#16181b'; const tri = (x: number, s: number) => { g.beginPath(); g.moveTo(x - 6 * s, -11); g.lineTo(x + 8 * s, 0); g.lineTo(x - 6 * s, 11); g.fill(); }; if (i === 0) { tri(1, -1); g.fillRect(-14, -11, 4, 22); } if (i === 1) { tri(-7, 1); g.fillRect(6, -11, 4, 22); g.fillRect(13, -11, 4, 22); } if (i === 2) g.fillRect(-10, -10, 20, 20); if (i === 3) { tri(-1, 1); g.fillRect(10, -11, 4, 22); } if (i === 4) { g.beginPath(); g.moveTo(-12, 3); g.lineTo(0, -12); g.lineTo(12, 3); g.fill(); g.fillRect(-12, 7, 24, 4); } g.restore(); } },
  plaque(g, w, h) { g.fillStyle = '#c9a55a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a1c10'; g.textAlign = 'center'; g.font = `600 24px ${SANS}`; g.fillText('1ST PLACE', w / 2, 29); g.font = `500 15px ${MONO}`; g.fillText('SHINGEKI CTF 2026', w / 2, 51); g.textAlign = 'left'; },
  label0(g, w, h) { g.fillStyle = '#efe9d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b'; g.font = `600 30px ${HAND}`; g.fillText('old site', 22, 40); },
  label1(g, w, h) { g.fillStyle = '#efe9d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b'; g.font = `600 30px ${HAND}`; g.fillText('in scope', 20, 40); },
  phone(g, w, h) { g.fillStyle = '#1f6a66'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.fillStyle = '#efe8d8'; g.beginPath(); g.arc(0, 0, 76, 0, 7); g.fill(); g.fillStyle = '#1c1f24'; for (let i = 0; i < 10; i++) { const a = -Math.PI * 0.35 - (i / 10) * Math.PI * 1.7; g.beginPath(); g.arc(Math.cos(a) * 53, Math.sin(a) * 53, 11.5, 0, 7); g.fill(); } g.fillStyle = '#d2502a'; g.beginPath(); g.arc(0, 0, 27, 0, 7); g.fill(); g.fillStyle = '#efe8d8'; g.font = `600 17px ${HAND}`; g.textAlign = 'center'; g.fillText('hello?', 0, 6); },
  rug(g, w, h) {
    const R = '#1d4a55', D = '#152636', C = '#e2b04a', O = '#c4622c', T = '#2f7a78'; g.fillStyle = R; g.fillRect(0, 0, w, h);
    g.fillStyle = D; g.fillRect(0, 0, w, 74); g.fillRect(0, h - 74, w, 74); g.fillRect(0, 0, 74, h); g.fillRect(w - 74, 0, 74, h);
    const dia = (x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); const n = Math.max(3, Math.round(r / 9)); for (let q = 0; q < 4; q++) for (let i = 0; i < n; i++) { const a = r * (1 - i / n), b = (r * i) / n, nx = [a, -b, -a, b][q], ny = [b, a, -b, -a][q]; g.lineTo(x + nx, y + ny); const a2 = r * (1 - (i + 1) / n); g.lineTo(x + (q === 0 ? a2 : q === 2 ? -a2 : nx), y + (q === 1 ? a2 : q === 3 ? -a2 : ny)); } g.fill(); };
    for (let x = 37; x < w; x += 57) for (const y of [37, h - 37]) { dia(x, y, 25, O); dia(x, y, 14, C); dia(x, y, 6, R); } for (let y = 94; y < h - 60; y += 57) for (const x of [37, w - 37]) { dia(x, y, 25, O); dia(x, y, 14, C); dia(x, y, 6, R); }
    g.strokeStyle = C; g.lineWidth = 5; g.strokeRect(80, 80, w - 160, h - 160); g.lineWidth = 2; g.strokeRect(91, 91, w - 182, h - 182);
    for (const x of [w * 0.26, w * 0.5, w * 0.74]) { dia(x, h / 2, 176, D); dia(x, h / 2, 150, C); dia(x, h / 2, 134, T); dia(x, h / 2, 92, O); dia(x, h / 2, 66, R); dia(x, h / 2, 34, C); dia(x, h / 2, 16, D); }
    for (const x of [w * 0.14, w * 0.38, w * 0.62, w * 0.86]) for (const y of [150, h - 150]) { dia(x, y, 44, O); dia(x, y, 28, D); dia(x, y, 13, C); }
    for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${0.06 + rnd() * 0.1})`; g.fillRect(0, y, w, 1.4); }
  },
  // one red, knitted: rows of small V stitches, and ribs at both ends
  scarf(g, w, h) { g.fillStyle = '#541513'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; g.lineWidth = 2.3; for (let y = -4; y < h + 6; y += 6) for (let x = 3; x < w; x += 8) { g.strokeStyle = ['#6d1f1b', '#641b18', '#772622'][Math.floor(rnd() * 3)]; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x, y + 5); g.lineTo(x + 3, y); g.stroke(); } g.fillStyle = 'rgba(60,6,6,.28)'; for (const x0 of [0, w - 46]) for (let x = 0; x < 46; x += 8) g.fillRect(x0 + x, 0, 3, h); g.lineCap = 'butt'; },
  // the classic ball: twelve black patches, and the seams between the white ones
  ball(g, w, h) {
    const p = (1 + Math.sqrt(5)) / 2, V = [[0, 1, p], [0, -1, p], [0, 1, -p], [0, -1, -p], [1, p, 0], [-1, p, 0], [1, -p, 0], [-1, -p, 0], [p, 0, 1], [-p, 0, 1], [p, 0, -1], [-p, 0, -1]].map((v) => { const l = Math.hypot(...v); return v.map((q) => q / l); });
    const k = 2, W = w * k, H = h * k, im = g.createImageData(W, H), d = [0, 0, 0], L = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (x / W) * Math.PI * 2, t = (0.5 - y / H) * Math.PI; d[0] = Math.sin(a) * Math.cos(t); d[1] = Math.sin(t); d[2] = Math.cos(a) * Math.cos(t); let s0 = -2, s1 = -2; for (const v of V) { const q = L(v, d); if (q > s0) { s1 = s0; s0 = q; } else if (q > s1) s1 = q; } const pent = s0 > 0.9355, seam = s0 - s1 < 0.016 && !pent, rim = Math.abs(s0 - 0.9355) < 0.004, c = pent ? [26, 29, 34] : seam || rim ? [120, 124, 130] : [236, 238, 236], i = (y * W + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; }
    const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; c2.getContext('2d')!.putImageData(im, 0, 0); g.drawImage(c2, 0, 0, w, h);
  },
  now(g, w, h, D) {
    g.fillStyle = '#eef2f3'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(90,120,170,.05)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 90 + rnd() * 120, 20 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); }
    const B = '#1d3f8a', R = '#b3301f', K = '#23282f', G1 = '#1f6e3a', line = (x: number, y: number, l: number, c: string) => { g.strokeStyle = c; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * 0.5, y + 5, x + l, y - 2); g.stroke(); };
    g.fillStyle = B; g.font = `600 66px ${HAND}`; g.fillText('Now', 40, 66); line(38, 80, 104, B); let y = 124; const L = nowList(D);
    for (const [k, a, b] of L.now) { g.fillStyle = R; g.font = `600 27px ${HAND}`; g.fillText(k, 44, y); g.fillStyle = K; g.font = `600 39px ${HAND}`; const n = wrap(g, a, 214, y + 2, w - 250, 36, 2); y += n * 36 - 6; if (b) { g.fillStyle = '#5a6470'; g.font = `600 27px ${HAND}`; g.fillText(b, 214, y); y += 27; } y += 14; }
    y = Math.max(y, h - 150); line(44, y - 14, w - 90, 'rgba(60,70,85,.35)'); y += 30; g.fillStyle = G1; g.font = `600 46px ${HAND}`; g.fillText('Next', 44, y); g.fillStyle = K; g.font = `600 33px ${HAND}`; for (const t of L.next.slice(0, 2)) { g.strokeStyle = K; g.lineWidth = 2.6; g.strokeRect(214, y - 21, 20, 20); y += (wrap(g, t, 248, y, w - 270, 33, 2) - 1) * 33 + 38; }
  },
  pda(g, w, h) { g.fillStyle = '#cfe0c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5fb8'; g.fillRect(0, 0, w, 15); g.fillStyle = '#fff'; g.font = `700 9.5px ${SANS}`; g.fillText('Today', 5, 11); g.fillStyle = '#24402a'; g.font = `700 11px ${SANS}`; g.fillText('Farhan Hussain', 6, 34); g.font = `400 8px ${SANS}`; ['Résumé', 'Projects', 'Writeups', 'Labs', 'Contact'].forEach((t, i) => { g.fillStyle = ['#d9662a', '#c79a22', '#2f7fbf', '#3f9a3a', '#b03a5a'][i]; g.fillRect(7, 45 + i * 18, 10, 10); g.fillStyle = '#24402a'; g.fillText(t, 23, 53.500 + i * 18); g.fillStyle = 'rgba(36,64,42,.2)'; g.fillRect(6, 60 + i * 18, w - 12, 0.8); }); g.fillStyle = '#b7cbb0'; g.fillRect(0, h - 15, w, 15); g.fillStyle = '#24402a'; g.fillText('Menu', 5, h - 5); },
  notebook(g, w, h) { g.fillStyle = '#25493d'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 0, 9, h); g.fillStyle = '#efe8d2'; g.fillRect(16, 28, w - 42, 52); g.fillStyle = '#23262b'; g.textAlign = 'center'; g.font = `600 16px ${HAND}`; g.fillText('things that', w / 2 - 5, 49); g.fillText('worked', w / 2 - 5, 67); g.textAlign = 'left'; g.fillStyle = '#14261f'; g.fillRect(w - 18, 0, 5, h); },
  floppy0(g, w, h) { g.fillStyle = '#f3efe2'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8482c'; g.fillRect(0, 0, w, 17); g.fillStyle = '#23262b'; g.font = `600 23px ${HAND}`; g.textAlign = 'center'; g.fillText('backup', w / 2, 48); g.fillText('(works?)', w / 2, 74); g.textAlign = 'left'; },
  floppy1(g, w, h) { g.fillStyle = '#f3efe2'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f6fb8'; g.fillRect(0, 0, w, 17); g.fillStyle = '#23262b'; g.font = `600 22px ${HAND}`; g.textAlign = 'center'; g.fillText('backup of', w / 2, 47); g.fillText('the backup', w / 2, 72); g.textAlign = 'left'; },
  // striped paper with holes at both sides, as this kind of printer wants it
  listing(g, w, h) { g.fillStyle = '#f7f7f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#d3e8d6'; for (let y = 6; y < h; y += 24) g.fillRect(18, y, w - 36, 12); g.fillStyle = '#6f7a80'; for (let y = 5; y < h; y += 11) for (const x of [8, w - 8]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } g.fillStyle = 'rgba(40,46,60,.6)'; for (let y = 11; y < h; y += 12) for (let x = 26; x < w - 40; x += 4 + rnd() * 5) if (rnd() < 0.72) g.fillRect(x, y, 3, 3.4); },
  panel(g, w, h) { g.fillStyle = '#3a4047'; g.fillRect(0, 0, w, h); g.font = `700 8px ${SANS}`; ['ON LINE', 'FEED', 'EJECT'].forEach((t, i) => { g.fillStyle = '#59626c'; g.fillRect(48 + i * 48, 10, 40, 16); g.fillStyle = '#dfe5ea'; g.textAlign = 'center'; g.fillText(t, 68 + i * 48, 40); }); g.textAlign = 'left'; g.fillStyle = '#c9d0d6'; g.font = `italic 700 12px ${SANS}`; g.fillText('Rattle', 7, 21); g.font = `400 7px ${SANS}`; g.fillText('24 pins', 8, 33); },
  prize(g, w, h) { g.fillStyle = '#efe9d8'; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b'; g.font = `600 25px ${HAND}`; g.textAlign = 'center'; g.fillText('how the room', w / 2, 23); g.fillText('was made', w / 2, 44); g.textAlign = 'left'; },
  tower(g, w, h) { g.fillStyle = '#3b4148'; g.fillRect(0, 0, w, h); g.fillStyle = '#15181b'; for (let y = 78; y < h - 20; y += 9) for (let x = 14; x < w - 12; x += 9) { g.beginPath(); g.arc(x + (y % 2 ? 4 : 0), y, 2.8, 0, 7); g.fill(); } g.fillStyle = '#4c535b'; g.fillRect(12, 14, w - 24, 22); g.fillStyle = '#0d0f11'; g.fillRect(16, 24, w - 32, 2); g.fillStyle = '#d8d2c2'; g.font = `500 13px ${MONO}`; g.fillText('RX 6800', 16, 58); },
  cork(g, w, h) { g.fillStyle = '#a87c4f'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const s = 1 + rnd() * 3.2, k = rnd(); g.fillStyle = k < 0.4 ? 'rgba(92,58,30,.5)' : k < 0.75 ? 'rgba(206,164,112,.5)' : 'rgba(60,36,18,.45)'; g.fillRect(rnd() * w, rnd() * h, s, s * (0.6 + rnd() * 0.6)); } },
};
// the six cards on the board are the six steps of a test, from the same list the home page uses
const icons: ((g: G) => void)[] = [
  (g) => { g.strokeRect(-26, -20, 52, 40); g.setLineDash([6, 5]); g.strokeRect(-36, -30, 72, 60); g.setLineDash([]); },
  (g) => { g.beginPath(); g.arc(-5, -5, 20, 0, 7); g.moveTo(10, 10); g.lineTo(27, 27); g.stroke(); },
  (g) => { g.beginPath(); g.arc(0, 4, 21, 0, 7); g.moveTo(0, -30); g.lineTo(0, -8); g.moveTo(-34, 4); g.lineTo(-12, 4); g.moveTo(34, 4); g.lineTo(12, 4); g.moveTo(0, 38); g.lineTo(0, 16); g.stroke(); },
  (g) => { g.beginPath(); g.moveTo(-32, 24); g.lineTo(-12, 24); g.lineTo(-12, 6); g.lineTo(8, 6); g.lineTo(8, -12); g.lineTo(30, -12); g.moveTo(18, -24); g.lineTo(31, -12); g.lineTo(18, 0); g.stroke(); },
  (g) => { g.strokeRect(-20, -28, 40, 54); g.beginPath(); for (const y of [-14, -3, 8]) { g.moveTo(-11, y); g.lineTo(11, y); } g.stroke(); },
  (g) => { g.beginPath(); g.moveTo(-26, 2); g.lineTo(-8, 20); g.lineTo(28, -20); g.stroke(); },
];
// a cassette, seen from above: the paper label with the title by hand, the window and the two reels
CASSETTES.forEach((t, i) => { draw[`tape${i}` as ArtKey] = (g, w, h) => {
  g.fillStyle = '#2a2d32'; g.fillRect(0, 0, w, h); g.fillStyle = t.paper; g.beginPath(); g.roundRect(10, 8, w - 20, 84, 5); g.fill(); g.fillStyle = t.ink; g.globalAlpha = 0.85; g.fillRect(10, 40, w - 20, 3); g.fillRect(10, 86, w - 20, 6); g.globalAlpha = 1;
  g.font = `600 ${t.label.length > 9 ? 29 : 36}px ${HAND}`; g.textAlign = 'center'; g.fillText(t.label, w / 2, 34); g.fillStyle = '#1b1e22'; g.beginPath(); g.roundRect(44, 47, w - 88, 34, 6); g.fill(); g.fillStyle = '#5b4632'; g.beginPath(); g.arc(66, 64, 15, 0, 7); g.fill();
  for (const x of [66, w - 66]) { g.fillStyle = '#eef0ee'; g.beginPath(); g.arc(x, 64, 9, 0, 7); g.fill(); g.fillStyle = '#1b1e22'; for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.283; g.fillRect(x + Math.cos(a) * 6 - 1.3, 64 + Math.sin(a) * 6 - 1.3, 2.600, 2.600); } } g.fillStyle = '#16181b'; for (const x of [52, w / 2, w - 52]) { g.beginPath(); g.arc(x, h - 16, 4.500, 0, 7); g.fill(); } g.textAlign = 'left';
}; });
for (let i = 0; i < 6; i++) draw[`card${i}` as ArtKey] = (g, w, h, D) => {
  const m = D.method[i]; g.fillStyle = ['#f2ecdc', '#efe7d2', '#f4eee0'][i % 3]; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,110,150,.22)'; g.lineWidth = 1; for (let y = 66; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = '#23262b'; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.save(); g.translate(w - 56, h - 62); icons[i](g); g.restore();
  g.fillStyle = '#d2502a'; g.font = `500 17px ${MONO}`; g.fillText(m.n, 18, 52); g.fillStyle = '#1c1f24'; g.font = `600 47px ${HAND}`; g.fillText(m.name, 46, 58); g.font = `600 25px ${HAND}`; wrap(g, m.title.toLowerCase(), 20, 98, w - 122, 26, 3);
};
const note = (bg: string, text: string, size: number) => (g: G, w: number, h: number) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, '#ffffff22'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b'; g.font = `600 ${size}px ${HAND}`; g.textAlign = 'center'; const l = text.split('|'); l.forEach((t, i) => g.fillText(t, w / 2, h / 2 + 10 + (i - (l.length - 1) / 2) * size * 0.88)); g.textAlign = 'left'; };
draw.note0 = note('#e8c95c', 'click|me', 46); draw.note1 = note('#ff86c4', 'scope|first', 42);

// codes from Vice City on the PC, written down by hand and nearly known by heart. Only words: nothing from the game is drawn here
draw.cheats = (g, w, h) => {
  g.fillStyle = '#efe8d3'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,120,160,.25)'; g.lineWidth = 1.2; for (let y = 34; y < h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 1); g.stroke(); }
  const line = (t: string, x: number, y: number, size: number, tilt = 0) => { g.save(); g.translate(x, y); g.rotate(tilt); g.font = `600 ${size}px ${HAND}`; g.fillText(t, 0, 0); const l = g.measureText(t).width; g.restore(); return l; }, pen = (p: [number, number][], width = 3) => { g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  g.fillStyle = g.strokeStyle = '#1f3f8f'; line('THUGSTOOLS', 24, 62, 44, -0.02);
  { const l = line('ASPRINE', 26, 116, 42, 0.01); pen([[20, 108], [30 + l * 0.5, 101], [32 + l, 105]]); pen([[24, 101], [30 + l, 112]], 2.4); } line('ASPIRINE', 128, 158, 44, -0.03);
  line('PRECIOUSPROTECTION', 18, 236, 31, 0.012); g.fillStyle = g.strokeStyle = '#1b1e24'; { const l = line('LEAVEMEALONE', 18, 300, 45, -0.02); pen([[20, 311], [18 + l * 0.6, 306], [18 + l, 307]]); pen([[34, 318], [10 + l, 313]], 2.4); } g.fillStyle = '#1f3f8f'; line('PANZER', 40, 364, 46, 0.03); line('!!', 178, 368, 46, 0.12);
  // where it was folded, and a thumb that had been eating
  for (const [x0, y0, x1, y1] of [[w / 2, 0, w / 2, h], [0, h / 2, w, h / 2]]) { const f = x0 === x1 ? g.createLinearGradient(x0 - 9, 0, x0 + 9, 0) : g.createLinearGradient(0, y0 - 9, 0, y0 + 9); f.addColorStop(0, 'rgba(90,70,40,0)'); f.addColorStop(0.46, 'rgba(90,70,40,.22)'); f.addColorStop(0.54, 'rgba(255,255,245,.6)'); f.addColorStop(1, 'rgba(255,255,245,0)'); g.fillStyle = f; if (x0 === x1) g.fillRect(x0 - 9, 0, 18, h); else g.fillRect(0, y0 - 9, w, 18); }
  { const f = g.createRadialGradient(262, 366, 4, 262, 366, 34); f.addColorStop(0, 'rgba(150,100,40,.28)'); f.addColorStop(1, 'rgba(150,100,40,0)'); g.fillStyle = f; g.fillRect(220, 320, 100, 80); }
};

export function paintArt(D: RoomData, size = ATLAS) {
  seed = 3; // the same specks and scratches every time
  const c = document.createElement('canvas'); c.width = size; c.height = Math.round((size * ATLAS_H) / ATLAS); const g = c.getContext('2d')!; g.scale(size / ATLAS, size / ATLAS); g.fillStyle = '#d9d2c2'; g.fillRect(0, 0, ATLAS, ATLAS_H);
  for (const [k, fn] of Object.entries(draw)) { const [x, y, w, h] = ART[k as ArtKey]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn!(g, w, h, D); g.restore(); }
  return c;
}

// ---------------------------------------------------------------- the books. Difficulty is counted in gold marks, the platform is written at the foot
const LEVELS: Record<string, number> = { 'Very Easy': 1, Easy: 2, Medium: 3, Hard: 4, Insane: 5, Challenge: 3 }, SHORT: Record<string, string> = { TryHackMe: 'THM', 'Hack The Box': 'HTB', PicoCTF: 'pico', PortSwigger: 'PS' };
export const marks = (level: string) => LEVELS[level] ?? 2;
type Book = RoomData['writeups'][number];
export function paintSpine(g: G, w: Book, x: number, y: number, W: number, H: number, cloth: string, style: number) {
  const k = H / 512, gold = '#e9cf8e'; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.fillStyle = cloth; g.fillRect(x, y, W, H); g.fillStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < H; i += 3 * k) g.fillRect(x, y + i, W, 1.2 * k);
  g.fillStyle = gold; g.globalAlpha = 0.9; g.fillRect(x, y + 20 * k, W, 3 * k); g.fillRect(x, y + H - 92 * k, W, 3 * k); if (style === 0) { g.fillRect(x, y + 27 * k, W, 1.5 * k); g.fillRect(x, y + H - 97 * k, W, 1.5 * k); } g.globalAlpha = 1;
  // the title, along the spine; some books have it on a paper label
  const long = H - 142 * k; if (style === 2) { g.fillStyle = '#efe6cf'; g.fillRect(x + W * 0.13, y + 36 * k, W * 0.74, long + 4 * k); } g.save(); g.translate(x + W / 2, y + 44 * k); g.rotate(Math.PI / 2); g.fillStyle = style === 2 ? '#2a2620' : '#fbf3dd'; g.textBaseline = 'middle'; const face = style === 1 ? `700 $px ${BOLD}` : style === 2 ? `700 $px ${SERIF}` : `700 $px ${SANS}`; let fs = Math.min(52 * k, W * 0.66); do { g.font = face.replace('$', String(fs)); fs -= k; } while (g.measureText(w.title).width > long - 12 * k && fs > 14 * k); if (style !== 2) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 3 * k; } g.fillText(w.title, 0, 1.5 * k); g.restore();
  const n = marks(w.level), r = Math.min(4.6 * k, W * 0.07), gap = r * 2.9; g.fillStyle = gold; for (let i = 0; i < n; i++) { const X = x + W / 2 + (i - (n - 1) / 2) * Math.min(gap, (W * 0.84) / n); g.save(); g.translate(X, y + H - 74 * k); g.rotate(Math.PI / 4); g.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6); g.restore(); }
  g.textAlign = 'center'; g.fillStyle = '#fbf3dd'; g.font = `700 ${Math.min(19 * k, W * 0.33)}px ${SANS}`; g.fillText(SHORT[w.platform] ?? w.platform.slice(0, 4), x + W / 2, y + H - 38 * k); g.textAlign = 'left';
  const sh = g.createLinearGradient(x, 0, x + W, 0); sh.addColorStop(0, 'rgba(0,0,0,.5)'); sh.addColorStop(0.22, 'rgba(255,255,255,.10)'); sh.addColorStop(0.7, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = sh; g.fillRect(x, y, W, H);
  // read, not new: the cloth is rubbed pale at the head, the foot and the two edges, the thick ones have been opened so often that the back has a crease, and a few have stood in the sun. How much is different for each
  let q = 7; for (const ch of w.title) q = (q * 31 + ch.charCodeAt(0)) % 2147483647; const r1 = () => (q = (q * 16807) % 2147483647) / 2147483647, worn = 0.3 + r1() * 0.7; r1(); const pale = (a: number) => `rgba(236,222,196,${(a * worn).toFixed(3)})`;
  for (const [y0, dir] of [[y, 1], [y + H, -1]] as const) { const f = g.createLinearGradient(0, y0, 0, y0 + dir * 9 * k); f.addColorStop(0, pale(0.5)); f.addColorStop(0.35, pale(0.2)); f.addColorStop(1, pale(0)); g.fillStyle = f; g.fillRect(x, Math.min(y0, y0 + dir * 9 * k), W, 9 * k); for (let i = 0; i < 9; i++) { const left = r1() < 0.5, e = r1() ** 2 * W * 0.3; g.fillStyle = pale(0.12 + r1() * 0.35); g.fillRect(left ? x + e : x + W - e, y0 + dir * r1() * 11 * k - k, (0.6 + r1() * 2.4) * k, (0.6 + r1() * 3) * k); } }
  for (const X of [x + W * 0.055, x + W * 0.945]) for (let i = 0; i < 12; i++) { g.fillStyle = pale(0.08 + r1() * 0.24); g.fillRect(X + (r1() - 0.5) * W * 0.05, y + r1() * H, 0.9 * k, (4 + r1() * 46) * k); }
  if (r1() < 0.45) for (let i = 0; i < 2; i++) { const X = x + W * (0.24 + r1() * 0.52); g.strokeStyle = pale(0.22); g.lineWidth = 0.8 * k; g.beginPath(); g.moveTo(X, y); for (let j = 1; j <= 8; j++) g.lineTo(X + (r1() - 0.5) * 2.4 * k, y + (H * j) / 8); g.stroke(); } if (r1() < 0.25) { g.fillStyle = 'rgba(240,226,196,.09)'; g.fillRect(x, y, W, H); } g.restore();
}
export function paintCover(g: G, w: Book, cloth: string) {
  const W = g.canvas.width, H = g.canvas.height, gold = '#e9cf8e'; g.save(); g.fillStyle = cloth; g.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.035)'; g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 7, 1.6); } g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, 26, H); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(26, 0, 5, H);
  g.strokeStyle = gold; g.lineWidth = 5; g.strokeRect(70, 48, W - 118, H - 96); g.lineWidth = 2; g.strokeRect(82, 60, W - 142, H - 120); const cx = 70 + (W - 118) / 2; g.textAlign = 'center'; g.fillStyle = gold; g.font = `700 34px ${SANS}`; g.fillText(w.platform.toUpperCase(), cx, 140);
  g.fillStyle = '#fbf3dd'; let fs = 118; const words = w.title.split(' '); const fit = () => { g.font = `700 ${fs}px ${SERIF}`; const L: string[] = []; for (const t of words) { const l = L.at(-1); if (l !== undefined && g.measureText(l + ' ' + t).width < W - 200) L[L.length - 1] = l + ' ' + t; else L.push(t); } return L; }; let L = fit(); while (fs > 46 && (L.length > 3 || L.some((t) => g.measureText(t).width > W - 190))) { fs -= 5; L = fit(); } g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 6; L.forEach((t, i) => g.fillText(t, cx, 420 + (i - (L.length - 1) / 2) * fs * 1.08)); g.shadowBlur = 0;
  const n = marks(w.level); g.fillStyle = gold; for (let i = 0; i < n; i++) { g.save(); g.translate(cx + (i - (n - 1) / 2) * 54, 636); g.rotate(Math.PI / 4); g.fillRect(-13, -13, 26, 26); g.restore(); } g.font = `400 36px ${SERIF}`; g.fillText(w.level, cx, 706); g.fillStyle = '#fbf3dd'; g.font = `italic 400 34px ${SERIF}`; if (w.focus) wrap(g, w.focus, cx, 786, W - 230, 42, 3); g.fillStyle = gold; g.font = `400 28px ${SERIF}`; g.fillText('Farhan Hussain', cx, H - 92); g.restore(); g.textAlign = 'left';
}
