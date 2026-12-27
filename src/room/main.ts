// The page: loads the room, connects every object to something it does, and hands over to the computer when the
// visitor walks up to the monitor. Without WebGL the desktop still works on its own.
import { h, link, copy, store, calm, touch, wipe } from './ui';
import { sfx, sound, play, deck, level, onDeck, rain, TAPES, vol, mix } from './audio';
import { tape, onTime, dial, place } from './player';
import { pulse } from './pulse';
import { BALL, roll, kickFrom, type Roll } from './ball';
import { CASSETTES } from './tapes';
import { createOs, type Hooks, type Look as DeskLook, type Os } from './os/shell';
import { files } from './os/files';
import { createPocket } from './os/pocket';
import { APPS, HIDDEN, warm, type AppId } from './os/registry';
import { fill } from './os/docs';
import { MON, TUBE, PULL, DESK, NOTE } from './layout';
import { createSeat } from './seat';
import type { Engine, Pose, Sky, SkyChoice } from './engine';
import type { RoomData } from './types';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const D = JSON.parse($('room-data').textContent!) as RoomData;
const view = $<HTMLCanvasElement>('view'), tip = $('tip'), toastEl = $('toast'), hint = $('hint'), card = $('card'), screenEl = $('screen'), back = $('b-back'), quick = $<HTMLDialogElement>('quick'), load = $('load'), spots = $('spots'), foundEl = $('found');
const still = calm(), phone = Math.min(innerWidth, innerHeight) < 600, params = new URLSearchParams(location.search);
let E: Engine | null = null, mode: 'load' | 'room' | 'look' | 'fly' | 'desk' | 'hand' = 'load';

// ---------------------------------------------------------------- the monitor's own picture (what you see from across the room)
const scr = h('canvas', { width: '1024', height: '768' }), sg = scr.getContext('2d')!, wall = new Image(); let power = true; wall.onload = () => { drawScreen(); E?.screenDirty(); };
// a picture of the real desktop (npm run room:stills makes it), or black when it has been turned off
function drawScreen() { sg.fillStyle = '#05070c'; sg.fillRect(0, 0, 1024, 768); if (!power) return; if (face) sg.drawImage(face, 0, 0); else if (wall.complete && wall.naturalWidth) sg.drawImage(wall, 0, 0, 1024, 768); }
// the monitor shows the desktop as it is set: the usual one is a single picture, any other is put together from its background, the icons and the taskbar in its colour
let face: HTMLCanvasElement | null = null, faces = 0; const shots = new Map<string, Promise<HTMLImageElement>>(), shot = (src: string) => { let p = shots.get(src); if (!p) { p = new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); p.catch(() => shots.delete(src)); if (!src.startsWith('data:')) shots.set(src, p); } return p; };
async function looked(l: DeskLook, admin: boolean) {
  const me = ++faces, W = 1024, H = 768, own = l.wall.startsWith('file:') ? files.get(l.wall.slice(5))?.data : undefined, kind = own ? 'own' : l.wall.startsWith('file:') ? 'meadow' : l.wall, lawn = kind === 'meadow' || kind === 'night';
  if (kind === 'meadow' && l.scheme === 'blue' && !admin) { if (!wall.src) wall.src = '/room/screen.webp'; if (face) { face = null; drawScreen(); E?.screenDirty(); } return; }
  try {
    const cv = h('canvas', { width: String(W), height: String(H) }), g = cv.getContext('2d')!, cover = (i: HTMLImageElement) => { const k = Math.max(W / i.naturalWidth, H / i.naturalHeight); g.drawImage(i, (W - i.naturalWidth * k) / 2, (H - i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); };
    if (kind === 'meadow') cover(await shot('/room/screen.webp')); else if (kind === 'night') cover(await shot('/room/screen-night.webp')); else if (kind === 'dunes') cover(await shot('/room/dunes.webp')); else if (own) cover(await shot(own));
    else if (kind === 'azure') { const r = g.createRadialGradient(205, 0, 0, 205, 0, 1020); r.addColorStop(0, '#8fd0ff'); r.addColorStop(0.4, '#2f7fe6'); r.addColorStop(0.75, '#0d3da0'); r.addColorStop(1, '#06225e'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
    else if (kind === 'grid') { const r = g.createLinearGradient(0, 0, 300, H); r.addColorStop(0, '#1a57bd'); r.addColorStop(1, '#071f59'); g.fillStyle = r; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff16'; for (let i = 0; i < W; i += 24) { g.fillRect(i, 0, 1, H); if (i < H) g.fillRect(0, i, W, 1); } } else { g.fillStyle = '#3a6ea5'; g.fillRect(0, 0, W, H); }
    if (!lawn) g.drawImage(await shot('/room/screen-icons.webp'), 0, 0); if (admin && kind !== 'night') g.drawImage(await shot('/room/screen-admin.webp'), 0, 0); if (l.scheme !== 'blue') g.drawImage(await shot(`/room/screen-bar-${l.scheme}.webp`), 0, H - 30);
    if (me !== faces) return; face = cv;
  } catch { if (me !== faces) return; face = null; if (!wall.src) wall.src = '/room/screen.webp'; } drawScreen(); E?.screenDirty();
}
// what the desktop looks like at this moment, for the monitor in the room: the clouds where they are, and the windows that are open (as plain windows, nobody can read them from there)
async function keepFace() {
  const W = 1024, H = 768, cv = h('canvas', { width: String(W), height: String(H) }), g = cv.getContext('2d')!, l = os.look.get(), admin = os.user === 'Administrator', R = screenEl.getBoundingClientRect(), k = W / R.width, me = faces; if (!R.width || !os.wallNow?.(g, W, H)) return;
  const open = os.wins.filter((w) => !w.el.hidden && !w.el.classList.contains('min')).map((w) => { const r = w.el.getBoundingClientRect(); return { z: Number(w.el.style.zIndex) || 0, x: (r.left - R.left) * k, y: H - (R.bottom - r.top) * k, w: r.width * k, h: r.height * k, t: w.name, b: getComputedStyle(w.body).backgroundColor }; }).sort((a, b) => a.z - b.z);
  try { g.drawImage(await shot('/room/screen-icons.webp'), 0, 0); if (admin) g.drawImage(await shot('/room/screen-admin.webp'), 0, 0); if (l.scheme !== 'blue') g.drawImage(await shot(`/room/screen-bar-${l.scheme}.webp`), 0, H - 30); } catch { return; }
  for (const w of open) { if (!(w.w > 8 && w.h > 8)) continue; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(w.x + 3, w.y + 4, w.w, w.h); g.fillStyle = l.scheme === 'olive' ? '#8b9d5a' : l.scheme === 'silver' ? '#b5b5c9' : '#0a55e0'; g.beginPath(); g.roundRect(w.x, w.y, w.w, w.h, [7, 7, 0, 0]); g.fill(); g.fillStyle = /, 0\)$/.test(w.b) ? '#ece9d8' : w.b; g.fillRect(w.x + 4, w.y + 29, w.w - 8, w.h - 33); g.fillStyle = '#fff'; g.font = '700 13px Tahoma, "Meadow UI", sans-serif'; g.textBaseline = 'middle'; g.fillText(w.t, w.x + 26, w.y + 15, Math.max(10, w.w - 100)); g.fillStyle = '#e4573a'; g.fillRect(w.x + w.w - 26, w.y + 5, 20, 20); }
  if (me !== faces) return; face = cv; drawScreen(); E?.screenDirty();
}
// better than both: the desktop's own picture, and in front of it the clouds, the grass and the objects alive, on the same clock as the real ones (monitor.ts).
// Where a browser cannot do that, the pictures above stay
let alive: 'no' | 'yes' | 'never' = 'no', taking = false, minute = ''; const hhmm = () => new Date().toTimeString().slice(0, 5);
async function livePicture(): Promise<boolean> {
  if (!E || alive === 'never' || taking || !power || screenEl.id !== 'screen' || !os.ready?.()) return false; taking = true;
  try {
    const away1 = screenEl.hidden, R = screenEl.getBoundingClientRect(), r = E.screenRect(), roomy = !E.portrait() && innerWidth >= 700 && innerHeight >= 480; let w = Math.round(R.width), hh = Math.round(R.height); const css = screenEl.style.cssText, cls = screenEl.className;
    if (away1) { [w, hh] = roomy ? [Math.round(r.x + r.w) - Math.round(r.x), Math.round(r.y + r.h) - Math.round(r.y)] : [800, 600]; screenEl.classList.add('glass'); screenEl.classList.remove('filled'); screenEl.style.cssText = `left:0;top:0;width:${w}px;height:${hh}px;visibility:hidden`; screenEl.hidden = false; os.layout(); }
    const { snap } = await snapper, k = Math.min(2, devicePixelRatio || 1); let p, job; try { p = os.picture?.(); if (p) job = snap(screenEl, w, hh, k, true); } finally { if (away1) { screenEl.hidden = true; screenEl.style.cssText = css; screenEl.className = cls; } }
    if (!p || !job) return false; const s = await job; await E.monitor.set(p, s.front, s.back); alive = 'yes'; minute = hhmm(); return true;
  } catch (e) { console.info('the monitor keeps its still picture', e); alive = 'never'; E?.monitor.off(); return false; } finally { taking = false; }
}
const snapper = import('./os/snap'), idly = (f: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 200));
const lcd = h('canvas', { width: '256', height: '96' }), lg = lcd.getContext('2d')!;
const pkt = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' }).format(new Date());
// a real segment display: every digit is seven bars, and the bars that are off still show a little, as they do behind dark glass
const BARS = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
function digit(x: number, y: number, n: number) {
  const w = 38, t = 7.5, H2 = 32, bar = (px1: number, py1: number, len: number, up: boolean, on: boolean) => { lg.fillStyle = on ? '#86f0a6' : 'rgba(120,255,160,.075)'; lg.beginPath(); const q = t / 2, P = [[q, 0], [len - q, 0], [len, q], [len - q, t], [q, t], [0, q]]; P.forEach(([u, v], i) => { const X = px1 + (up ? v : u), Y = py1 + (up ? u : v); if (i) lg.lineTo(X, Y); else lg.moveTo(X, Y); }); lg.closePath(); lg.fill(); };
  const on = (i: number) => BARS[n][i] === '1', g = 1.2, L = H2 - g * 2; bar(x + t / 2 + g, y, w - t - g * 2, false, on(0)); bar(x, y + t / 2 + g, L, true, on(1)); bar(x + w - t, y + t / 2 + g, L, true, on(2)); bar(x + t / 2 + g, y + H2, w - t - g * 2, false, on(3)); bar(x, y + H2 + t / 2 + g, L, true, on(4)); bar(x + w - t, y + H2 + t / 2 + g, L, true, on(5)); bar(x + t / 2 + g, y + H2 * 2, w - t - g * 2, false, on(6));
}
let shown = ''; function drawClock(anew = false) {
  const T = pkt().replace(':', ''); if (T === shown && !anew) return; shown = T;
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.fillStyle = '#0a0b0d'; lg.fillRect(0, 0, 256, 96); lg.setTransform(1, 0, -0.07, 1, 7, 0); [24, 72, 134, 182].forEach((x, i) => digit(x, 8, Number(T[i]))); lg.fillStyle = '#86f0a6'; for (const y of [28, 54]) lg.fillRect(118, y, 7, 7);
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.textAlign = 'right'; lg.font = '500 12px "Lucida Console", "Meadow Mono", monospace'; lg.fillText('PKT', 248, 91); E?.clockDirty();
}

// ---------------------------------------------------------------- messages, cards
// flying off to something, and back to where the visitor stood: the starting view, or as close as he had come, turned the way he had turned
let turned: [number, number] = [0, 0]; const turnAway = () => { if (!E) return; if (E.atBase) turned = E.near ? E.panned : [0, 0]; E.unpan(); }, comeBack = (d: number) => { if (!E) return Promise.resolve(); E.panTo(turned); return E.fly(E.stand(), d); };
let tt = 0; const toast = (m: string) => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = window.setTimeout(() => toastEl.classList.remove('on'), Math.max(2600, m.length * 62)); };
let focusBack: HTMLElement | null = null, after: (() => void) | null = null;
function openCard(title: string, kids: (Node | string | null)[], pose?: Pose) {
  focusBack = document.activeElement as HTMLElement; mode = 'look'; document.body.dataset.mode = 'look'; card.replaceChildren(h('header.tbar', null, h('h2', null, title), h('div.bs', null, h('button.cls', { type: 'button', title: 'Close', 'aria-label': 'Close', onclick: closeCard }))), h('div.cb', null, ...kids.filter(Boolean) as Node[])); card.hidden = false; requestAnimationFrame(() => card.classList.add('on')); toastEl.classList.remove('on'); hideTip(); turnAway(); if (pose && E) void E.fly(aside(pose), 1.1); card.focus({ preventScroll: true }); sfx('paper');
}
let shutters: (() => void)[] = []; // put back when the card closes: a book, the 3D glasses
// a little more light on what is being looked at, until the card closes
const spot = (ids: string[], v = 0.3) => { E?.light(ids, v); shutters.push(() => E?.light(ids, 0)); };
function closeCard() { if (mode !== 'look') return; card.classList.remove('on'); shutters.forEach((f) => f()); shutters = []; setTimeout(() => { if (mode !== 'look') card.hidden = true; }, still ? 0 : 260); if (after) { const f = after; after = null; f(); return; } mode = 'room'; document.body.dataset.mode = 'room'; void comeBack(1.1); focusBack?.focus?.({ preventScroll: true }); }
// leave space for the card: to its left on a wide screen, above it on a phone
const aside = (q: Pose): Pose => { if (!E) return q; const d = Math.hypot(q.p[0] - q.l[0], q.p[1] - q.l[1], q.p[2] - q.l[2]), k = Math.tan((q.fov * Math.PI) / 360) * d; if (E.portrait()) { const f = 1.6, y = k * f * 0.5; return { p: [q.l[0] + (q.p[0] - q.l[0]) * f, q.l[1] + (q.p[1] - q.l[1]) * f - y, Math.min(2.5, q.l[2] + (q.p[2] - q.l[2]) * f)], l: [q.l[0], q.l[1] - y, q.l[2]], fov: q.fov }; } const s = innerWidth > 900 ? k * 0.42 : k * 0.3, dx = q.l[0] - q.p[0], dz = q.l[2] - q.p[2], n = Math.hypot(dx, dz) || 1, X = dx / n, Z = dz / n; /* to the right of where it looks, and a step back */ return { p: [q.p[0] - Z * s - X * 0.12, q.p[1], q.p[2] + X * s - Z * 0.12], l: [q.l[0] - Z * s, q.l[1], q.l[2] + X * s], fov: q.fov }; };
const P = (...k: (string | Node)[]) => h('p', null, k), row = (...k: Node[]) => h('p.row', null, k), btn = (t: string, f: () => void, cls = 'cta line') => h('button', { type: 'button', class: cls, onclick: f }, t), a = (t: string, u: string, main = false) => link(t, u, main ? 'cta' : 'cta line');
const pdf = (t: string, u: string) => h('a.cta.line', { href: u, target: '_blank', rel: 'noopener' }, t);
const certCard = (i: number) => { const c = D.certs[i]; return h('div.cert', null, h('h3', null, c.title), P(`${c.result} · ${c.issuer} · ${c.when}`), c.detail ? h('p.dim', null, c.detail) : null, h('p.row', null, (c.files ?? []).map(([l, u]) => pdf(l + ' (PDF)', u)), c.verify ? a('Verify ↗', c.verify) : null, c.copyId ? btn('Copy ID', () => void copy(c.copyId!).then((ok) => toast(ok ? 'ID copied. Paste it on the verify page.' : c.copyId!))) : null)); };

// ---------------------------------------------------------------- every object: its name, and what happens
interface Thing { name: string; tip?: () => string; run: () => void; parts?: string[]; quiet?: boolean }
let napT = 0, bags = 0, quacks = 0, sips = 0, naps = 0, kicks = 0, rings = 0, flicks = 0, fresh = store.get('set-fresh') === '1'; const CABINET: Pose = { p: [0.8, 1.0, 0.28], l: [1.4, 0.3, -0.76], fov: 47 }, LEFT: Pose = { p: [-0.72, 1.14, -0.06], l: [-0.72, 0.6, phone ? -0.36 : -0.46], fov: phone ? 60 : 34 }, RIGHT: Pose = { p: [0.58, 1.14, -0.06], l: [0.58, 0.6, phone ? -0.36 : -0.46], fov: phone ? 60 : 34 }; const skies: SkyChoice[] = ['dusk', 'night', 'day', 'auto'];
// a thing that rocks stands on one edge, so it is lifted by as much as the other edge would sink. What hangs on a wall turns about its nail
const slid = (id: string) => (pulled.has('ldrawer') && WITH.ldrawer.includes(id)) || (pulled.has('rdrawer') && WITH.rdrawer.includes(id)) ? PULL.desk : pulled.has(id) ? PULL.cabinet : [0, 0, 0];
const wig = (ids: string | string[], amt = 0.05) => { for (const id of [ids].flat()) E?.act(id, 0.55, (m, k, r) => { const a = Math.sin(k * 22) * amt * (1 - k), bb = (m.geometry.boundingBox ?? (m.geometry.computeBoundingBox(), m.geometry.boundingBox))!, o1 = slid(id); m.rotation.z = a; m.position.set(r.x + o1[0], r.y + (bb.min.y > -0.001 ? Math.abs(Math.sin(a)) * Math.max(-bb.min.x, bb.max.x) : 0), r.z + o1[2]); }); }, hop = (ids: string | string[], y = 0.03) => E?.act(ids, 0.5, (m, k, r) => { m.position.y = r.y + Math.abs(Math.sin(k * Math.PI * 2)) * y * (1 - k); });
// the sky outside follows the real time in Pakistan until the visitor picks another one; 'auto' goes back to it
let skyPick: SkyChoice = 'auto', realSky: ((d?: Date) => Sky) | null = null; const nowSky = () => (skyPick === 'auto' ? realSky?.() ?? 'dusk' : skyPick);
const away = () => mode === 'desk' || mode === 'hand', wakeRoom = () => { if (away() && E) { E.resume(); clearTimeout(napT); napT = window.setTimeout(() => { if (away()) E?.pause(); }, 2600); } };
const setSky = (s: SkyChoice, keep = true) => { skyPick = s; if (keep) store.set('sky', s === 'auto' ? '' : s); const now = nowSky(); E?.setSky(now); wakeRoom(); document.documentElement.dataset.sky = now; };
setInterval(() => { if (E && skyPick === 'auto' && nowSky() !== E.sky) setSky('auto', false); }, 60000);
// rain: now and then by itself, or as the visitor wants it. Quiet: the whole room turned down
type RainChoice = 'some' | 'on' | 'off'; const rainPick = () => (store.get('rain') as RainChoice | null) || 'some', luck = Math.random() < 0.28;
const setRain = (r: RainChoice, keep = true) => { if (keep) store.set('rain', r === 'some' ? '' : r); const on = r === 'on' || (r === 'some' && luck); E?.setRain(on); rain(on && !!E); wakeRoom(); };
const setQuiet = (on: boolean) => { store.set('quiet', on ? '1' : ''); E?.setQuiet(on); document.body.classList.toggle('quiet', on); wakeRoom(); };
// the string lights can change colour, but only the Administrator's Room Remote offers it
const TINTS: Record<string, [number, number, number]> = { warm: [1, 0.56, 0.22], ice: [0.35, 0.72, 1.1], rose: [1.1, 0.3, 0.55], lime: [0.4, 1, 0.3], violet: [0.68, 0.36, 1.2] }; let partyT = 0;
const tint = (c: string) => { clearInterval(partyT); if (c === 'party' && !still) { const L = Object.values(TINTS); let i = 0; partyT = window.setInterval(() => { if (mode !== 'desk' && !document.hidden) E?.stripTint(L[i++ % L.length]); }, 520); } E?.stripTint(TINTS[c] ?? TINTS.warm); };
const sitText = () => (phone ? 'Pick up the handheld' : power ? 'Use the computer' : 'Turn on the computer');
// the string lights are off while somebody sits at the desk and come on when he gets up, unless he has used the switch himself
let strings: boolean | null = null; const setStrings = (on: boolean) => { strings = on; E?.setStrip(on); };
const lampSwitch = () => { if (!E) return; E.setLamp(!E.lamp); sfx('lamp'); };
const RADIO = ['radio', 'needle', 'cone0', 'cone1', 'key0', 'key1', 'key2', 'key3', 'key4'], BAG = ['A laptop, a charger, and a cable for a phone nobody has any more.', 'Three pens. One of them works.', 'A notebook with one rule on the first page: ask before you touch it.'];
const things: Record<string, Thing> = {
  computer: { name: 'Computer', tip: () => (power ? 'Use the computer' : 'Turn it on'), run: () => void enter(undefined, undefined, true) },
  books: { name: 'Writeups shelf', tip: () => 'One book per writeup', run: () => openCard(`${D.writeups.length} writeups`, [P('Every book is a box I broke into, legally, and wrote up from first scan to fix. The colour and the gold marks are the difficulty, the letters at the foot say where the box is from. Take one off the shelf.'), h('ul.mini', null, D.writeups.slice(0, 6).map((w, i) => h('li', null, h('button', { type: 'button', onclick: () => showBook(i) }, h('b', null, w.title), h('span', null, `${w.platform} · ${w.level}`))))), row(btn('Browse them all', () => void enter('writeups'), 'cta'), btn('Surprise me', () => showBook(Math.floor(Math.random() * D.writeups.length))))], { p: [1.3, 1.62, 0.35], l: [1.33, 1.6, -1.25], fov: 42 }) },
  board: { name: 'Attack path board', run: () => { if (!E?.strip) spot(['board'], 0.3); openCard('How I test', [h('ol.steps', null, D.method.map((m) => h('li', null, h('b', null, m.name), h('span', null, m.title + '.')))), row(btn('Read each step', () => void enter('help', 'method'), 'cta'), pdf('Sample report', D.report))], { p: [-0.02, 1.8, 0.25], l: [-0.05, 1.82, -1.3], fov: 40 }); } },
  cert: { name: 'Certificate', run: () => openCard('On paper', [certCard(0), h('p.row', null, btn('All certificates', () => void enter('certs')))], { p: [-0.95, 1.79, -0.42], l: [-0.985, 1.79, -1.3], fov: 40 }) },
  trophy: { name: 'Trophy', run: () => { hop('trophy', 0.05); sfx('win'); const i = D.certs.findIndex((c) => /1st/.test(c.result)); if (i >= 0) openCard('First place', [certCard(i)], { p: [0.87, 2.05, -0.35], l: [0.92, 2.03, -1.25], fov: 40 }); } },
  resume: { name: 'Résumé', run: () => openCard('Résumé', [P(D.statement), row(h('a.cta', { href: D.resume, download: '' }, 'Download PDF'), btn('Read it on the computer', () => void enter('resume')))], { p: [-0.6, 1.4, -0.22], l: [-0.64, 0.76, -0.68], fov: 40 }) },
  report: { name: 'Sample report', run: () => openCard('Sample report', [P('A full penetration test report for a made-up company. The main part is written for people who do not read code, and the appendix has the evidence for people who do.'), row(pdf('Report (PDF)', D.report), pdf('Technical appendix (PDF)', D.appendix))], { p: [-0.9, 1.35, -0.2], l: [-0.93, 0.76, -0.65], fov: 40 }) },
  phone: { name: 'Telephone', run: () => { sfx('ring'); wig('phone', 0.06); openCard('Say hello', [h('dl', null, D.facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])), row(h('a.cta', { href: `mailto:${D.email}` }, 'Email'), btn('Copy address', () => void copy(D.email).then((ok) => toast(ok ? 'Email address copied.' : D.email))), a('LinkedIn ↗', D.linkedin))], { p: [0.72, 1.2, -0.12], l: [0.8, 0.82, -0.98], fov: 40 }); } },
  rig: { name: 'AI rig', run: () => openCard('Local models, tested', [P('The machine that runs my open models. Everything stays on this card, and every model has to pass a test before I trust it with work.'), h('ul.mini', null, D.ai.drivers.map((d) => h('li', null, h('b', null, d.name), h('span', null, d.outcome)))), row(btn('See the test results', () => void enter('bench'), 'cta'), h('a', { href: '/ai/' }, 'The AI page'))], { p: [0.62, 1.02, -0.2], l: [1.4, 0.79, -1.05], fov: 42 }) },
  lamp: { name: 'Desk lamp', tip: () => (E?.lamp ? 'Lamp off' : 'Lamp on'), run: lampSwitch },
  switch: { name: 'String lights', parts: ['switch', 'string'], tip: () => (E?.strip ? 'String lights off' : 'String lights on'), run: () => { setStrings(!E?.strip); sfx('lamp'); } },
  window: { name: 'Window', parts: ['window', 'curtain'], tip: () => ({ dusk: 'Make it night', night: 'Make it day', day: skyPick === 'auto' ? 'Make it sunset' : 'Back to the real time' })[E?.sky ?? 'dusk'], run: () => { const at = E!.sky, n: SkyChoice = at === 'dusk' ? 'night' : at === 'night' ? 'day' : skyPick === 'auto' ? 'dusk' : 'auto'; setSky(n); toast(n === 'auto' ? `Back to the real sky. It is ${pkt()} in Pakistan.` : { dusk: 'Sunset over the rooftops. Someone is still flying a kite.', night: 'Night. The best hours for a quiet scan.', day: 'Morning. The report is due today.' }[n]); } },
  radio: { name: 'Cassette player', parts: RADIO, tip: () => 'Go to the player', run: () => { if (browsing) pressKey(1); else openBox(); } }, // from across the room it only comes closer. It plays, stops and gives the tape back from there
  clock: { name: 'Clock', run: () => { const there = pkt(), here = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); toast(there === here ? `${there}. We are in the same time zone.` : `It is ${there} in Pakistan and ${here} where you are.`); } },
  chai: { name: 'Chai', run: () => { hop('chai', 0.025); toast(['Doodh patti, no sugar.', 'Still hot.', 'That was the good part of the cup.', 'Third cup. The scan is still running.', 'You have finished it. Someone will make more.'][Math.min(sips++, 4)]); } },
  duck: { name: 'Rubber duck', run: () => { sfx('quack'); E?.act('duck', 0.5, (m, k) => { const s = Math.sin(k * Math.PI * 3) * 0.22 * (1 - k); m.scale.set(1 + s, 1 - s, 1 + s); }); toast(++quacks > 4 ? 'It has heard enough about that one bug.' : ['One quack. That was enough.', 'Explain the bug to it, out loud.', 'It says to check the input validation.', 'Not the USB kind.'][quacks - 1]); } },
  padlock: { name: 'Padlock and picks', tip: () => 'Pick it', run: () => void enter('lock') },
  bin: { name: 'Waste bin', run: () => { wig('bin', 0.05); sfx('paper'); void enter('bin'); } },
  poster: { name: 'Poster', run: () => { wig('poster', 0.015); toast('The whole job, in three words.'); } },
  games: { name: 'Game pages', parts: ['game1', 'game2', 'game3'], tip: () => 'Old favourites', run: () => { spot(['game1', 'game2', 'game3'], 0.3); openCard('Old favourites', [P('Tekken 3, Vice City and Project I.G.I., from the years when the computer was for games.'), h('p.dim', null, 'Drawn for this room. The advice on them is about pentesting.')], phone ? { p: [0.3, 1.5, -0.52], l: [2.15, 1.55, -0.54], fov: 56 } : { p: [0.52, 1.6, -0.52], l: [2.15, 1.59, -0.545], fov: 42 }); } },
  stitch: { name: 'Cross-stitch', run: () => { wig('stitch', 0.04); toast('Home sweet localhost. Took longer than the site.'); } },
  drawer: { name: 'Old files drawer', tip: () => (pulled.has('drawer') ? 'Close the drawer' : 'Open the drawer'), run: () => { if (!pull('drawer')) return; spot(['cabinet', 'lower'], 0.3); openCard('Old files', [P('The previous version of this site lives in here. Nobody asked for it back, but it still runs.'), row(h('a.cta', { href: '/old/' }, 'Open the old site'))], CABINET); } },
  lower: { name: 'Locked drawer', tip: () => (pulled.has('lower') ? 'Close the drawer' : unlocked() ? 'Open the drawer' : 'Try the drawer'), run: () => { if (unlocked()) { if (pull('lower')) glasses(); return; } wig('lower', 0.004); sfx('error'); spot(['cabinet', 'lower', 'drawer'], 0.34); openCard('Locked', [P('Something in this room is configured properly after all.'), P('The lock has the same kind of pins as the padlock on the desk, next to the three picks. Open that one, and this drawer is no trouble.'), row(btn('Try the padlock', () => void enter('lock'), 'cta'))], CABINET); } },
  ldrawer: { name: 'Left desk drawer', tip: () => (pulled.has('ldrawer') ? 'Close the drawer' : 'Open the drawer'), run: () => { if (pull('ldrawer')) openCard('Left drawer', [P('A backup, and a backup of the backup. Pencils, two batteries, a tape without a case, and a headband from another life.'), h('p.dim', null, `Everything in here can be picked up. ${touch() ? 'Tap' : 'Click'} a thing in the drawer.`)], LEFT); } },
  rdrawer: { name: 'Right desk drawer', tip: () => (pulled.has('rdrawer') ? 'Close the drawer' : 'Open the drawer'), run: () => { if (pull('rdrawer')) openCard('Right drawer', [P('A torch, keys, rubber bands, a memory stick nobody claims, and the green notebook.'), h('p.dim', null, `Everything in here can be picked up. ${touch() ? 'Tap' : 'Click'} a thing in the drawer.`)], RIGHT); } },
  floppies: { name: 'Floppy disks', tip: () => 'See what is on them', run: () => { hop('floppies', 0.02); sfx('floppy'); openCard('Two floppy disks', [P('One says "backup (works?)". The other says "backup of the backup".'), row(btn('Put the first one in', () => void enter('notepad', '#backup'), 'cta'), btn('Close', closeCard))], LEFT); } },
  pencils: { name: 'Pencils', tip: () => 'Draw something', run: () => { hop('pencils', 0.02); sfx('drop'); void enter('paint'); } },
  batteries: { name: 'Batteries', tip: () => (fresh ? 'The old ones' : 'Put them in the torch'), run: () => { sfx('pin'); if (fresh) { wig('batteries', 0.1); toast('These came out of the torch. They are finished.'); return; } fresh = true; store.set('set-fresh', '1'); E?.act('batteries', 0.9, (m, k, r) => { const o1 = pulled.has('ldrawer') ? PULL.desk[2] : 0; m.position.set(r.x, r.y + Math.sin(k * Math.PI) * 0.12, r.z + o1); }); if (E?.torchOn) E.torch(true, false); toast(E?.torchOn ? 'New batteries. Much better.' : 'New batteries in the torch. It is in the other drawer.'); } },
  torch: { name: 'Torch', tip: () => (E?.torchOn ? 'Switch the torch off' : 'Take the torch'), run: () => torch(!E?.torchOn) },
  keys: { name: 'Keys', run: () => { sfx('keys'); wig('keys', 0.16); toast(['Front door, bicycle, and one nobody can explain.', 'None of them fits the lower drawer of the cabinet. That one takes picks.', 'Counted. Still three.'][rings++ % 3]); } },
  stick: { name: 'Memory stick', tip: () => 'Look at it', run: () => { hop('stick', 0.02); sfx('click'); openCard('A memory stick', [P('No name on it, and nobody remembers buying it. It lay on the stairs one morning.'), row(btn('Leave it in the drawer', () => { closeCard(); toast('Good. That is how the story ends well.'); }, 'cta'), btn('Plug it in anyway', () => void enter('notepad', '#stick')))], RIGHT); } },
  bands: { name: 'Rubber bands', tip: () => 'Flick one', run: () => { sfx('snap'); E?.act('bands', 0.9, (m, k, r) => { const o1 = pulled.has('rdrawer') ? PULL.desk[2] : 0, a = 4 * k * (1 - k); m.position.set(r.x - 0.1 * a, r.y + 0.34 * a, r.z + o1 + 0.05 * a); m.rotation.y = k * Math.PI * 4; if (k >= 1) m.rotation.y = 0; }); toast(['Missed the bin.', 'Closer.', 'The duck saw that.'][flicks++ % 3]); } },
  notebook: { name: 'Notebook', tip: () => (pulled.has('rdrawer') ? 'Read the notebook' : ''), run: () => { if (!pulled.has('rdrawer')) pull('rdrawer'); found('notebook'); const L = D.writeups.filter((w) => w.steps).sort(() => Math.random() - 0.5).slice(0, 5); openCard('Things that worked', [P('One line for each box, the way in, from the writeups. Five of them at a time:'), h('ul.notes', null, L.map((w) => h('li', null, h('button', { type: 'button', onclick: () => showBook(D.writeups.indexOf(w)) }, w.title), h('span', null, w.steps!.join(', then ').replace(/, then ([^,]*)$/, ', then $1') + '.')))), row(btn('Another page', () => things.notebook.run()), btn('Close', closeCard))], { p: [0.6, 1.05, -0.2], l: [0.57, 0.62, -0.42], fov: 38 }); } },
  tape4: { name: 'Tape without a case', tip: () => (pulled.has('ldrawer') ? `Play "${CASSETTES[4].label}"` : ''), run: () => { if (!pulled.has('ldrawer')) pull('ldrawer'); found('tape4'); putTape(4); } },
  tapebox: { name: 'Box of tapes', parts: ['tapebox', 'tape0', 'tape1', 'tape2', 'tape3'], tip: () => 'Look through the tapes', run: () => openBox() },
  printer: { name: 'Printer', parts: ['printer', 'sheet', 'stand'], tip: () => 'Print something', run: () => printer() },
  now: { name: 'Whiteboard', tip: () => 'What is going on now', run: () => { spot(['now'], 0.3); const w = D.writeups[0], live = D.now.filter((x) => !x.until || Date.parse(x.until) > Date.now()); openCard('Now', [...live.map((x) => P(h('b', null, x.title), x.until ? `, until ${new Date(x.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}.` : '.')), w ? P('Newest writeup: ', h('b', null, w.title), `, ${w.platform}, ${w.level.toLowerCase()}, ${w.date}.`) : null, D.latest ? P('Last worked on: ', h('b', null, D.latest.name), '.') : null, h('p.dim', null, 'This board fills itself from the site, so it cannot forget to be updated.'), row(w ? btn('Take the writeup', () => showBook(0), 'cta') : h('span'), ...(D.latest ? [btn('Open the project', () => void enter('project', D.latest!.slug))] : []))], { p: [1.02, 1.5, 0.6], l: [2.15, 1.5, 0.62], fov: 42 }); } },
  ball: { name: 'Football', tip: () => (rolling ? '' : 'Kick it'), run: () => { hideTip(); kick(); } },
  scarf: { name: 'Red scarf', tip: () => 'Whose is this?', run: () => { wig('scarf', 0.02); toast('Red, worn thin, never washed. She will want it back.'); } },
  fighter: { name: 'Small fighter', tip: () => 'Round three', run: () => { sfx('kick'); E?.act('fighter', 0.8, (m, k) => { m.rotation.y = k >= 1 ? 0 : Math.PI * 2 * (1 - (1 - k) ** 3); }); toast('Won in the last second. The other one asked for a rematch.'); } },
  car: { name: 'Toy car', tip: () => 'Take it for a drive', run: () => { sfx('drawer'); E?.act('car', 1.3, (m, k, r) => { const d = Math.sin(k * Math.PI) * 0.05; m.position.x = r.x + Math.cos(0.24) * d; m.position.z = r.z - Math.sin(0.24) * d; }); toast('No stars, no scratches. Parked where nobody gets a ticket.'); } },
  soldier: { name: 'Plastic soldier', tip: () => 'He is looking at something', run: () => { hop('soldier', 0.012); toast('Been up there since 2000. Still says he is going in.'); } },
  headband: { name: 'Headband', tip: () => 'Look at the plate', run: () => { hop('headband', 0.02); toast('Everybody gets one when they pass the exam. This village has a prompt instead of a leaf.'); } },
  helm: { name: 'Great helm', tip: () => 'Look at the helmet', run: () => { E?.act('helm', 1.4, (m, k) => { m.rotation.y = Math.sin(k * Math.PI * 2) * 0.45 * (1 - k); }); sfx('drop'); openCard('Great helm', [P('Good protection, terrible view. Whoever wore one of these could stop a sword and still walk into a door, which is also how most firewalls work.'), P('There is a version of this site for people in armour: only text, no 3D, readable through a slit.'), row(h('a.cta', { href: '/minimal/' }, 'The plain version'))], { p: [1.12, 2.08, -0.42], l: [1.2, 2.06, -1.25], fov: 36 }); } },
  dimmer: { name: 'Dimmer', tip: () => (E?.quiet ? 'Turn the room back up' : 'Quiet mode'), run: () => { if (!E) return; const on = !E.quiet; setQuiet(on); sfx('lamp'); E.act('dimmer', 0.4, (m, k) => { m.rotation.z = 0; void k; }); toast(on ? 'Quiet. Everything is turned down, and nobody is asking you to click anything.' : 'Back to normal.'); } },
  pda: { name: 'Handheld', tip: () => 'Pick it up', run: () => { sfx('click'); void pickUp(); } },
  router: { name: 'Router', run: () => { wig('router', 0.03); toast('Guest network, own VLAN, no default password.'); } },
  bag: { name: 'Backpack', tip: () => 'Look in the bag', run: () => { hop('bag', 0.02); sfx('paper'); toast(BAG[bags++ % BAG.length]); } },
  chair: { name: 'Chair', tip: () => 'Give it a turn', run: () => { E?.act(['chair', 'bag'], 2.2, (m, k) => { m.rotation.y = Math.PI * 2 * (1 - (1 - k) ** 3); if (k >= 1) m.rotation.y = 0; }); toast('Most bugs are found on the second turn.'); } },
  cheats: { name: 'Folded note', tip: () => 'Pull it out', run: () => cheats() },
  keyboard: { name: 'Keyboard', run: () => { hop('keyboard', 0.012); for (let i = 0; i < 7; i++) setTimeout(() => sfx('key'), i * 70 + Math.random() * 40); toast('Escape is the green one. Always know your way out.'); } },
  mouse: { name: 'Mouse', run: () => { E?.act('mouse', 0.6, (m, k, r) => { m.position.x = r.x + Math.sin(k * 12) * 0.018 * (1 - k); }); sfx('click'); toast('It has a ball inside. Be gentle.'); } },
  note0: { name: 'Yellow note', tip: () => 'It says click me', run: () => void readNote('note0') }, note1: { name: 'Pink note', tip: () => 'Read the note', run: () => void readNote('note1') },
  plant: { name: 'Plant', run: () => { wig('plant', 0.05); toast('Watered on patch days, so about once a month.'); } }, cactus: { name: 'Cactus', run: () => { wig('cactus', 0.06); toast('Hardened by default.'); } },
  bed: { name: 'Bed', parts: ['bed', 'cushion'], run: () => { sfx('paper'); E?.act('cushion', 0.6, (m, k, r) => { m.position.y = r.y + Math.sin(k * Math.PI) * 0.07; m.rotation.z = Math.sin(k * Math.PI) * 0.25; }); toast(['Made this morning. That puts it ahead of the desk.', 'The cushion is load-bearing.', 'Most good ideas turn up here, about ten minutes after the light goes out.'][naps++ % 3]); } }, paper: { name: 'Crumpled paper', tip: () => (E?.paper.inBin ? 'Crumpled paper' : 'Hold it to pick it up'), run: () => { sfx('paper'); if (E?.paper.inBin) { toast('It is in the bin, and it can stay there.'); return; } E?.paper.hop(); toast(`A first draft. It said "critical" eleven times. Hold it to pick it up, let go to throw.`); } }, rug: { name: 'Rug', quiet: true, run: () => toast('Nothing under it. Good that you checked.') },
};
// the ball: kicked any way, it bounces off what it meets and stays where it stops (ball.ts works out the whole way beforehand)
let rolling = false, ballAt: { x: number; z: number; q: number[] } | null = null;
function playBall(p: Roll) {
  rolling = true; let next = 0; E!.act('ball', Math.max(0.05, p.time), (m, k) => {
    const f = k * (p.n - 1), i = Math.min(p.n - 2, Math.floor(f)), t = f - i, A = i * 3, B = i * 4, mix = (a: Float32Array, n: number, w: number) => a[n] + (a[n + w] - a[n]) * t; m.position.set(mix(p.pos, A, 3), mix(p.pos, A + 1, 3), mix(p.pos, A + 2, 3));
    const s = [0, 1, 2, 3].reduce((q, n) => q + p.turn[B + n] * p.turn[B + 4 + n], 0) < 0 ? -1 : 1; m.quaternion.set(...([0, 1, 2, 3].map((n) => p.turn[B + n] * (1 - t) + s * p.turn[B + 4 + n] * t) as [number, number, number, number])).normalize();
    while (next < p.hits.length && p.hits[next].t <= k * p.time) { if (p.hits[next].v > 0.25 && k < 1) sfx('bump'); next++; }
    if (k >= 1) { ballAt = { x: p.end[0], z: p.end[1], q: [...p.turn.slice(-4)] }; rolling = false; const w = waiting; waiting = null; w?.(); }
  });
}
let waiting = null as (() => void) | null; const ballHere = () => ballAt ?? { x: BALL.home[0], z: BALL.home[1], q: [0, 0, 0, 1] }, cabinetOut = () => pulled.has('drawer') || pulled.has('lower');
function kick() {
  if (rolling || !E) return; sfx('kick'); const b = ballHere(); playBall(kickFrom(b.x, b.z, cabinetOut(), b.q, phone));
  toast(['Good first touch.', 'Two in a row.', 'The neighbours downstairs have started counting too.', 'Hat-trick.', 'Full time. Extra time is at the desk.'][Math.min(kicks++, 4)]);
}
// a cabinet drawer that slides out pushes the ball away instead of going through it
function clearBall() { const b = ballHere(); if (!E || Math.abs(b.x - 1.41) > 0.36 || b.z > -0.34) return; playBall(roll(b.x, b.z, b.x > 1.41 ? 0.2 : -0.3, 1.35, 'opening', b.q)); }
// the torch: out of the drawer, into the visitor's hand. It shines where the mouse points until it is put back
const torchEl = h('button.cta', { type: 'button', id: 'b-torch', hidden: true, onclick: () => torch(false) }, h('span', null, 'Put the torch back'), h('kbd', null, 'Esc')); document.body.append(torchEl);
function torch(on: boolean) { if (!E || E.torchOn === on) return; sfx('lamp'); E.torch(on, !fresh); const m = E.meshes.get('torch'); if (m) m.visible = !on; torchEl.hidden = !on; if (on) { if (mode === 'look') closeCard(); if (px || py) E.aimTorch((px / innerWidth) * 2 - 1, (py / innerHeight) * 2 - 1); toast((fresh ? 'Point it anywhere. It is best with the lamp and the string lights off.' : 'It works, but only just. There are two batteries in the other drawer.') + (touch() ? ' The green button puts it back.' : ' Esc or the green button puts it back.')); } else if (mode === 'room') toast('Back in the drawer.'); }
const owner = new Map<string, string>(); for (const [id, t] of Object.entries(things)) for (const p of t.parts ?? [id]) owner.set(p, id); owner.set('shelf', 'books'); owner.set('cabinet', 'lower');

// ---------------------------------------------------------------- drawers. Each one slides out with what lies in it, and stays open until it is closed
const pulled = new Set<string>(), unlocked = () => Number(store.get('lock') ?? 0) > 0 || store.get('lock') === '0'; const WITH: Record<string, string[]> = { ldrawer: ['ldrawer', 'tape4', 'floppies', 'pencils', 'batteries', 'headband'], rdrawer: ['rdrawer', 'notebook', 'torch', 'keys', 'stick', 'bands'], drawer: ['drawer'], lower: ['lower'] };
function pull(id: 'ldrawer' | 'rdrawer' | 'drawer' | 'lower') {
  if (rolling && (id === 'drawer' || id === 'lower')) { waiting ??= () => { things[id].run(); }; return false; }
  const on = !pulled.has(id), v = id === 'ldrawer' || id === 'rdrawer' ? PULL.desk : PULL.cabinet; if (on) pulled.add(id); else pulled.delete(id); if (on && (id === 'drawer' || id === 'lower')) clearBall(); sfx('drawer'); E?.light(WITH[id], on ? (id === 'drawer' ? 0.28 : 0.62) : 0);
  E?.act(WITH[id], 0.7, (m, k, r) => { const e = on ? 1 - (1 - k) ** 3 : (1 - k) ** 3; m.position.set(r.x + v[0] * e, r.y, r.z + v[2] * e); });
  return on;
}
// ---------------------------------------------------------------- a book in the hand: the short version of a writeup
function showBook(i: number) {
  const w = D.writeups[i]; if (!w) return; found('books'); E?.showBook(i); const n = D.writeups.length; if (mode !== 'look') shutters = []; else { shutters.forEach((f) => { if (f !== putBack) f(); }); } shutters = [putBack];
  openCard(w.title, [h('p.meta', null, h('span', null, w.platform), h('span.lv', { style: `--tone:${w.tone}` }, w.level), h('span', null, w.date)), P(w.summary), w.steps ? h('div.way', null, h('h3', null, 'The way in'), h('ol', null, w.steps.map((t) => h('li', null, t)))) : null, w.tools.length ? h('p.chips', null, w.tools.map((t) => h('span', null, t))) : null, w.lesson ? h('blockquote', null, w.lesson) : null,
    row(btn('Read the whole writeup', () => void enter('reader', 'writeups/' + w.slug), 'cta'), btn('Back', () => things.books.run())), h('p.turn', null, btn('‹ Previous', () => showBook((i - 1 + n) % n)), h('span', null, `Book ${i + 1} of ${n}`), btn('Next ›', () => showBook((i + 1) % n)))], { p: [1.2, 1.63, 0.2], l: [1.2, 1.615, -0.62], fov: 40 });
}
const putBack = () => E?.hideBook();
// ---------------------------------------------------------------- the cassette window by the radio
// putting the window away only makes it small: the song goes on, in the room, at the computer and on the handheld
const deckEl = h('section', { id: 'deck', class: 'off', 'aria-label': 'Cassette player' }), dT = h('b'), dS = h('span'), dN = h('p.dim', { role: 'status' }), dC = h('div.songs'), dB = h('div.bar', { 'aria-hidden': 'true' }, h('i')), dK = h('div.k7', null, h('b'), h('span', null, h('i'), h('i'))), mT = h('span'); document.body.append(deckEl); tape.mount(dC);
type Look = 'off' | 'full' | 'small'; let deckIs: Look = 'off'; const setDeck = (k: Look) => { deckIs = k; for (const c of ['off', 'full', 'small']) deckEl.classList.toggle(c, c === k); if (k !== 'full') deckEl.style.cssText = ''; document.body.classList.toggle('tape', k === 'full'); };
const deckPlays = () => (tape.n < 0 ? deck.on : tape.on), playPause = () => { if (tape.n < 0) play(!deck.on); else tape.toggle(); }, step = (d: number) => (tape.n < 0 ? play(true, deck.tape + d) : tape.go(d));
const key = (label: string, d: string, run: () => void) => h('button', { type: 'button', title: label, 'aria-label': label, onclick: run, html: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>` }), PLAY = 'M4 2.5v11L13.5 8z', PAUSE = 'M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z', NEXT = 'M11 2.5h2v11h-2zM2.5 2.5v11l8-5.5z', CROSS = 'M4.1 2.7 8 6.6l3.9-3.9 1.4 1.4L9.4 8l3.9 3.9-1.4 1.4L8 9.4l-3.9 3.9-1.4-1.4L6.6 8 2.7 4.1z', LOUD = 'M1.5 5.5h3L8.5 2v12l-4-3.5h-3zM10.4 5.2a4 4 0 0 1 0 5.6l1 1a5.4 5.4 0 0 0 0-7.6z', MUTE = 'M1.5 5.5h3L8.5 2v12l-4-3.5h-3zM10.2 6.2l1-1 1.6 1.7 1.6-1.7 1 1-1.7 1.8 1.7 1.8-1 1-1.6-1.7-1.6 1.7-1-1 1.7-1.8z', dP = key('Pause', PAUSE, playPause), mP = key('Pause', PAUSE, playPause);
// the volume is the one of the computer, so it is the same everywhere in the room
let before = 0.55; const vI = h('input', { type: 'range', min: '0', max: '100', 'aria-label': 'Volume', oninput: () => vol.set(Number(vI.value) / 100) }), vB = key('Mute', LOUD, () => { if (vol.get() > 0) { before = vol.get(); vol.set(0); } else vol.set(before); }), paintVol = () => { const v = Math.round(vol.get() * 100); vI.value = String(v); vI.style.setProperty('--v', `${v}%`); vB.querySelector('path')!.setAttribute('d', v ? LOUD : MUTE); vB.title = v ? 'Mute' : 'Sound on'; vB.setAttribute('aria-label', vB.title); }; mix.on(paintVol); paintVol();
const strip = h('header.tbar', null, h('i.reel'), h('h2', null, 'Cassette player'), h('div.bs', null, h('button.min', { type: 'button', title: 'Minimise, the music goes on', 'aria-label': 'Minimise, the music goes on', onclick: () => { setDeck('small'); open1.focus({ preventScroll: true }); } }), h('button.cls', { type: 'button', title: 'Close and stop', 'aria-label': 'Close and stop the music', onclick: () => closeDeck() })));
const open1 = h('button.op', { type: 'button', title: 'Open the cassette player', onclick: () => setDeck('full') }, h('i.reel'), mT), task = h('div.task1', null, open1, mP, key('Next', NEXT, () => step(1)), key('Stop the music', CROSS, () => closeDeck()));
deckEl.append(h('div.fullw', null, strip, dC, h('div.pl1', null, dK, h('div', null, dT, dS, dB, h('div.ctl', null, key('Previous', 'M3 2.5h2v11H3zM13.5 2.5v11L5.5 8z', () => step(-1)), dP, key('Next', NEXT, () => step(1)), key('Stop', 'M3 3h10v10H3z', () => closeDeck())), h('div.vol', null, vB, vI))), dN), task);
// it can be moved out of the way by its title bar
strip.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button')) return; const b = deckEl.getBoundingClientRect(), dx = e.clientX - b.left, dy = e.clientY - b.top; strip.setPointerCapture(e.pointerId); const lim = (v: number, max: number) => `${Math.max(4, Math.min(max - 4, v))}px`, go = (m: PointerEvent) => { deckEl.style.cssText = `left:${lim(m.clientX - dx, innerWidth - b.width)};top:${lim(m.clientY - dy, innerHeight - b.height)};right:auto;bottom:auto`; }, end = () => { strip.removeEventListener('pointermove', go); }; strip.addEventListener('pointermove', go); strip.addEventListener('pointerup', end, { once: true }); strip.addEventListener('pointercancel', end, { once: true }); });
addEventListener('resize', () => { deckEl.style.cssText = ''; });
const paintDeck = () => { const c = tape.cassette, on = deckPlays(); if (tape.n >= 0 && deckIs === 'off') setDeck((mode === 'room' || mode === 'look') && innerWidth > 700 ? 'full' : 'small');
  const s = tape.now; deckEl.classList.toggle('sp', !!s); mT.textContent = s ? s.title : TAPES[deck.tape].name; dT.textContent = s ? `${c.name} tape` : mT.textContent; dS.textContent = s ? `Song ${tape.song + 1} of ${c.songs.length}` : 'Room music, written while it plays'; dB.hidden = !s;
  dK.style.cssText = c ? `--p:${c.paper};--i:${c.ink}` : '--p:#f2ead2;--i:#23262b'; dK.querySelector('b')!.textContent = c ? c.label : 'mix'; dK.classList.toggle('on', on);
  for (const x of [dP, mP]) { x.querySelector('path')!.setAttribute('d', on ? PAUSE : PLAY); x.title = on ? 'Pause' : 'Play'; x.setAttribute('aria-label', x.title); } deckEl.classList.toggle('on', on); dN.textContent = tape.note; dN.hidden = !tape.note; if (tape.n < 0 && !deck.on && deckIs !== 'off') setDeck('off'); };
onTime((k) => dB.style.setProperty('--t', String(k))); tape.watch(paintDeck); onDeck(paintDeck);
// The cassettes in the box are things, not pictures: the one you point at comes up a little, the one you press goes into the deck of the radio and
// stays there while it plays, and the one before it goes back to its place. A place is an offset from the box: x, y, z, turn x, turn y, size
type Place = [number, number, number, number, number, number]; const HOME: Place = [0, 0, 0, 0, 0, 1], RAISED: Place = [0, 0.026, 0.004, -0.12, 0, 1]; let inDeck = -1, raised = -1, browsing = false, deskY = 0;
function glide(i: number, d: number, way: (at: { x: number; y: number; z: number }) => Place[]) {
  let P: Place[] | null = null; E?.act(`tape${i}`, d, (m, k, at) => {
    P ??= [[m.position.x - at.x, m.position.y - at.y, m.position.z - at.z, m.rotation.x, m.rotation.y, m.scale.x], ...way(at)]; m.rotation.order = 'YXZ'; const n = P.length - 1, w = k * k * (3 - 2 * k) * n, j = Math.min(n - 1, Math.floor(w)), f = w - j, p = (q: number) => P![Math.max(0, Math.min(n, q))], a = p(j - 1), b = p(j), c = p(j + 1), e = p(j + 2);
    const v = b.map((x, q) => (k >= 1 ? P![n][q] : 0.5 * (2 * x + (c[q] - a[q]) * f + (2 * a[q] - 5 * x + 4 * c[q] - e[q]) * f * f + (3 * x - a[q] - 3 * c[q] + e[q]) * f ** 3))); m.position.set(at.x + v[0], at.y + v[1], at.z + v[2]); m.rotation.x = v[3]; m.rotation.y = v[4]; m.scale.setScalar(v[5]);
  });
}
// in front of the little window of the deck, this far from it. Things are held by the middle of their bottom edge, so half a cassette is taken off
const atDeck = (at: { x: number; y: number; z: number }, gap: number): Place => { deskY ||= E!.meshes.get('tapebox')?.position.y ?? at.y; const o = 0.0353 + gap; return [-0.94 + Math.sin(0.62) * o - at.x, deskY + 0.0438 - at.y, -0.87 + Math.cos(0.62) * o - at.z, 0.3, 0.52, 0.76]; };
const above = (y: number): Place => [0, y, 0.012, 0.05, 0.06, 1];
function lift(i: number) { if (i === raised) return; if (raised >= 0 && raised !== inDeck) glide(raised, 0.22, () => [HOME]); raised = i; if (i >= 0 && i !== inDeck) glide(i, 0.2, () => [RAISED]); }
tape.watch(() => {
  const n = tape.n >= 0 && tape.n < 4 ? tape.n : -1; if (n === inDeck) return; const old = inDeck; inDeck = n; if (!E) return;
  if (old >= 0) glide(old, 0.95, (at) => [atDeck(at, 0.05), above(0.12), HOME]);
  if (n >= 0) { glide(n, 1.05, (at) => [above(0.12), atDeck(at, 0.05), atDeck(at, -0.002)]); setTimeout(() => { if (inDeck === n) { sfx('deck'); jog(); } }, still ? 0 : 930); }
});
function putTape(i: number, song?: number) { if (away()) return; const id = `tape${i}`, same = i === tape.n; if (i === 4 || same) sfx('deck'); else sfx('click'); if (i === 4) { E?.act(id, 0.5, (m, k, r) => { m.position.y = r.y + Math.sin(k * Math.PI) * 0.05; }); found(id); } found('radio'); tape.open(i, song); }
// the five keys on top of the player: back, play and pause, stop, next, eject
const KEYS = ['Previous song', 'Play or pause', 'Stop', 'Next song', 'Take the tape out'];
function jog() { E?.act(RADIO.filter((id) => !/needle|cone/.test(id)), 0.22, (m, k, r) => { m.position.y = r.y + Math.sin(k * Math.PI) * 0.0035; }); }
function pressKey(i: number) {
  E?.act(`key${i}`, 0.24, (m, k, r) => { m.position.y = r.y - Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.0042; }); sfx('click'); found('radio');
  if (i === 1) { if (tape.n < 0 && !deck.on) putTape(0); else playPause(); } else if (i === 2) { if (tape.n >= 0) tape.halt(); else play(false); } else if (i === 4) eject(); else if (tape.n >= 0 || deck.on) step(i ? 1 : -1);
}
// out it comes, and back to its place in the box
function eject() { if (tape.n < 0 && !deck.on) return; sfx('deck'); jog(); closeDeck(); }
// how loud it is, for the needle and the speakers. The room's own music is measured. A song from Spotify cannot be: its sound never passes through
// this page. What is known is where the song is and its published tempo, so they start, stop and jump with it and beat at its speed, no more than that
const beat = () => { if (!tape.on) return level(); const at = place(); return at < 0 ? 0 : pulse(at, tape.now?.bpm); };
function closeDeck() { setDeck('off'); if (tape.n >= 0) tape.stop(); else if (deck.on) play(false); }
// the box by the radio: pick a tape the way you pick up the résumé
function openBox() {
  dial();
  sfx('drawer'); let at = tape.n >= 0 && !tape.cassette.hidden ? tape.n : 0; const rows = h('div.tracks'), ks = tape.list.map((x) => { const i = CASSETTES.indexOf(x); return h('button.k7', { type: 'button', style: `--p:${x.paper};--i:${x.ink}`, onpointerenter: () => lift(i), onpointerleave: () => lift(-1), onfocus: () => lift(i), onblur: () => lift(-1), onclick: () => { if (tape.n === i) eject(); else putTape(i); } }, h('b', null, x.label), h('span', null, h('i'), h('i'))); }), list = h('div.tapes', null, h('div.k7s', null, ks), rows);
  const paint = () => {
    if (tape.n >= 0 && !tape.cassette.hidden) at = tape.n; const c = CASSETTES[at]; ks.forEach((el, j) => { const i = CASSETTES.indexOf(tape.list[j]), on = tape.n === i && tape.on; el.classList.toggle('on', on); el.classList.toggle('in', tape.n === i); el.classList.toggle('at', i === at); el.setAttribute('aria-label', `${tape.n === i ? 'Take out' : 'Play'} ${tape.list[j].name}`); });
    rows.replaceChildren(h('div.trackh', { 'aria-hidden': 'true' }, h('span', null, 'Song'), h('span', null, 'Artist')), h('ol', { 'aria-label': `Songs on ${c.name}` }, c.songs.map((x, k) => h('li', null, h('button', { type: 'button', class: tape.n === at && tape.song === k ? 'on' : '', onclick: () => putTape(at, k) }, h('b', null, x.title), h('span', null, x.by))))));
  };
  paint(); browsing = true; shutters.push(tape.watch(paint), () => { browsing = false; lift(-1); }); openCard('Box of tapes', [P('What I listen to. Press a tape to play it, press it again to take it out.'), list], { p: [-0.72, 1.17, -0.25], l: [-0.8, 0.82, -0.91], fov: 41 });
}
// ---------------------------------------------------------------- the printer
let busyPrint = false; const labsDone = () => { try { return Object.keys(JSON.parse(store.get('labs') ?? '{}') as object).length; } catch { return 0; } }, AT: Pose = { p: [-1.18, 1.22, 0.02], l: [-1.58, 0.72, -1.05], fov: 40 };
function printer() { const n = labsDone(); spot(['printer', 'sheet', 'stand'], 0.26); openCard('Printer', [P('An old one with 24 pins and no manners. It takes a moment and everybody in the house knows about it.'), row(btn('Print the résumé', () => void printing('resume'), 'cta'), btn('Print the lab certificate', () => (n >= 6 ? void printing('cert') : toast(`Solve all six labs first. ${n ? `${n} of 6 so far.` : 'The first one takes about two minutes.'}`)))), h('p.dim', null, n >= 6 ? 'You solved all six labs, so the certificate is yours.' : `The certificate is for visitors who solved all six hacking labs on the computer: ${n} of 6 so far.`)], AT); }
async function printing(what: 'resume' | 'cert') {
  if (busyPrint) return; busyPrint = true; openCard('Printing...', [P('Please do not feed the printer.'), h('div.bar2', null, h('i'))], AT); const secs = still ? 0.6 : 3.4; E?.act('sheet', secs, (m, k, r) => { m.position.y = r.y + Math.floor(k * 22) / 22 * 0.1; m.position.z = r.z - Math.floor(k * 22) / 22 * 0.03; }); E?.act('printer', secs, (m, k, r) => { m.position.x = r.x + Math.sin(k * 260) * 0.0012 * (k < 0.97 ? 1 : 0); });
  for (let i = 0; i < (still ? 1 : 7); i++) { sfx('print'); await new Promise((r) => setTimeout(r, still ? 500 : 400)); sfx('feed'); await new Promise((r) => setTimeout(r, still ? 0 : 80)); } busyPrint = false; if (mode !== 'look') return;
  if (what === 'resume') { openCard('Résumé, still warm', [P('This printer only does its best, so here is the clean one:'), row(h('a.cta', { href: D.resume, download: '' }, 'Save the PDF'), pdf('Open it to print', D.resume), btn('Read it on the computer', () => void enter('resume')))], AT); return; }
  const m = await import('./print'); let c = m.certificate(store.get('set-name') ?? ''); const box = h('div.paper', null, c), name = h('input.inp2', { type: 'text', maxlength: '40', placeholder: 'Your name, if you like', 'aria-label': 'Name on the certificate', value: store.get('set-name') ?? '', oninput: () => { store.set('set-name', name.value.trim()); c = m.certificate(name.value.trim()); box.replaceChildren(c); } });
  openCard('Six out of six', [box, name, h('p.dim', null, 'The name stays in this browser. A fun certificate for six practice labs, not a professional qualification.'), row(btn('Save as a picture', () => m.savePng(c, 'six-out-of-six.png'), 'cta'), btn('Print it for real', () => m.printSheet(c)))], AT);
}
// ---------------------------------------------------------------- what is in the locked drawer: 3D glasses that show how the room is made
function glasses() {
  found('lower'); const say2 = h('p'), T = ['The room as it is: every surface drawn in your browser, nothing filmed.', 'Only the light. It was worked out beforehand, ray by ray, with one picture for each source: sun, sky, lamp, shelf lights, door and screen. Your browser only adds them up, which is why the switches work.', 'Only the lines. No models were downloaded: a page of code describes every object, and your browser builds the shapes when you walk in.'], put = (m: 0 | 1 | 2) => { E?.see(m); say2.textContent = T[m] + (m === 2 && E ? ` That is ${Math.round(E.stats.tris / 1000)} thousand triangles right now.` : ''); [...bar.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === m))); };
  const bar = h('p.row.seg', null, ['As it is', 'Only the light', 'Only the lines'].map((t, i) => btn(t, () => put(i as 0 | 1 | 2)))); openCard('How the room was made', [P('You picked the lock, so you get the drawer. Inside: a folder of drawings, and a pair of paper 3D glasses that see through the paint.'), bar, say2, row(btn('Keep them on and look around', () => { shutters = shutters.slice(1); closeCard(); toast('Take them off again in this drawer.'); }))], { p: [1.26, 0.98, -0.2], l: [1.42, 0.1, -0.68], fov: 44 }); shutters = [() => E?.see(0)]; spot(['cabinet'], 0.2); put((E?.seeing ?? 0) as 0 | 1 | 2);
}

// ---------------------------------------------------------------- the two notes on the monitor, up close. They can be read from the desk as well
const ago = () => { const c = Math.cos(MON.yaw), s = Math.sin(MON.yaw); return (x: number, y: number, z: number): [number, number, number] => [MON.pos[0] + x * c + z * s, MON.pos[1] + y, MON.pos[2] - x * s + z * c]; };
const STICK = { note0: { at: [0.2395, 0.4, 0.212], text: ['click', 'me'] }, note1: { at: [-0.2395, 0.2, 0.212], text: ['scope', 'first'] } } as const;
async function readNote(id: 'note0' | 'note1', back?: () => void) {
  const desk0 = mode === 'desk' || !!after; if (mode === 'fly' || mode === 'load') return; found(id); const n = STICK[id], w = ago(), [x, y, z] = n.at, pose: Pose = { p: w(x * 1.05, y + 0.02, z + 0.42), l: w(x, y, z), fov: 34 };
  const paper = (cls: string, l: readonly string[]) => h('div.sticky', { class: 'sticky ' + cls }, l.map((t) => h('span', null, t))), kids: (Node | null)[] = [];
  if (id === 'note1') kids.push(paper('pink', n.text), P('Two words, stuck where nobody would ever think to look. Every office has one of these.'), P('No name on it, and it does not say what it opens.'));
  else kids.push(paper('yellow flip', ['click', 'me']), paper('yellow back', ['well done.', 'now read the', 'pink one']), P('You clicked it. Good instinct, although a stranger\'s note is exactly how people get caught.'), P('You are a guest on this computer. Somebody else is not.'));
  const home1 = desk0 ? btn(screenEl.querySelector('.logon') ? 'Back to the log-on screen' : 'Back to the computer', closeCard, 'cta') : btn(sitText(), () => { card.hidden = true; void enter(); }, 'cta'); kids.push(row(home1, ...(id === 'note0' ? [btn('Read the pink note', () => { void readNote('note1'); })] : [])));
  // from the desk: put the screen away, look at the note, and come back to exactly the same screen
  if (mode === 'desk') { hideDesk(); after = () => showDesk(back); }
  openCard(id === 'note0' ? 'The yellow note' : 'The pink note', kids, pose);
}
// the folded paper under the keyboard: comes out sideways, then up to where it can be read, and goes back the same way
const slip = { k: 0 }; function hold(up: boolean) {
  const from = slip.k, flat = NOTE.yaw + NOTE.tilt; E?.act('cheats', up ? 1.1 : 0.8, (m, t, r) => { const e = t * t * (3 - 2 * t), k = slip.k = from + ((up ? 1 : 0) - from) * e, out = Math.min(1, k / 0.35), a = Math.max(0, (k - 0.35) / 0.65), s = a * a * (3 - 2 * a), f = 1.15 * s, w = -flat * s; m.position.set(r.x + 0.1 * out + (READ[0] - r.x - 0.1) * s, r.y + 0.003 * out + (READ[1] - r.y - 0.003) * s, r.z + (READ[2] - r.z) * s); m.quaternion.set(Math.sin(f / 2) * Math.cos(w / 2), Math.cos(f / 2) * Math.sin(w / 2), Math.sin(f / 2) * Math.sin(w / 2), Math.cos(f / 2) * Math.cos(w / 2)); });
}
const READ = [0.14, 0.985, -0.5] as const;
function cheats() {
  E?.finer(); sfx('paper'); const L: [string, string][] = [['THUGSTOOLS', 'a set of weapons'], ['ASPIRINE', 'full health'], ['PRECIOUSPROTECTION', 'full armour'], ['LEAVEMEALONE', 'the police forget you'], ['PANZER', 'a tank, right there']];
  openCard('Under the keyboard', [P('Codes for Vice City on the PC. No box to type them into: you just typed, while driving, and hoped.'), h('dl.codes', null, L.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])), P('One is crossed out. After a week nobody needed the paper.'), row(btn('Put it back', closeCard, 'cta'))], { p: [READ[0], READ[1] + 0.128, READ[2] + 0.285], l: [READ[0], READ[1], READ[2]], fov: 36 }); hold(true); shutters.push(() => { sfx('paper'); hold(false); });
}
// typed into the room, not into a field: the one everybody still knows
let typed = ''; addEventListener('keydown', (e) => { if (mode !== 'room' || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || quick.open || (e.target as Element).closest?.('input, textarea, select, #deck')) { if (e.key.length === 1) typed = ''; return; } typed = (typed + e.key.toUpperCase()).slice(-12); if (typed === 'LEAVEMEALONE') { typed = ''; sfx('win'); toast('Wanted level cleared. Nobody is looking for you.'); } });
function hideDesk() { if (!E) return; E.resume(); screenEl.classList.remove('on'); screenEl.hidden = tube.hidden = true; back.hidden = true; wideBtn.hidden = true; document.body.classList.remove('wide-os'); }
function showDesk(then?: () => void) { const on = () => { mode = 'desk'; document.body.dataset.mode = 'desk'; screenEl.hidden = false; placeScreen(); back.hidden = false; requestAnimationFrame(() => screenEl.classList.add('on')); then?.(); setTimeout(() => { if (mode === 'desk') E?.pause(); }, 900); }; card.hidden = true; if (!E) { on(); return; } mode = 'fly'; document.body.dataset.mode = 'fly'; void E.fly(E.parked(), 0.9).then(on); }

// ---------------------------------------------------------------- keeping count of what has been found
const seen = new Set((store.get('found') ?? '').split(',').filter((x) => x in things)); const total = Object.keys(things).length;
const paintFound = () => { foundEl.textContent = seen.size || document.body.dataset.seat === 'desk' ? `${seen.size} of ${total} things found` : touch() ? 'Drag to look around, pinch to get closer. Tap anything.' : 'Or look around, and scroll to get closer. Most things here react.'; };
function found(id: string) { if (seen.has(id)) return; seen.add(id); store.set('found', [...seen].join(',')); paintFound(); if (seen.size === total) setTimeout(() => toast('That is everything. Full coverage, no findings missed.'), 3200); }
// what lies in a drawer can be clicked while the camera looks into it. Asked for from the keyboard, the drawer opens first
const homeOf = (id: string) => Object.keys(WITH).find((k) => k !== id && WITH[k].includes(id)), inDrawer = (id: string | null) => { const k = id && homeOf(id); return !!k && pulled.has(k); };
function use(id: string) { const t = things[id], dr = homeOf(id) as 'ldrawer' | undefined; if (!t) return; if (dr && !pulled.has(dr)) { pull(dr); setTimeout(() => use(id), still ? 30 : 760); return; } found(id); hint.classList.add('used'); t.run(); if (id === 'torch') hideTip(); else if (px || py) showTip(id); /* pressed from the keyboard there is no pointer to stand next to */ }

// ---------------------------------------------------------------- pointer
let hot: string | null = null, book = -1, px = 0, py = 0;
const showTip = (id: string | null, extra = '') => { if (!id || (mode !== 'room' && !(mode === 'look' && inDrawer(id))) || touch()) { hideTip(); return; } const t = things[id], word = extra || (t.tip ? t.tip() : t.name); if (!word) { hideTip(); return; } sayTip(word); }; let tipIs = '', tipW = 0; const sayTip = (word: string) => { if (word !== tipIs) { tip.textContent = tipIs = word; tipW = tip.offsetWidth; } tip.classList.add('on'); tip.style.transform = `translate(${Math.min(innerWidth - tipW - 10, px + 16)}px, ${Math.max(8, py - 34)}px)`; };
const hideTip = () => tip.classList.remove('on');
function aim(x: number, y: number) {
  if (E && mode === 'desk') { const q = E.pick(x, y)?.id, on = q === 'note0' || q === 'note1'; view.style.cursor = on ? 'pointer' : ''; return; } if (!E || (mode !== 'room' && mode !== 'look')) return; const p = E.pick(x, y); let id = p ? owner.get(p.id) ?? null : null; const one = mode === 'look' && browsing && p && /^tape[0-3]$/.test(p.id) ? Number(p.id[4]) : -1, key1 = mode === 'look' && browsing && p ? (/^key[0-4]$/.test(p.id) ? Number(p.id[3]) : RADIO.includes(p.id) ? 1 : -1) : -1; if (mode === 'look') { if (browsing) lift(one); if (!inDrawer(id)) id = null; } const b = id === 'books' && p!.id === 'books' ? p!.book : -1;
  if (id !== hot || b !== book) { hot = id; book = b; if (!phone && (id === 'radio' || id === 'tapebox')) dial(); E.hover(id ? things[id].parts ?? [id] : [], b); view.style.cursor = id ? 'pointer' : ''; } if (browsing) { view.style.cursor = one >= 0 || key1 >= 0 ? 'pointer' : ''; E.hover(one >= 0 ? [`tape${one}`] : key1 >= 0 ? [`key${key1}`] : []); if (!touch() && (key1 >= 0 || (one >= 0 && one === tape.n))) { sayTip(key1 >= 0 ? KEYS[key1] : 'Take it out'); return; } } const w = b >= 0 ? D.writeups[b] : null; showTip(id, w ? `${w.title} · ${w.level}` : '');
}
// the crumpled paper: press it and move, or keep it pressed for a moment, and it is in the hand. A finger would cover it, so it stays a little above one
let grip: { id: number; up: number; far: number; timer: number; on: boolean } | null = null; const onPaper = (x: number, y: number, finger: boolean) => !!E && !E.paper.inBin && !E.torchOn && (finger ? [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]] : [[0, 0]]).some(([a, b]) => E!.pick(x + a, y + b)?.id === 'paper');
const grab = () => { if (!grip || grip.on || !E || mode !== 'room') return; clearTimeout(grip.timer); if (!E.paper.take(px, py - grip.up)) return; grip.on = true; if (drag) drag.moved = true; found('paper'); hint.classList.add('used'); sfx('paper'); hideTip(); E.hover([]); hot = null; view.style.cursor = 'grabbing'; };
const letGo = () => { const g = grip; grip = null; if (!g) return false; clearTimeout(g.timer); if (g.on) { E?.paper.let(); view.style.cursor = ''; } return g.on; };
let raf = 0; view.addEventListener('pointermove', (e) => { if (pinching(e)) return; px = e.clientX; py = e.clientY; if (grip && e.pointerId === grip.id) { if (grip.far) grip.up = Math.max(grip.up, Math.min(grip.far, Math.hypot(e.clientX - (drag?.x0 ?? px), e.clientY - (drag?.y0 ?? py)) * 0.7)); if (!grip.on && drag && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 4) grab(); if (grip?.on) { E?.paper.move(px, py - grip.up); return; } } if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 7) drag.moved = true; if (drag.moved && seat.at === 'room') { const k = 0.0032 * (innerWidth < 700 ? 1.25 : 0.8) * (1 - 0.6 * (E?.near ?? 0)); E?.pan(-dx * k, dy * k); drag.x = e.clientX; drag.y = e.clientY; } return; } if (e.pointerType === 'touch') return; E?.point((px / innerWidth) * 2 - 1, (py / innerHeight) * 2 - 1); if (!raf) raf = requestAnimationFrame(() => { raf = 0; aim(px, py); }); });
// at the desk one step back gets up and one step ahead goes to the computer (seat.ts). In the room it is the zoom
const nearer = (x: number, y: number, amount: number, when: number) => { if (!E || (mode !== 'room' && !seat.busy) || seat.zoom(amount, when) || mode !== 'room') return; E.closer(x, y, amount); };
// two fingers: what lies between them comes closer as they part. A finger that has pinched does not click or drag any more
const fingers = new Map<number, [number, number]>(); let apart = 0; const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
const pinching = (e: PointerEvent) => { if (!fingers.has(e.pointerId)) return false; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size < 2) return apart > 0; const s = spread(); if (apart && s.d > 12) nearer(s.x, s.y, Math.log(s.d / apart) * 1.25, e.timeStamp); apart = s.d; return true; };
const lifted = (e: PointerEvent) => { fingers.delete(e.pointerId); if (!fingers.size) apart = 0; };
// the wheel, over the room only: a card or the computer scrolls as it always does, and the page itself is never made larger by it
const wheel = (e: WheelEvent) => { e.preventDefault(); if (drag) return; if (mode === 'room') { px = e.clientX; py = e.clientY; } const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1) * (e.ctrlKey ? 4 : 1); nearer(px, py, Math.max(-0.5, Math.min(0.5, -d * 0.0026)), e.timeStamp); };
for (const el of [view, hint]) el.addEventListener('wheel', wheel, { passive: false });
let drag: { x: number; y: number; x0: number; y0: number; moved: boolean } | null = null;
view.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') { fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) { letGo(); drag = null; apart = fingers.size === 2 ? spread().d : 0; return; } } if (mode === 'look') { const q = E?.pick(e.clientX, e.clientY), id = q ? owner.get(q.id) ?? null : null; if (id && inDrawer(id)) { px = e.clientX; py = e.clientY; use(id); } else if (browsing && q && (/^(tape[0-3]|key[0-4])$/.test(q.id) || q.id === 'tapebox' || RADIO.includes(q.id))) { if (q.id.startsWith('key')) pressKey(Number(q.id[3])); else if (/^tape\d/.test(q.id)) { const i = Number(q.id[4]); if (tape.n === i) eject(); else putTape(i); } else if (RADIO.includes(q.id)) pressKey(1); } else closeCard(); return; } if (mode === 'desk' && E) { const q = E.pick(e.clientX, e.clientY)?.id; if (q === 'note0' || q === 'note1') void readNote(q); return; } if (mode !== 'room') return; px = e.clientX; py = e.clientY; drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; view.setPointerCapture(e.pointerId); if (e.button === 0 && onPaper(px, py, e.pointerType === 'touch')) grip = { id: e.pointerId, up: 0, far: e.pointerType === 'touch' ? 44 : 0, on: false, timer: window.setTimeout(grab, 220) }; });
view.addEventListener('pointerup', (e) => { lifted(e); const d = drag; drag = null; if (letGo()) return; if (!d || d.moved || mode !== 'room' || !E) return; const p = E.pick(e.clientX, e.clientY), id = p ? owner.get(p.id) : null; if (!id) return; if (id === 'books' && p!.book >= 0) { showBook(p!.book); return; } if (e.pointerType === 'touch' && E.torchOn) E.aimTorch((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); if (e.pointerType === 'touch') { E.hover(things[id].parts ?? [id]); setTimeout(() => E?.hover([]), 500); } use(id); });
view.addEventListener('pointercancel', (e) => { lifted(e); letGo(); drag = null; }); addEventListener('blur', () => { if (letGo()) drag = null; }); view.addEventListener('pointerleave', () => { hideTip(); E?.hover([]); hot = null; });
// the same objects as a list of buttons, for the keyboard and for screen readers
spots.append(h('p', null, 'In this room'), h('ul', null, Object.entries(things).filter(([id]) => id !== 'tape4' && id !== 'notebook').map(([id, t]) => h('li', null, h('button', { type: 'button', 'data-id': id, onclick: () => { if (id === 'paper' && E?.paper.toBin()) { found(id); sfx('paper'); hint.classList.add('used'); } else use(id); }, /* without a pointer it goes straight to the bin */ onfocus: () => { if (mode === 'room') E?.hover(t.parts ?? [id]); }, onblur: () => E?.hover([]) }, t.name)))));
// at the desk only what can be seen from there
const paintSpots = () => { const all = !E || seat.at === 'room'; spots.querySelector('p')!.textContent = all ? 'In this room' : 'At the desk'; for (const b of spots.querySelectorAll<HTMLElement>('[data-id]')) { const id = b.dataset.id!; b.parentElement!.hidden = !all && id !== 'board' && id !== 'books' /* both reach into the picture */ && !(things[id].parts ?? [id]).some((p) => E!.where(homeOf(p) ?? p)); } };

// ---------------------------------------------------------------- the desk and the room
// Everybody starts at the desk. The label under the button, one step back with the wheel, two fingers or the minus key lead into the whole room
let byKey = false; // pressed with the keyboard: then the other button gets the focus afterwards
const scope = $('b-scope'), sitBtn = $('b-sit'), seat = createSeat(async (to) => {
  if (!E) return; const up = to === 'room', cls = up ? 'up' : 'down', had = byKey; mode = 'fly'; document.body.dataset.mode = 'fly'; document.body.classList.add(cls); hideTip(); toastEl.classList.remove('on'); E.hover([]); hot = null; view.style.cursor = ''; if (up) sfx('paper'); sfx('creak');
  const t = [setTimeout(() => document.body.classList.add('far'), 1500)]; if (!up && strings === null) t.push(setTimeout(() => E?.setStrip(false), still ? 0 : 1300)); await E.go(to, strings !== false); clearTimeout(t[0]); E.snapTo(E.stand());
  mode = 'room'; document.body.dataset.mode = 'room'; seated(); document.body.classList.remove(cls, 'far'); byKey = false; if (had) (up ? sitBtn : scope).focus({ preventScroll: true });
}, () => things.computer.run());
const seated = () => { const at = seat.at === 'desk'; document.body.dataset.seat = seat.at; if (E) { back.querySelector('.wide')!.textContent = at ? 'Back to the desk' : 'Back to the room'; back.querySelector('.slim')!.textContent = at ? 'Desk' : 'Room'; } paintSpots(); paintFound(); };
scope.addEventListener('click', (e) => { if (mode === 'room') { byKey = !e.detail; void seat.out(); } }); sitBtn.addEventListener('click', (e) => { if (mode === 'room') { byKey = !e.detail; void seat.sit(); } }); scope.addEventListener('wheel', (e) => wheel(e), { passive: false });

// ---------------------------------------------------------------- walking up to the monitor and back
let wideOn = false; const wideBtn = $('b-wide');
const setWide = (on: boolean) => { wideOn = on; store.set('wide', on ? '1' : '0'); placeScreen(); };
const hooks: Hooks = { looked: (l, admin) => void looked(l, admin), sky: { get: () => skyPick, now: () => nowSky(), set: setSky }, air: { rain: rainPick, setRain, quiet: () => store.get('quiet') === '1', setQuiet }, wide: { get: () => screenEl.classList.contains('filled'), set: setWide }, leave: () => void leave(), off: () => { power = false; $('b-enter').textContent = sitText(); drawScreen(); E?.screenDirty(); E?.setCrt(0); void leave(); }, found: () => Object.entries(things).map(([id, t]) => [id, t.name, seen.has(id)] as [string, string, boolean]), resetFound: () => { seen.clear(); store.set('found', ''); paintFound(); }, note: (f) => void readNote('note1', f), room: { lamp: (on) => E?.setLamp(on), tint: (c) => { store.set('tint', c); tint(c); }, strip: setStrings, get: () => (E ? { lamp: E.lamp, strip: E.strip, tint: store.get('tint') ?? 'warm' } : null) } }, os = createOs(screenEl, D, hooks);
if (params.has('dev')) Object.assign(window, { os, tape, things });
// the desktop takes the place of the picture on the glass: same spot, same corners, same slightly bowed edges. Over it lies the glass itself
// (the shade under the monitor's lip, a faint reflection), cut to the outline that the 3D model really shows. It never catches a click
const tube = h('div', { id: 'tube', 'aria-hidden': 'true', hidden: true }); screenEl.after(tube); const NS = 'http://www.w3.org/2000/svg', rim = document.createElementNS(NS, 'svg'), rimP = document.createElementNS(NS, 'path'); rim.append(rimP); tube.append(rim);
function fit(r: ReturnType<Engine['screenRect']>) {
  const x = Math.round(r.x), y = Math.round(r.y), w = Math.round(r.x + r.w) - x, hh = Math.round(r.y + r.h) - y, a = (TUBE.bow * w) / 2, b = (TUBE.bow * hh) / 2, q = r.r, f = (...n: number[]) => n.map((v) => v.toFixed(1)).join(' '), arc = `A${f(q, q)} 0 0 0 `;
  const xs = r.line.map((p) => p[0]), ys = r.line.map((p) => p[1]), X = Math.min(...xs), Y = Math.min(...ys), TW = Math.max(...xs) - X, TH = Math.max(...ys) - Y, d = 'M' + r.line.map((p) => f(p[0] - X, p[1] - Y)).join('L') + 'Z';
  tube.style.cssText = `left:${X}px;top:${Y}px;width:${TW}px;height:${TH}px;clip-path:path('${d}')`; rim.setAttribute('viewBox', `0 0 ${f(TW, TH)}`); rimP.setAttribute('d', d);
  return `left:${x}px;top:${y}px;width:${w}px;height:${hh}px;clip-path:path('M${f(a, q + b)}Q${f(-a, hh / 2, a, hh - q - b)}${arc}${f(a + q, hh - b)}Q${f(w / 2, hh + b, w - a - q, hh - b)}${arc}${f(w - a, hh - b - q)}Q${f(w + a, hh / 2, w - a, q + b)}${arc}${f(w - a - q, b)}Q${f(w / 2, -b, a + q, b)}${arc}${f(a, q + b)}Z')`;
}
// on the monitor's glass when there is room for it; otherwise, or when asked, under a thin bar across the whole window
function placeScreen() {
  const small = innerWidth < 700 || innerHeight < 480, r = E?.screenRect(), glass = !!r && !!E && !E.portrait() && !small && !wideOn; screenEl.classList.toggle('glass', glass); screenEl.classList.toggle('filled', !glass); document.body.classList.toggle('wide-os', !glass);
  screenEl.style.cssText = glass ? fit(r!) : ''; tube.hidden = !glass; wideBtn.hidden = mode !== 'desk' || small || !E || E.portrait(); wideBtn.querySelector('span')!.textContent = glass ? 'Bigger screen' : 'Back to the monitor'; os.layout(); if (!screenEl.hidden) os.wake?.();
}
wideBtn.addEventListener('click', () => { setWide(!wideOn); });
let early = null as [AppId?, string?] | null; // asked for before the room was ready: done as soon as it is
async function enter(app?: AppId, arg?: string, pc = false) {
  if (mode === 'hand' || (phone && !pc)) { void pickUp(app, arg); return; } if (mode === 'desk' || mode === 'fly') { if (app) os.open(app, arg); return; } if (mode === 'load') { early = [app, arg]; return; } const fromCard = mode === 'look'; torch(false); mode = 'fly'; document.body.dataset.mode = 'fly'; hideTip(); toastEl.classList.remove('on'); card.classList.remove('on'); card.hidden = true; found('computer'); E?.hover([]); hot = null; shutters.forEach((f) => f()); shutters = []; if (deckIs === 'full') setDeck('small');
  if (E) { os.warm?.(); if (alive === 'yes' && minute !== hhmm()) void livePicture(); E.still(true); turnAway(); sfx('click'); await E.fly(E.parked(), fromCard ? 1.3 : 1.7); }
  desk(!!app, app, arg);
}
function desk(quickBoot: boolean, app?: AppId, arg?: string) { mode = 'desk'; if (!power) { power = true; $('b-enter').textContent = sitText(); E?.setCrt(1); drawScreen(); E?.screenDirty(); } document.body.dataset.mode = 'desk'; wideOn = store.get('wide') === '1'; screenEl.hidden = false; placeScreen(); back.hidden = false; requestAnimationFrame(() => screenEl.classList.add('on')); void os.start(quickBoot, app, arg); setTimeout(() => { if (mode === 'desk') E?.pause(); }, 900); }
async function leave() {
  if (mode !== 'desk') return; if (!E) { location.href = '/'; return; } mode = 'fly'; document.body.dataset.mode = 'fly'; if (power && !(await Promise.race([livePicture(), new Promise<boolean>((r) => setTimeout(() => r(alive === 'yes'), 1200))]))) await keepFace(); E.resume(); if (!still) await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); screenEl.classList.remove('on'); back.hidden = true; wideBtn.hidden = true; document.body.classList.remove('wide-os'); sfx('close'); await new Promise((r) => setTimeout(r, still ? 0 : 180)); screenEl.hidden = tube.hidden = true; E.still(false); await comeBack(1.6); mode = 'room'; document.body.dataset.mode = 'room'; $('b-enter').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- the handheld: what a phone opens instead of the computer, and what lies on the desk for everybody
const handEl = h('section', { id: 'screen-hand', 'aria-label': 'The handheld', hidden: true }); tube.after(handEl); let hand: ReturnType<typeof createPocket> | null = null;
// both are dressed by the same style sheet, which knows them as #screen: the one in use carries that name
const trade = (to: HTMLElement, from: HTMLElement, spare: string) => { from.id = spare; to.id = 'screen'; };
async function pickUp(app?: AppId, arg?: string) {
  if (mode === 'hand') { if (app) hand!.open(app, arg); return; } if (mode === 'fly' || mode === 'desk') return; const loading = mode === 'load'; torch(false); mode = 'hand'; document.body.dataset.mode = 'hand'; hideTip(); toastEl.classList.remove('on'); card.classList.remove('on'); card.hidden = true; found('pda'); E?.hover([]); hot = null; shutters.forEach((f) => f()); shutters = []; if (deckIs === 'full') setDeck('small');
  hand ??= createPocket(handEl, D, { ...hooks, leave: () => void putDown(), off: () => void putDown(), computer: () => void putDown().then(() => enter(undefined, undefined, true)), around: () => void putDown().then(() => seat.out()) }); if (params.has('dev')) Object.assign(window, { os: hand }); if (!E && !loading) hand.noRoom();
  trade(handEl, screenEl, 'screen-pc'); handEl.hidden = false; const m = E?.meshes.get('pda'); if (m) m.visible = false; if (E) { E.still(true); turnAway(); void E.fly(phone ? { p: [0.6, 1.2, -0.12], l: [0.56, 0.78, -0.66], fov: 46 } : E.stand(), 0.9); }
  void handEl.offsetWidth; handEl.classList.add('on'); sfx('paper'); await hand.start(true, app, arg); handEl.querySelector<HTMLElement>('.win.on')?.focus({ preventScroll: true }); setTimeout(() => { if (mode === 'hand') E?.pause(); }, 1100);
}
async function putDown() {
  if (mode !== 'hand') return; if (!E) { if (!document.body.classList.contains('flat')) { mode = 'load'; document.body.dataset.mode = 'load'; handEl.classList.remove('on'); handEl.hidden = true; trade(screenEl, handEl, 'screen-hand'); return; } location.href = lean ? '/room/?room' : '/'; return; } mode = 'fly'; document.body.dataset.mode = 'fly'; (document.activeElement as HTMLElement | null)?.blur(); E.resume(); handEl.classList.remove('on'); sfx('close');
  const m = E.meshes.get('pda'); if (m) m.visible = true; hop('pda', 0.03); E.still(false); await Promise.all([comeBack(1.1), new Promise((r) => setTimeout(r, still ? 0 : 340))]); handEl.hidden = true; trade(screenEl, handEl, 'screen-hand'); if (params.has('dev')) Object.assign(window, { os }); mode = 'room'; document.body.dataset.mode = 'room'; $('b-enter').focus({ preventScroll: true });
}
handEl.addEventListener('click', (e) => { if (e.target === handEl) hand?.put(); });

// ---------------------------------------------------------------- page controls
const bs = $('b-sound'), paintSound = () => { bs.setAttribute('aria-pressed', String(sound.on)); bs.classList.toggle('off', !sound.on); }; bs.addEventListener('click', () => sound.set(!sound.on)); onDeck(paintSound); paintSound();
$('b-enter').textContent = sitText(); $('b-enter').addEventListener('click', () => void enter()); back.addEventListener('click', () => void leave());
$('b-quick').addEventListener('click', () => { quick.showModal(); sfx('paper'); }); quick.addEventListener('click', (e) => { if (e.target === quick) quick.close(); });
// the same two choices as System Restore on the computer, for when the computer itself is what looks wrong
$('reset').querySelector('button')!.addEventListener('click', () => {
  const go = (k: 'settings' | 'all') => () => { wipe(k); location.replace('/room/'); }, was = [...$('reset').childNodes]; $('reset').replaceChildren(h('span', null, 'Settings only puts back colours, sound, light and layout. Everything also removes your files, lab progress, scores and found items for good.'), h('span.row', null, btn('Settings only', go('settings')), btn('Everything', go('all')), btn('Cancel', () => $('reset').replaceChildren(...was)))); $('reset').querySelector<HTMLElement>('.cta')?.focus();
});
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || quick.open) return; if (E?.torchOn && mode === 'room') { torch(false); return; } if (mode === 'look') closeCard(); else if (mode === 'desk' && !os.escape()) void leave(); else if (mode === 'hand' && !hand!.escape()) hand!.put(); });
// plus and minus do what the wheel does: towards the thing chosen with the keyboard, else the pointer, else the middle
addEventListener('keydown', (e) => { const k = '+='.includes(e.key) ? 1 : '-_'.includes(e.key) ? -1 : 0; if (!k || e.ctrlKey || e.metaKey || e.altKey || mode !== 'room' || !E || quick.open || (e.target as Element).closest?.('input, textarea, select, #deck')) return; const id = (document.activeElement as HTMLElement | null)?.dataset.id, at = (id && E.where(id)) || (px || py ? [px, py] : [innerWidth / 2, innerHeight / 2]); nearer(at[0], at[1], k * 0.3, e.timeStamp); });
setInterval(() => { drawClock(); if (E && !document.hidden && (mode === 'room' || mode === 'look') && (alive === 'no' || (alive === 'yes' && minute !== hhmm()))) idly(() => { if (mode === 'room' || mode === 'look') void livePicture(); }); }, 5000);

// ---------------------------------------------------------------- start
const want = params.get('open'), OLD: Record<string, AppId> = { about: 'welcome', desktop: 'welcome', terminal: 'cmd', tape: 'media', honey: 'mines', trash: 'bin', settings: 'control', notes: 'notepad', method: 'help', ai: 'bench' };
// ?open=resume, ?open=labs/parcel, ?open=writeups/some-slug. Names from the first version of this page still work
const deep = (): [AppId, string?] | null => { if (!want) return null; const m = want.match(/^(writeups|projects|labs)[:/]([\w.-]+)$/); if (m) return m[1] === 'labs' ? ['labs', m[2]] : m[1] === 'projects' ? ['project', m[2]] : ['reader', `${m[1]}/${m[2]}`]; if (want in OLD) return [OLD[want], want === 'method' || want === 'ai' ? want : undefined]; return want in APPS && !HIDDEN.includes(want as AppId) ? [want as AppId] : null; };
document.documentElement.dataset.sky = store.get('sky') || 'dusk'; paintFound(); document.body.dataset.mode = 'load'; if (still) document.body.classList.add('still');
// no WebGL (or it failed): the desktop is plain HTML and does not need it
function flat(why: unknown) {
  console.info('3D is not available here, opening the desktop instead.', why); E = null; document.body.classList.add('flat'); back.querySelector('.wide')!.textContent = 'Back to the site'; os.noRoom(); back.querySelector('.slim')!.textContent = 'Site'; addEventListener('resize', placeScreen); card.hidden = true; $<HTMLImageElement>('poster').src = '/room/still.webp';
  if (mode === 'hand') { hand!.noRoom(); return; } if (mode === 'desk') { placeScreen(); return; } const d = deep(); if (phone || want === 'handheld') { mode = 'room'; void pickUp(d?.[0], d?.[1]); return; } desk(true, d?.[0] ?? 'welcome', d?.[1]);
}
// on a phone nobody has to wait for the room: the handheld is ready long before it
const lean = phone && !params.has('room') && !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData, soon = $('b-early'); if (phone) setTimeout(() => { if (mode === 'load') soon.hidden = false; }, 1200); soon.addEventListener('click', () => { load.classList.add('bye'); void pickUp(); });
const doneLoading = () => { load.classList.add('bye'); setTimeout(() => load.remove(), 700); };
try {
  // ask for WebGL 2 before fetching the 3D code at all. The picture has no see-through parts and its depth lives elsewhere, so the browser need not mix or keep either
  if (lean) throw new Error('the browser is set to save data'); const gl = params.has('flat') ? null : view.getContext('webgl2', { alpha: false, depth: false, stencil: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('no WebGL 2');
  // the light starts travelling together with the code that needs it
  const sent = new Map(['light-sun.webp', 'light-sky.webp', 'light-strip.webp', 'light-crt.webp', 'light-door.webp', 'light-lamp.webp', 'charts.bin'].map((n) => { const r = fetch(`/room/${n}`); r.catch(() => { /* seen by the engine */ }); return [n, r] as const; }));
  const texts = ['Opening the door', 'Finding the light switch', 'Putting the books back', 'Making chai']; const { createEngine, skyNow } = await import('./engine');
  E = await createEngine(view, D, { gl, file: (n) => sent.get(n)!, calm: still, phone, force: params.has('motion'), screen: scr, clock: lcd, onProgress: (p) => { $('load-b').style.clipPath = `inset(0 ${100 - Math.min(1, p) * 100}% 0 0)`; $('load-t').textContent = texts[Math.min(3, Math.floor(p * 4))]; } });
  if (params.has('dev')) Object.assign(window, { E });
  E.onresize = () => { if (mode === 'desk' && E) { E.snapTo(E.parked()); E.resume(); placeScreen(); setTimeout(() => { if (mode === 'desk') E?.pause(); }, 300); } else if (mode === 'room' && E) { E.snapTo(E.stand()); requestAnimationFrame(() => requestAnimationFrame(paintSpots)); } }; E.level01 = beat; E.onpaper = (what, v) => { if (what === 'hit') { if (v > 0.9 && mode !== 'desk') sfx('pat'); return; } sfx('inbin'); store.set('paper', E!.paper.saved().map((x) => x.toFixed(4)).join(',')); if (mode === 'room') toast('In the bin. The second draft was better.'); }; { const s = store.get('paper'); if (s) E.paper.restore(s.split(',').map(Number)); } E.onzoom = () => { if (mode === 'room' && !drag && (px || py)) aim(px, py); }; drawScreen(); E.screenDirty(); drawClock(true); realSky = skyNow; { const s = store.get('sky') as SkyChoice; setSky(s && skies.includes(s) ? s : 'auto', false); if (store.get('tint')) tint(store.get('tint')!); setRain(rainPick(), false); if (store.get('quiet') === '1') setQuiet(true); }
  if (params.has('sky') && skies.includes(params.get('sky') as Sky)) setSky(params.get('sky') as Sky, false);
  seated(); const d = deep(); if ((mode as string) === 'hand') { void E.begin(); E.snapTo(E.stand()); E.still(true, true); const m = E.meshes.get('pda'); if (m) m.visible = false; doneLoading(); setTimeout(() => { if (mode === 'hand') E?.pause(); }, 1500); }
  else if ((d && phone) || want === 'handheld') { void E.begin(); E.snapTo(E.stand()); doneLoading(); mode = 'room'; void pickUp(d?.[0], d?.[1]); }
  else if (d) { E.snapTo(E.parked()); void E.begin(); E.snapTo(E.parked()); E.still(true, true); doneLoading(); desk(true, d[0], d[1]); }
  else { const at = params.get('at'); if (at && at in things && !(things[at].parts ?? [at]).some((p) => E!.where(homeOf(p) ?? p))) { seat.start('room'); E.place('room'); } seated(); const go = E.begin(); view.classList.add('on'); doneLoading(); mode = 'room'; document.body.dataset.mode = 'room'; { const q = early as [AppId?, string?] | null; if (q) void enter(...q); } await go; if (params.has('at') && params.get('at')! in things) use(params.get('at')!); }
  view.classList.add('on'); setTimeout(() => { if (E) document.body.classList.add('lit'); }, 1200); os.soon?.(); { let n = 0; const go = () => { if (alive !== 'no' || n++ > 40) return; if ((mode === 'room' || mode === 'look') && os.ready?.()) idly(() => { if (mode === 'room' || mode === 'look') void livePicture(); }); setTimeout(go, 700); }; setTimeout(go, 1500); } { let t = 0; addEventListener('resize', () => { clearTimeout(t); t = window.setTimeout(() => { if (alive === 'yes' && (mode === 'room' || mode === 'look')) void livePicture(); }, 500); }); }
} catch (err) { doneLoading(); flat(err); }
view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const lost = E; lost?.pause(); view.classList.remove('on'); flat('the graphics context was lost'); });
document.documentElement.dataset.ready = '1';
// the songs too: as soon as the pointer comes near the radio or the tapes (see aim), or after a quiet while in the room, but not while somebody is
// at the computer. On a phone only when the box of tapes is opened
const songs = () => { if (mode === 'room' || mode === 'look') dial(); else setTimeout(songs, 4000); }; if (E && !phone) setTimeout(songs, 5000);
// the visitor is still looking around the room: a good moment to fetch the computer's programs
setTimeout(() => void warm().then(() => fill([...D.projects.filter((p) => p.slug).map((p) => 'projects/' + p.slug), ...D.writeups.slice(0, 16).map((x) => 'writeups/' + x.slug)])), 400);
