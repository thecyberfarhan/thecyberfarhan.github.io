// Everything printed, stitched or handwritten in the room, drawn on one canvas. Words that state a fact come from the
// site's data (passed in as D), so they change when the site does.
import { ART, ATLAS, type ArtKey } from './layout';
import type { RoomData } from './types';

type G = CanvasRenderingContext2D;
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
  poster(g, w, h) {
    g.fillStyle = '#f2b632'; g.fillRect(0, 0, w, h); g.fillStyle = '#123f4c'; g.fillRect(0, 0, w, h * 0.60);
    // an input box with a snake of text escaping it
    g.save(); g.translate(w / 2, h * 0.31); g.fillStyle = '#fbf4e0'; g.fillRect(-165, -40, 330, 80); g.fillStyle = '#1a1d22'; g.fillRect(-165, 34, 330, 6);
    g.font = `500 34px ${MONO}`; g.textBaseline = 'middle'; g.fillStyle = '#1a1d22'; g.fillText("' OR 1=1", -145, -1); g.fillStyle = '#e0552a'; g.fillRect(38, -22, 4, 42); g.restore();
    g.strokeStyle = '#fbf4e0'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.globalAlpha = 0.75 - i * 0.1; g.strokeRect(w / 2 - 175 - i * 11, h * 0.31 - 50 - i * 11, 350 + i * 22, 100 + i * 22); } g.globalAlpha = 1;
    g.fillStyle = '#1a1d22'; g.font = `400 118px ${SERIF}`; g.textBaseline = 'alphabetic'; g.fillText('Trust', 36, h * 0.765); g.fillText('no input.', 36, h * 0.905);
    g.font = `500 15px ${MONO}`; g.fillText('RULE 01', 38, h * 0.965); g.textAlign = 'right'; g.fillText('ESPECIALLY YOUR OWN', w - 36, h * 0.965); g.textAlign = 'left';
  },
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
    const X = (x: number, y: number, c: string) => { g.strokeStyle = c; g.lineWidth = 2.1; g.beginPath(); g.moveTo(x * s + 1, y * s + 1); g.lineTo(x * s + s - 1, y * s + s - 1); g.moveTo(x * s + s - 1, y * s + 1); g.lineTo(x * s + 1, y * s + s - 1); g.stroke(); };
    for (let i = 3; i < n - 3; i++) if (i % 3) { const c = i % 6 < 3 ? '#d2502a' : '#1d6670'; X(i, 3, c); X(i, n - 4, c); X(3, i, c); X(n - 4, i, c); }
    const F: Record<string, string> = { H: '101101111101101', O: '111101101101111', M: '101111111101101', E: '111100110100111', S: '111100111001111', W: '101101111111101', T: '111010010010010', 1: '010110010010111', 2: '111001111100111', 7: '111001010010010', 0: '111101101101111', '.': '000000000000010' };
    const word = (t: string, y: number, c: string) => { let x = Math.round((n - t.length * 4 + 1) / 2); for (const ch of t) { [...(F[ch] ?? '')].forEach((b, i) => { if (b === '1') X(x + (i % 3), y + Math.floor(i / 3), c); }); x += 4; } };
    word('HOME', 8, '#1d6670'); word('SWEET', 15, '#1d6670'); word('127.0.0.1', 37, '#d2502a');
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
    for (const cx of [88, w - 88]) { g.fillStyle = '#15171a'; g.beginPath(); g.arc(cx, 128, 72, 0, 7); g.fill(); g.strokeStyle = '#7d8187'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#3a3d42'; for (let r = 10; r < 66; r += 9) for (let a = 0; a < r * 0.7; a++) { const t = (a / (r * 0.7)) * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(t) * r, 128 + Math.sin(t) * r, 2.3, 0, 7); g.fill(); } }
    g.fillStyle = '#d9d2c0'; g.fillRect(176, 18, 148, 44); g.fillStyle = '#1a1d22'; g.font = `500 11px ${MONO}`; g.fillText('88  92  96 100 104', 186, 36); g.fillRect(186, 44, 128, 1.5); for (let i = 0; i < 17; i++) g.fillRect(186 + i * 8, 44, 1, i % 4 ? 5 : 9); g.fillStyle = '#b4232c'; g.fillRect(246, 22, 2.5, 36);
    g.fillStyle = '#121417'; g.fillRect(180, 82, 140, 84); g.strokeStyle = '#7d8187'; g.lineWidth = 2; g.strokeRect(180, 82, 140, 84); g.fillStyle = '#cfc6ae'; g.fillRect(192, 92, 116, 64); g.fillStyle = '#d2502a'; g.fillRect(192, 92, 116, 14); g.fillStyle = '#23262b'; g.fillRect(208, 118, 84, 24); for (const x of [222, 278]) { g.fillStyle = '#efe8d6'; g.beginPath(); g.arc(x, 130, 9, 0, 7); g.fill(); g.fillStyle = '#23262b'; g.beginPath(); g.arc(x, 130, 4, 0, 7); g.fill(); }
    g.fillStyle = '#8d9197'; g.font = `600 13px ${SANS}`; g.fillText('TAPE DECK', 214, 196);
  },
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
  weave(g, w, h) {
    g.fillStyle = '#6b5a3c'; g.fillRect(0, 0, w, h); const n = 32, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const over = (x + y) % 4 < 2, red = (Math.abs(x - n / 2) + Math.abs(y - n / 2)) % 10 < 2; const c = red ? [38, 104, 116] : [214, 197, 158], k = 0.82 + rnd() * 0.22; const gr = over ? g.createLinearGradient(0, y * s, 0, y * s + s) : g.createLinearGradient(x * s, 0, x * s + s, 0); const col = (m: number) => `rgb(${c.map((v) => Math.min(255, v * k * m) | 0).join()})`; gr.addColorStop(0, col(0.5)); gr.addColorStop(0.45, col(1.08)); gr.addColorStop(1, col(0.55)); g.fillStyle = gr; if (over) g.fillRect(x * s - 1, y * s + 1, s + 2, s - 2); else g.fillRect(x * s + 1, y * s - 1, s - 2, s + 2); }
  },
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
for (let i = 0; i < 6; i++) draw[`card${i}` as ArtKey] = (g, w, h, D) => {
  const m = D.method[i]; g.fillStyle = ['#f2ecdc', '#efe7d2', '#f4eee0'][i % 3]; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,110,150,.22)'; g.lineWidth = 1; for (let y = 66; y < h; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = '#23262b'; g.lineWidth = 4.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.save(); g.translate(w - 56, h - 62); icons[i](g); g.restore();
  g.fillStyle = '#d2502a'; g.font = `500 17px ${MONO}`; g.fillText(m.n, 18, 52); g.fillStyle = '#1c1f24'; g.font = `600 47px ${HAND}`; g.fillText(m.name, 46, 58); g.font = `600 25px ${HAND}`; wrap(g, m.title.toLowerCase(), 20, 98, w - 122, 26, 3);
};
const note = (bg: string, text: string, size: number) => (g: G, w: number, h: number) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, bg); gr.addColorStop(1, '#ffffff22'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#23262b'; g.font = `600 ${size}px ${HAND}`; g.textAlign = 'center'; const l = text.split('|'); l.forEach((t, i) => g.fillText(t, w / 2, h / 2 + 10 + (i - (l.length - 1) / 2) * size * 0.88)); g.textAlign = 'left'; };
draw.note0 = note('#e8c95c', 'click|me', 46); draw.note1 = note('#ff86c4', 'admin:|scope|first', 37);

export function paintArt(D: RoomData, size = ATLAS) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d')!; g.scale(size / ATLAS, size / ATLAS); g.fillStyle = '#d9d2c2'; g.fillRect(0, 0, ATLAS, ATLAS);
  for (const [k, fn] of Object.entries(draw)) { const [x, y, w, h] = ART[k as ArtKey]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn!(g, w, h, D); g.restore(); }
  return c;
}

// red: far rooftops, green: near rooftops, blue: windows that light up at night
export function paintTown() {
  const W = 1024, H = 640, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; seed = 11;
  const R = '#f00', N = '#0f0', win = (x: number, y: number, w: number, h: number) => { g.fillStyle = '#00f'; g.fillRect(x, y, w, h); };
  const tank = (x: number, y: number, col: string) => { g.fillStyle = col; g.fillRect(x, y - 22, 26, 17); g.beginPath(); g.ellipse(x + 13, y - 22, 13, 5, 0, 0, 7); g.fill(); g.fillRect(x + 3, y - 6, 3, 7); g.fillRect(x + 20, y - 6, 3, 7); };
  g.fillStyle = R; g.fillRect(0, 512, W, 128); for (let x = 0; x < W;) { const w = 40 + rnd() * 70, h = 24 + rnd() * 62; g.fillStyle = R; g.fillRect(x, 520 - h, w - (rnd() < 0.2 ? 10 : 0), h + 4); g.fillRect(x + 4, 520 - h - 6, 3, 7); if (rnd() < 0.35) tank(x + 8, 520 - h, R); if (rnd() < 0.7) win(x + 10 + rnd() * 14, 520 - h + 14, 5, 7); if (rnd() < 0.5) win(x + 28, 520 - h + 14, 5, 7); x += w; }
  // the mosque: a dome and one minaret
  g.fillStyle = R; const mx = 610; g.fillRect(mx - 70, 446, 150, 80); g.beginPath(); g.moveTo(mx - 42, 448); g.bezierCurveTo(mx - 62, 400, mx - 22, 386, mx, 352); g.bezierCurveTo(mx + 22, 386, mx + 62, 400, mx + 42, 448); g.fill(); g.fillRect(mx - 1.5, 330, 3, 26);
  g.fillRect(mx + 100, 270, 18, 250); g.fillRect(mx + 94, 336, 30, 7); g.fillRect(mx + 94, 268, 30, 7); g.beginPath(); g.moveTo(mx + 97, 268); g.quadraticCurveTo(mx + 97, 240, mx + 109, 222); g.quadraticCurveTo(mx + 121, 240, mx + 121, 268); g.fill(); g.fillRect(mx + 108, 204, 2.4, 22); win(mx + 106, 285, 6, 16); win(mx + 106, 350, 6, 10);
  // near side: parapets, a date palm, a pole and its wires
  g.fillStyle = N; g.fillRect(0, 566, 330, 80); g.fillRect(330, 584, 420, 60); g.fillRect(750, 552, 280, 90); for (let x = 6; x < 320; x += 22) g.fillRect(x, 552, 10, 16); g.fillRect(0, 548, 330, 6); tank(792, 553, N); g.fillRect(900, 508, 80, 50); win(922, 524, 14, 18); win(120, 590, 16, 20);
  g.lineCap = 'round'; g.strokeStyle = N; g.lineWidth = 9; g.beginPath(); g.moveTo(420, 640); g.quadraticCurveTo(432, 520, 424, 430); g.stroke(); for (let i = 0; i < 15; i++) { const a = -Math.PI * 1.08 + (i / 14) * Math.PI * 1.16, l = 62 + rnd() * 24; g.lineWidth = 4.5; g.beginPath(); g.moveTo(424, 430); g.quadraticCurveTo(424 + Math.cos(a) * l * 0.7, 430 + Math.sin(a) * l * 0.75 - 16, 424 + Math.cos(a) * l, 430 + Math.sin(a) * l * 0.5 + 24); g.stroke(); }
  g.fillStyle = N; g.fillRect(256, 392, 6, 170); g.fillRect(234, 404, 50, 4); g.lineWidth = 1.5; for (const y of [404, 412]) { g.beginPath(); g.moveTo(0, y - 24); g.quadraticCurveTo(130, y + 30, 259, y); g.quadraticCurveTo(620, y + 74, 1024, y - 40); g.stroke(); }
  return c;
}
