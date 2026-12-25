// The page: loads the room, connects every object to something it does, and hands over to the computer when the
// visitor walks up to the monitor. Without WebGL the desktop still works on its own.
import { h, link, copy, store, calm, touch, wipe } from './ui';
import { sfx, sound, play, deck, level, onDeck, rain, TAPES, vol, mix } from './audio';
import { tape } from './player';
import { CASSETTES, songUrl } from './tapes';
import { createOs, type Hooks, type Os } from './os/shell';
import { createPocket } from './os/pocket';
import { APPS, HIDDEN, warm, type AppId } from './os/registry';
import { fill } from './os/docs';
import { MON, TUBE, PULL } from './layout';
import type { Engine, Pose, Sky, SkyChoice } from './engine';
import type { RoomData } from './types';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const D = JSON.parse($('room-data').textContent!) as RoomData;
const view = $<HTMLCanvasElement>('view'), tip = $('tip'), toastEl = $('toast'), hint = $('hint'), card = $('card'), screenEl = $('screen'), back = $('b-back'), quick = $<HTMLDialogElement>('quick'), load = $('load'), spots = $('spots'), foundEl = $('found');
const still = calm(), phone = Math.min(innerWidth, innerHeight) < 600, params = new URLSearchParams(location.search);
let E: Engine | null = null, mode: 'load' | 'room' | 'look' | 'fly' | 'desk' | 'hand' = 'load';

// ---------------------------------------------------------------- the monitor's own picture (what you see from across the room)
const scr = h('canvas', { width: '1024', height: '768' }), sg = scr.getContext('2d')!, wall = new Image(); let power = true;
// a picture of the real desktop (npm run room:stills makes it), or black when it has been turned off
function drawScreen() { sg.fillStyle = '#05070c'; sg.fillRect(0, 0, 1024, 768); if (power && wall.complete && wall.naturalWidth) sg.drawImage(wall, 0, 0, 1024, 768); }
const lcd = h('canvas', { width: '256', height: '96' }), lg = lcd.getContext('2d')!;
const pkt = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' }).format(new Date());
function drawClock() { lg.fillStyle = '#0a0b0d'; lg.fillRect(0, 0, 256, 96); lg.textAlign = 'center'; lg.font = '500 68px "Lucida Console", "Meadow Mono", monospace'; lg.fillStyle = 'rgba(120,255,160,.10)'; lg.fillText('88:88', 128, 72); lg.fillStyle = '#86e8a0'; lg.fillText(pkt(), 128, 72); lg.font = '500 13px "Lucida Console", "Meadow Mono", monospace'; lg.fillText('PKT', 232, 90); E?.clockDirty(); }

// ---------------------------------------------------------------- messages, cards
let tt = 0; const toast = (m: string) => { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = window.setTimeout(() => toastEl.classList.remove('on'), Math.max(2600, m.length * 62)); };
let focusBack: HTMLElement | null = null, after: (() => void) | null = null;
function openCard(title: string, kids: (Node | string | null)[], pose?: Pose) {
  focusBack = document.activeElement as HTMLElement; mode = 'look'; document.body.dataset.mode = 'look'; card.replaceChildren(h('header.tbar', null, h('h2', null, title), h('div.bs', null, h('button.cls', { type: 'button', title: 'Close', 'aria-label': 'Close', onclick: closeCard }))), h('div.cb', null, ...kids.filter(Boolean) as Node[])); card.hidden = false; requestAnimationFrame(() => card.classList.add('on')); toastEl.classList.remove('on'); hideTip(); if (E) E.unpan(); if (pose && E) void E.fly(aside(pose), 1.1); card.focus({ preventScroll: true }); sfx('paper');
}
let shutters: (() => void)[] = []; // put back when the card closes: a book, the 3D glasses
// a little more light on what is being looked at, until the card closes
const spot = (ids: string[], v = 0.3) => { E?.light(ids, v); shutters.push(() => E?.light(ids, 0)); };
function closeCard() { if (mode !== 'look') return; card.classList.remove('on'); shutters.forEach((f) => f()); shutters = []; setTimeout(() => { if (mode !== 'look') card.hidden = true; }, still ? 0 : 260); if (after) { const f = after; after = null; f(); return; } mode = 'room'; document.body.dataset.mode = 'room'; if (E) void E.fly(E.home(), 1.1); focusBack?.focus?.({ preventScroll: true }); }
// leave space for the card: to its left on a wide screen, above it on a phone
const aside = (q: Pose): Pose => { if (!E) return q; const d = Math.hypot(q.p[0] - q.l[0], q.p[1] - q.l[1], q.p[2] - q.l[2]), k = Math.tan((q.fov * Math.PI) / 360) * d; if (E.portrait()) { const f = 1.6, y = k * f * 0.5; return { p: [q.l[0] + (q.p[0] - q.l[0]) * f, q.l[1] + (q.p[1] - q.l[1]) * f - y, Math.min(2.5, q.l[2] + (q.p[2] - q.l[2]) * f)], l: [q.l[0], q.l[1] - y, q.l[2]], fov: q.fov }; } const s = innerWidth > 900 ? k * 0.42 : k * 0.3; return { p: [q.p[0] + s, q.p[1], q.p[2] + 0.12], l: [q.l[0] + s, q.l[1], q.l[2]], fov: q.fov }; };
const P = (...k: (string | Node)[]) => h('p', null, k), row = (...k: Node[]) => h('p.row', null, k), btn = (t: string, f: () => void, cls = 'cta line') => h('button', { type: 'button', class: cls, onclick: f }, t), a = (t: string, u: string, main = false) => link(t, u, main ? 'cta' : 'cta line');
const pdf = (t: string, u: string) => h('a.cta.line', { href: u, target: '_blank', rel: 'noopener' }, t);
const certCard = (i: number) => { const c = D.certs[i]; return h('div.cert', null, h('h3', null, c.title), P(`${c.result} · ${c.issuer} · ${c.when}`), c.detail ? h('p.dim', null, c.detail) : null, h('p.row', null, (c.files ?? []).map(([l, u]) => pdf(l + ' (PDF)', u)), c.verify ? a('Verify ↗', c.verify) : null, c.copyId ? btn('Copy ID', () => void copy(c.copyId!).then((ok) => toast(ok ? 'ID copied. Paste it on the verify page.' : c.copyId!))) : null)); };

// ---------------------------------------------------------------- every object: its name, and what happens
interface Thing { name: string; tip?: () => string; run: () => void; parts?: string[]; quiet?: boolean }
let napT = 0, quacks = 0, sips = 0, naps = 0, kicks = 0; const skies: SkyChoice[] = ['dusk', 'night', 'day', 'auto'];
const wig = (ids: string | string[], amt = 0.05) => E?.act(ids, 0.55, (m, k) => { m.rotation.z = Math.sin(k * 22) * amt * (1 - k); }), hop = (ids: string | string[], y = 0.03) => E?.act(ids, 0.5, (m, k, r) => { m.position.y = r.y + Math.abs(Math.sin(k * Math.PI * 2)) * y * (1 - k); });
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
const lampSwitch = () => { if (!E) return; E.setLamp(!E.lamp); sfx('lamp'); };
const things: Record<string, Thing> = {
  computer: { name: 'Computer', tip: () => (power ? 'Use the computer' : 'Turn it on'), run: () => void enter(undefined, undefined, true) },
  books: { name: 'Writeups shelf', tip: () => 'One book per writeup', run: () => openCard(`${D.writeups.length} writeups`, [P('Every book is a box I broke into, legally, and wrote up from first scan to fix. The colour and the gold marks are the difficulty, the letters at the foot say where the box is from. Take one off the shelf.'), h('ul.mini', null, D.writeups.slice(0, 6).map((w, i) => h('li', null, h('button', { type: 'button', onclick: () => showBook(i) }, h('b', null, w.title), h('span', null, `${w.platform} · ${w.level}`))))), row(btn('Browse them all', () => void enter('writeups'), 'cta'), btn('Surprise me', () => showBook(Math.floor(Math.random() * D.writeups.length))))], { p: [1.3, 1.62, 0.35], l: [1.33, 1.6, -1.25], fov: 42 }) },
  board: { name: 'Attack path board', run: () => openCard('How I test', [h('ol.steps', null, D.method.map((m) => h('li', null, h('b', null, m.name), h('span', null, m.title + '.')))), row(btn('Read each step', () => void enter('help', 'method'), 'cta'), pdf('Sample report', D.report))], { p: [-0.02, 1.8, 0.25], l: [-0.05, 1.82, -1.3], fov: 40 }) },
  cert: { name: 'Certificate', run: () => openCard('On paper', [certCard(0), h('p.row', null, btn('All certificates', () => void enter('certs')))], { p: [-0.95, 1.79, -0.42], l: [-0.985, 1.79, -1.3], fov: 40 }) },
  trophy: { name: 'Trophy', run: () => { hop('trophy', 0.05); sfx('win'); const i = D.certs.findIndex((c) => /1st/.test(c.result)); if (i >= 0) openCard('First place', [certCard(i)], { p: [0.87, 2.05, -0.35], l: [0.92, 2.03, -1.25], fov: 40 }); } },
  resume: { name: 'Résumé', run: () => openCard('Résumé', [P(D.statement), row(h('a.cta', { href: D.resume, download: '' }, 'Download PDF'), btn('Read it on the computer', () => void enter('resume')))], { p: [-0.6, 1.4, -0.22], l: [-0.64, 0.76, -0.68], fov: 40 }) },
  report: { name: 'Sample report', run: () => openCard('Sample report', [P('A full penetration test report for a made-up company. The main part is written for people who do not read code, and the appendix has the evidence for people who do.'), row(pdf('Report (PDF)', D.report), pdf('Technical appendix (PDF)', D.appendix))], { p: [-0.9, 1.35, -0.2], l: [-0.93, 0.76, -0.65], fov: 40 }) },
  phone: { name: 'Telephone', run: () => { sfx('ring'); wig('phone', 0.06); openCard('Say hello', [h('dl', null, D.facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])), row(h('a.cta', { href: `mailto:${D.email}` }, 'Email'), btn('Copy address', () => void copy(D.email).then((ok) => toast(ok ? 'Email address copied.' : D.email))), a('LinkedIn ↗', D.linkedin))], { p: [0.72, 1.2, -0.12], l: [0.8, 0.82, -0.98], fov: 40 }); } },
  rig: { name: 'AI rig', run: () => openCard('Local models, tested', [P('The machine that runs my open models. Everything stays on this card, and every model has to pass a test before I trust it with work.'), h('ul.mini', null, D.ai.drivers.map((d) => h('li', null, h('b', null, d.name), h('span', null, d.outcome)))), row(btn('See the test results', () => void enter('bench'), 'cta'), h('a', { href: '/ai/' }, 'The AI page'))], { p: [0.62, 1.02, -0.2], l: [1.4, 0.79, -1.05], fov: 42 }) },
  lamp: { name: 'Desk lamp', tip: () => (E?.lamp ? 'Lamp off' : 'Lamp on'), run: lampSwitch },
  switch: { name: 'String lights', parts: ['switch', 'string'], tip: () => (E?.strip ? 'String lights off' : 'String lights on'), run: () => { E?.setStrip(!E.strip); sfx('lamp'); } },
  window: { name: 'Window', parts: ['window', 'curtain'], tip: () => ({ dusk: 'Make it night', night: 'Make it day', day: skyPick === 'auto' ? 'Make it sunset' : 'Back to the real time' })[E?.sky ?? 'dusk'], run: () => { const at = E!.sky, n: SkyChoice = at === 'dusk' ? 'night' : at === 'night' ? 'day' : skyPick === 'auto' ? 'dusk' : 'auto'; setSky(n); toast(n === 'auto' ? `Back to the real sky. It is ${pkt()} in Pakistan.` : { dusk: 'Sunset over the rooftops. Someone is still flying a kite.', night: 'Night. The best hours for a quiet scan.', day: 'Morning. The report is due today.' }[n]); } },
  radio: { name: 'Radio', tip: () => (tape.on || deck.on ? 'Stop the tape' : 'Play a tape'), run: () => { wig('radio', 0.02); if (deck.on) { play(false); return; } if (tape.on) { closeDeck(); return; } putTape(tape.n >= 0 ? tape.n : 0); } },
  clock: { name: 'Clock', run: () => { const there = pkt(), here = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); toast(there === here ? `${there}. We are in the same time zone.` : `It is ${there} in Pakistan and ${here} where you are.`); } },
  chai: { name: 'Chai', run: () => { hop('chai', 0.025); toast(['Doodh patti, no sugar.', 'Still hot.', 'That was the good part of the cup.', 'Third cup. The scan is still running.', 'You have finished it. Someone will make more.'][Math.min(sips++, 4)]); } },
  duck: { name: 'Rubber duck', run: () => { sfx('quack'); E?.act('duck', 0.5, (m, k) => { const s = Math.sin(k * Math.PI * 3) * 0.22 * (1 - k); m.scale.set(1 + s, 1 - s, 1 + s); }); toast(++quacks > 4 ? 'It has heard enough about that one bug.' : ['Quack.', 'Explain the bug to it, out loud.', 'It says to check the input validation.', 'Not the USB kind.'][quacks - 1]); } },
  padlock: { name: 'Padlock and picks', tip: () => 'Pick it', run: () => void enter('lock') },
  bin: { name: 'Waste bin', run: () => { wig('bin', 0.05); sfx('paper'); void enter('bin'); } },
  poster: { name: 'Poster', run: () => { wig('poster', 0.015); toast('The whole job, in three words.'); } },
  stitch: { name: 'Cross-stitch', run: () => { wig('stitch', 0.04); toast('Home sweet localhost. Took longer than the site.'); } },
  drawer: { name: 'Old files drawer', tip: () => (pulled.has('drawer') ? 'Close the drawer' : 'Open the drawer'), run: () => { if (!pull('drawer')) return; openCard('Old files', [P('The previous version of this site lives in here. Nobody asked for it back, but it still runs.'), row(h('a.cta', { href: '/old/' }, 'Open the old site'))], { p: [1.02, 1.12, 0.12], l: [1.42, 0.46, -0.8], fov: 44 }); } },
  lower: { name: 'Locked drawer', tip: () => (pulled.has('lower') ? 'Close the drawer' : unlocked() ? 'Open the drawer' : 'Try the drawer'), run: () => { if (unlocked()) { if (pull('lower')) glasses(); return; } wig('lower', 0.004); sfx('error'); spot(['cabinet', 'lower', 'drawer'], 0.34); openCard('Locked', [P('Something in this room is configured properly after all.'), P('The lock has the same kind of pins as the padlock on the desk, next to the three picks. Open that one, and this drawer is no trouble.'), row(btn('Try the padlock', () => void enter('lock'), 'cta'))], { p: [1.0, 0.95, 0.12], l: [1.42, 0.24, -0.8], fov: 40 }); } },
  ldrawer: { name: 'Left desk drawer', tip: () => (pulled.has('ldrawer') ? 'Close the drawer' : 'Open the drawer'), run: () => { if (!pull('ldrawer')) return; const t = CASSETTES.findIndex((c) => c.hidden); openCard('Left drawer', [P('A backup, and a backup of the backup. Three pencils, all sharpened. Two batteries that may or may not still work.'), P('And a tape without a case. Somebody wrote on it: ', h('b', null, CASSETTES[t].label), '.'), row(btn('Play that tape', () => { closeCard(); found('tape4'); putTape(t); }, 'cta'))], { p: [-0.72, 1.17, 0.0], l: [-0.72, 0.6, -0.44], fov: 40 }); } },
  rdrawer: { name: 'Right desk drawer', tip: () => (pulled.has('rdrawer') ? 'Close the drawer' : 'Open the drawer'), run: () => { if (!pull('rdrawer')) return; openCard('Right drawer', [P('Keys, a torch, rubber bands, and a memory stick that has never been near this computer. You do not plug in a stick you found, not even your own.'), P('The green notebook is the good part.'), row(btn('Read the notebook', () => things.notebook.run(), 'cta'))], { p: [0.58, 1.17, 0.0], l: [0.58, 0.6, -0.44], fov: 40 }); } },
  notebook: { name: 'Notebook', tip: () => (pulled.has('rdrawer') ? 'Read the notebook' : ''), run: () => { if (!pulled.has('rdrawer')) pull('rdrawer'); found('notebook'); const L = D.writeups.filter((w) => w.steps).sort(() => Math.random() - 0.5).slice(0, 5); openCard('Things that worked', [P('One line for each box, the way in, from the writeups. Five of them at a time:'), h('ul.notes', null, L.map((w) => h('li', null, h('button', { type: 'button', onclick: () => showBook(D.writeups.indexOf(w)) }, w.title), h('span', null, w.steps!.join(', then ').replace(/, then ([^,]*)$/, ', then $1') + '.')))), row(btn('Another page', () => things.notebook.run()), btn('Close', closeCard))], { p: [0.6, 1.05, -0.2], l: [0.57, 0.62, -0.42], fov: 38 }); } },
  tape4: { name: 'Tape without a case', tip: () => (pulled.has('ldrawer') ? `Play "${CASSETTES[4].label}"` : ''), run: () => { if (!pulled.has('ldrawer')) pull('ldrawer'); found('tape4'); putTape(4); } },
  tapebox: { name: 'Box of tapes', parts: ['tapebox', 'tape0', 'tape1', 'tape2', 'tape3'], tip: () => 'Look through the tapes', run: () => openBox() },
  printer: { name: 'Printer', parts: ['printer', 'sheet', 'stand'], tip: () => 'Print something', run: () => printer() },
  now: { name: 'Whiteboard', tip: () => 'What is going on now', run: () => { spot(['now'], 0.3); const w = D.writeups[0], live = D.now.filter((x) => !x.until || Date.parse(x.until) > Date.now()); openCard('Now', [...live.map((x) => P(h('b', null, x.title), x.until ? `, until ${new Date(x.until).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}.` : '.')), w ? P('Newest writeup: ', h('b', null, w.title), `, ${w.platform}, ${w.level.toLowerCase()}, ${w.date}.`) : null, D.latest ? P('Last worked on: ', h('b', null, D.latest.name), '.') : null, h('p.dim', null, 'This board fills itself from the site, so it cannot forget to be updated.'), row(w ? btn('Take the writeup', () => showBook(0), 'cta') : h('span'), ...(D.latest ? [btn('Open the project', () => void enter('project', D.latest!.slug))] : []))], { p: [1.02, 1.56, -0.62], l: [2.15, 1.56, -0.66], fov: 42 }); } },
  ball: { name: 'Football', tip: () => 'Kick it', run: () => { sfx('kick'); setTimeout(() => sfx('bump'), 420); E?.act('ball', 1.7, (m, k, r) => { const s = k < 0.28 ? k / 0.28 : 1 - ((k - 0.28) / 0.72), e = k < 0.28 ? 1 - (1 - s) ** 2 : s * s * (3 - 2 * s); m.position.x = r.x + e * 0.42; m.rotation.z = -e * 0.42 / 0.108; m.position.y = r.y + Math.abs(Math.sin(k * 9)) * 0.03 * (1 - k); }); toast(['Off the table leg and back. Good first touch.', 'Two in a row.', 'The neighbours downstairs have started counting too.', 'Hat-trick.', 'Full time. Extra time is at the desk.'][Math.min(kicks++, 4)]); } },
  scarf: { name: 'Scarf', run: () => { wig('scarf', 0.02); toast('For match days. No club on it, so nobody has to argue.'); } },
  helm: { name: 'Great helm', tip: () => 'Look at the helmet', run: () => { E?.act('helm', 1.4, (m, k) => { m.rotation.y = Math.sin(k * Math.PI * 2) * 0.45 * (1 - k); }); sfx('drop'); openCard('Great helm', [P('Good protection, terrible view. Whoever wore one of these could stop a sword and still walk into a door, which is also how most firewalls work.'), P('There is a version of this site for people in armour: only text, no 3D, readable through a slit.'), row(h('a.cta', { href: '/minimal/' }, 'The plain version'))], { p: [1.12, 2.08, -0.42], l: [1.2, 2.06, -1.25], fov: 36 }); } },
  dimmer: { name: 'Dimmer', tip: () => (E?.quiet ? 'Turn the room back up' : 'Quiet mode'), run: () => { if (!E) return; const on = !E.quiet; setQuiet(on); sfx('lamp'); E.act('dimmer', 0.4, (m, k) => { m.rotation.z = 0; void k; }); toast(on ? 'Quiet. Everything is turned down, and nobody is asking you to click anything.' : 'Back to normal.'); } },
  pda: { name: 'Handheld', tip: () => 'Pick it up', run: () => { sfx('click'); void pickUp(); } },
  router: { name: 'Router', run: () => { wig('router', 0.03); toast('Guest network, own VLAN, no default password.'); } },
  jacket: { name: 'Jacket', parts: ['jacket', 'chair'], run: () => { E?.act(['jacket', 'chair'], 2.2, (m, k) => { m.rotation.y = Math.PI * 2 * (1 - (1 - k) ** 3); if (k >= 1) m.rotation.y = 0; }); toast('A windbreaker for the evening walk. It gets the good chair.'); } },
  keyboard: { name: 'Keyboard', run: () => { hop('keyboard', 0.012); for (let i = 0; i < 7; i++) setTimeout(() => sfx('key'), i * 70 + Math.random() * 40); toast('Escape is the green one. Always know your way out.'); } },
  mouse: { name: 'Mouse', run: () => { E?.act('mouse', 0.6, (m, k, r) => { m.position.x = r.x + Math.sin(k * 12) * 0.018 * (1 - k); }); sfx('click'); toast('It has a ball inside. Be gentle.'); } },
  note0: { name: 'Yellow note', tip: () => 'It says click me', run: () => void readNote('note0') }, note1: { name: 'Pink note', tip: () => 'Read the note', run: () => void readNote('note1') },
  plant: { name: 'Plant', run: () => { wig('plant', 0.05); toast('Watered on patch days, so about once a month.'); } }, cactus: { name: 'Cactus', run: () => { wig('cactus', 0.06); toast('Hardened by default.'); } },
  bed: { name: 'Bed', parts: ['bed', 'cushion'], run: () => { sfx('paper'); E?.act('cushion', 0.6, (m, k, r) => { m.position.y = r.y + Math.sin(k * Math.PI) * 0.07; m.rotation.z = Math.sin(k * Math.PI) * 0.25; }); toast(['Made this morning. That puts it ahead of the desk.', 'The cushion is load-bearing.', 'Most good ideas turn up here, about ten minutes after the light goes out.'][naps++ % 3]); } }, paper: { name: 'Crumpled paper', run: () => { hop('paper', 0.12); sfx('paper'); toast('A first draft. It said "critical" eleven times.'); } }, rug: { name: 'Rug', quiet: true, run: () => toast('Nothing under it. Good that you checked.') },
};
const owner = new Map<string, string>(); for (const [id, t] of Object.entries(things)) for (const p of t.parts ?? [id]) owner.set(p, id); owner.set('shelf', 'books'); owner.set('chair', 'jacket'); owner.set('cabinet', 'lower');

// ---------------------------------------------------------------- drawers. Each one slides out with what lies in it, and stays open until it is closed
const pulled = new Set<string>(), unlocked = () => Number(store.get('lock') ?? 0) > 0 || store.get('lock') === '0'; const WITH: Record<string, string[]> = { ldrawer: ['ldrawer', 'tape4'], rdrawer: ['rdrawer', 'notebook'], drawer: ['drawer'], lower: ['lower'] };
function pull(id: 'ldrawer' | 'rdrawer' | 'drawer' | 'lower') {
  const on = !pulled.has(id), v = id === 'ldrawer' || id === 'rdrawer' ? PULL.desk : PULL.cabinet; if (on) pulled.add(id); else pulled.delete(id); sfx('drawer'); E?.light(WITH[id], on ? (id === 'drawer' ? 0.28 : 0.62) : 0);
  E?.act(WITH[id], 0.7, (m, k, r) => { const e = on ? 1 - (1 - k) ** 3 : (1 - k) ** 3; m.position.set(r.x + v[0] * e, r.y, r.z + v[2] * e); });
  // the chair is in the way of the cabinet, so it rolls aside
  if (id === 'drawer' || id === 'lower') { const other = pulled.has(id === 'drawer' ? 'lower' : 'drawer'); if (!other) E?.act(['chair', 'jacket'], 0.9, (m, k, r) => { const e = on ? 1 - (1 - k) ** 3 : (1 - k) ** 3; m.position.set(r.x - 0.12 * e, r.y, r.z + 0.62 * e); m.rotation.y = 0.5 * e; }); } return on;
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
const deckEl = h('section', { id: 'deck', class: 'off', 'aria-label': 'Cassette player' }), dT = h('b'), dS = h('span'), dN = h('p.dim', { role: 'status' }), dK = h('div.k7', null, h('b'), h('span', null, h('i'), h('i'))), mT = h('span'); document.body.append(deckEl);
type Look = 'off' | 'full' | 'small'; let deckIs: Look = 'off'; const setDeck = (k: Look) => { deckIs = k; for (const c of ['off', 'full', 'small']) deckEl.classList.toggle(c, c === k); if (k !== 'full') deckEl.style.cssText = ''; document.body.classList.toggle('tape', k === 'full'); };
const deckPlays = () => (tape.n < 0 ? deck.on : tape.on), playPause = () => { if (tape.n < 0) play(!deck.on); else tape.toggle(); }, step = (d: number) => (tape.n < 0 ? play(true, deck.tape + d) : tape.go(d));
const key = (label: string, d: string, run: () => void) => h('button', { type: 'button', title: label, 'aria-label': label, onclick: run, html: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>` }), PLAY = 'M4 2.5v11L13.5 8z', PAUSE = 'M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z', NEXT = 'M11 2.5h2v11h-2zM2.5 2.5v11l8-5.5z', CROSS = 'M4.1 2.7 8 6.6l3.9-3.9 1.4 1.4L9.4 8l3.9 3.9-1.4 1.4L8 9.4l-3.9 3.9-1.4-1.4L6.6 8 2.7 4.1z', LOUD = 'M1.5 5.5h3L8.5 2v12l-4-3.5h-3zM10.4 5.2a4 4 0 0 1 0 5.6l1 1a5.4 5.4 0 0 0 0-7.6z', MUTE = 'M1.5 5.5h3L8.5 2v12l-4-3.5h-3zM10.2 6.2l1-1 1.6 1.7 1.6-1.7 1 1-1.7 1.8 1.7 1.8-1 1-1.6-1.7-1.6 1.7-1-1 1.7-1.8z', dP = key('Pause', PAUSE, playPause), mP = key('Pause', PAUSE, playPause);
// the volume is the one of the computer, so it is the same everywhere in the room
let before = 0.55; const vI = h('input', { type: 'range', min: '0', max: '100', 'aria-label': 'Volume', oninput: () => vol.set(Number(vI.value) / 100) }), vB = key('Mute', LOUD, () => { if (vol.get() > 0) { before = vol.get(); vol.set(0); } else vol.set(before); }), paintVol = () => { const v = Math.round(vol.get() * 100); vI.value = String(v); vI.style.setProperty('--v', `${v}%`); vB.querySelector('path')!.setAttribute('d', v ? LOUD : MUTE); vB.title = v ? 'Mute' : 'Sound on'; vB.setAttribute('aria-label', vB.title); }; mix.on(paintVol); paintVol();
const strip = h('header.tbar', null, h('i.reel'), h('h2', null, 'Cassette player'), h('div.bs', null, h('button.min', { type: 'button', title: 'Minimise, the music goes on', 'aria-label': 'Minimise, the music goes on', onclick: () => { setDeck('small'); open1.focus({ preventScroll: true }); } }), h('button.cls', { type: 'button', title: 'Close and stop', 'aria-label': 'Close and stop the music', onclick: () => closeDeck() })));
const open1 = h('button.op', { type: 'button', title: 'Open the cassette player', onclick: () => setDeck('full') }, h('i.reel'), mT), task = h('div.task1', null, open1, mP, key('Next', NEXT, () => step(1)), key('Stop the music', CROSS, () => closeDeck()));
deckEl.append(h('div.fullw', null, strip, h('div.pl1', null, dK, h('div', null, dT, dS, h('div.ctl', null, key('Previous', 'M3 2.5h2v11H3zM13.5 2.5v11L5.5 8z', () => step(-1)), dP, key('Next', NEXT, () => step(1)), key('Stop', 'M3 3h10v10H3z', () => closeDeck())), h('div.vol', null, vB, vI))), dN), task);
// it can be moved out of the way by its title bar
strip.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('button')) return; const b = deckEl.getBoundingClientRect(), dx = e.clientX - b.left, dy = e.clientY - b.top; strip.setPointerCapture(e.pointerId); const lim = (v: number, max: number) => `${Math.max(4, Math.min(max - 4, v))}px`, go = (m: PointerEvent) => { deckEl.style.cssText = `left:${lim(m.clientX - dx, innerWidth - b.width)};top:${lim(m.clientY - dy, innerHeight - b.height)};right:auto;bottom:auto`; }, end = () => { strip.removeEventListener('pointermove', go); }; strip.addEventListener('pointermove', go); strip.addEventListener('pointerup', end, { once: true }); strip.addEventListener('pointercancel', end, { once: true }); });
addEventListener('resize', () => { deckEl.style.cssText = ''; });
const paintDeck = () => { const c = tape.cassette, on = deckPlays(); if (tape.n >= 0 && deckIs === 'off') setDeck((mode === 'room' || mode === 'look') && innerWidth > 700 ? 'full' : 'small');
  dT.textContent = tape.real ? tape.now!.title : c ? c.name : TAPES[deck.tape].name; mT.textContent = dT.textContent; dS.textContent = tape.real ? tape.now!.by : 'Room music, written while it plays'; dK.style.cssText = c ? `--p:${c.paper};--i:${c.ink}` : '--p:#f2ead2;--i:#23262b'; dK.querySelector('b')!.textContent = c ? c.label : 'mix'; dK.classList.toggle('on', on);
  for (const x of [dP, mP]) { x.querySelector('path')!.setAttribute('d', on ? PAUSE : PLAY); x.title = on ? 'Pause' : 'Play'; x.setAttribute('aria-label', x.title); } deckEl.classList.toggle('on', on); dN.textContent = tape.note; dN.hidden = !tape.note; if (tape.n < 0 && !deck.on && deckIs !== 'off') setDeck('off'); };
tape.watch(paintDeck); onDeck(paintDeck);
function putTape(i: number, song?: number) { if (away()) return; const id = `tape${i}`; sfx('deck'); E?.act(id, 0.5, (m, k, r) => { m.position.y = r.y + Math.sin(k * Math.PI) * 0.05; }); wig('radio', 0.015); found('radio'); if (i === 4) found(id); tape.open(i, song); }
function closeDeck() { setDeck('off'); if (tape.n >= 0) tape.stop(); else if (deck.on) play(false); }
// the box by the radio: pick a tape the way you pick up the résumé
function openBox() {
  sfx('drawer'); let at = tape.n >= 0 && !tape.cassette.hidden ? tape.n : 0; const list = h('div.tapes'), paint = () => { if (tape.n >= 0 && !tape.cassette.hidden) at = tape.n; const c = CASSETTES[at]; list.replaceChildren(h('div.k7s', null, tape.list.map((x) => { const i = CASSETTES.indexOf(x), now = tape.n === i; return h('button.k7', { type: 'button', class: `k7${now && tape.on ? ' on' : ''}${i === at ? ' at' : ''}`, style: `--p:${x.paper};--i:${x.ink}`, 'aria-label': now && tape.on ? `Pause ${x.name}` : `Play ${x.name}`, onclick: () => { if (now) tape.toggle(); else putTape(i); } }, h('b', null, x.label), h('span', null, h('i'), h('i'))); })),
    h('div.tracks', null, h('div.trackh', { 'aria-hidden': 'true' }, h('span', null, 'Song'), h('span', null, 'Artist')), h('ol', { 'aria-label': `Songs on ${c.name}` }, c.songs.map((x, k) => h('li', null, x.file ? h('button', { type: 'button', class: tape.n === at && tape.song === k ? 'on' : '', onclick: () => putTape(at, k) }, h('b', null, x.title), h('span', null, x.by)) : h('a', { href: songUrl(x), target: '_blank', rel: 'noopener', title: `Hear ${x.title} on Spotify` }, h('b', null, x.title), h('span', null, x.by))))))); };
  paint(); shutters.push(tape.watch(paint)); openCard('Box of tapes', [P('What I listen to. Press a tape to play it.'), list], { p: [-0.58, 1.12, -0.36], l: [-0.66, 0.815, -0.915], fov: 38 });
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
const STICK = { note0: { at: [0.262, 0.4, 0.212], text: ['click', 'me'] }, note1: { at: [-0.258, 0.2, 0.212], text: ['scope', 'first'] } } as const;
async function readNote(id: 'note0' | 'note1', back?: () => void) {
  const desk0 = mode === 'desk' || !!after; if (mode === 'fly' || mode === 'load') return; found(id); const n = STICK[id], w = ago(), [x, y, z] = n.at, pose: Pose = { p: w(x * 1.05, y + 0.02, z + 0.42), l: w(x, y, z), fov: 34 };
  const paper = (cls: string, l: readonly string[]) => h('div.sticky', { class: 'sticky ' + cls }, l.map((t) => h('span', null, t))), kids: (Node | null)[] = [];
  if (id === 'note1') kids.push(paper('pink', n.text), P('Two words, stuck where nobody would ever think to look. Every office has one of these.'), P('No name on it, and it does not say what it opens.'));
  else kids.push(paper('yellow flip', ['click', 'me']), paper('yellow back', ['well done.', 'now read the', 'pink one']), P('You clicked it. Good instinct, although a stranger\'s note is exactly how people get caught.'), P('You are a guest on this computer. Somebody else is not.'));
  const home1 = desk0 ? btn(screenEl.querySelector('.logon') ? 'Back to the log-on screen' : 'Back to the computer', closeCard, 'cta') : btn('Turn on the computer', () => { card.hidden = true; void enter(); }, 'cta'); kids.push(row(home1, ...(id === 'note0' ? [btn('Read the pink note', () => { void readNote('note1'); })] : [])));
  // from the desk: put the screen away, look at the note, and come back to exactly the same screen
  if (mode === 'desk') { hideDesk(); after = () => showDesk(back); }
  openCard(id === 'note0' ? 'The yellow note' : 'The pink note', kids, pose);
}
function hideDesk() { if (!E) return; E.resume(); screenEl.classList.remove('on'); screenEl.hidden = tube.hidden = true; back.hidden = true; wideBtn.hidden = true; document.body.classList.remove('wide-os'); }
function showDesk(then?: () => void) { const on = () => { mode = 'desk'; document.body.dataset.mode = 'desk'; screenEl.hidden = false; placeScreen(); back.hidden = false; requestAnimationFrame(() => screenEl.classList.add('on')); then?.(); setTimeout(() => { if (mode === 'desk') E?.pause(); }, 900); }; card.hidden = true; if (!E) { on(); return; } mode = 'fly'; document.body.dataset.mode = 'fly'; void E.fly(E.parked(), 0.9).then(on); }

// ---------------------------------------------------------------- keeping count of what has been found
const seen = new Set((store.get('found') ?? '').split(',').filter((x) => x in things)); const total = Object.keys(things).length;
const paintFound = () => { foundEl.textContent = seen.size ? `${seen.size} of ${total} things found` : touch() ? 'Drag to look around. Tap anything.' : 'Or look around. Most things here react.'; };
function found(id: string) { if (seen.has(id)) return; seen.add(id); store.set('found', [...seen].join(',')); paintFound(); if (seen.size === total) setTimeout(() => toast('That is everything. Full coverage, no findings missed.'), 3200); }
function use(id: string) { const t = things[id]; if (!t) return; found(id); hint.classList.add('used'); t.run(); if (px || py) showTip(id); /* pressed from the keyboard there is no pointer to stand next to */ }

// ---------------------------------------------------------------- pointer
let hot: string | null = null, book = -1, px = 0, py = 0;
const showTip = (id: string | null, extra = '') => { if (!id || mode !== 'room' || touch()) { hideTip(); return; } const t = things[id]; tip.textContent = extra || (t.tip ? t.tip() : t.name); tip.classList.add('on'); tip.style.transform = `translate(${Math.min(innerWidth - tip.offsetWidth - 10, px + 16)}px, ${Math.max(8, py - 34)}px)`; };
const hideTip = () => tip.classList.remove('on');
function aim(x: number, y: number) {
  if (E && mode === 'desk') { const q = E.pick(x, y)?.id, on = q === 'note0' || q === 'note1'; view.style.cursor = on ? 'pointer' : ''; return; } if (!E || mode !== 'room') return; const p = E.pick(x, y), id = p ? owner.get(p.id) ?? null : null; const b = id === 'books' && p!.id === 'books' ? p!.book : -1;
  if (id !== hot || b !== book) { hot = id; book = b; E.hover(id ? things[id].parts ?? [id, ...(id === 'jacket' ? ['chair'] : [])] : [], b); view.style.cursor = id ? 'pointer' : ''; } const w = b >= 0 ? D.writeups[b] : null; showTip(id, w ? `${w.title} · ${w.level}` : '');
}
let raf = 0; view.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; if (drag) { const dx = e.clientX - drag.x; if (Math.abs(e.clientX - drag.x0) > 7) drag.moved = true; if (drag.moved) { E?.pan(-dx * 0.0032 * (innerWidth < 700 ? 1.25 : 0.8)); drag.x = e.clientX; } return; } if (e.pointerType === 'touch') return; E?.point((px / innerWidth) * 2 - 1, (py / innerHeight) * 2 - 1); if (!raf) raf = requestAnimationFrame(() => { raf = 0; aim(px, py); }); });
let drag: { x: number; x0: number; moved: boolean } | null = null;
view.addEventListener('pointerdown', (e) => { if (mode === 'look') { closeCard(); return; } if (mode === 'desk' && E) { const q = E.pick(e.clientX, e.clientY)?.id; if (q === 'note0' || q === 'note1') void readNote(q); return; } if (mode !== 'room') return; px = e.clientX; py = e.clientY; drag = { x: e.clientX, x0: e.clientX, moved: false }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (!d || d.moved || mode !== 'room' || !E) return; const p = E.pick(e.clientX, e.clientY), id = p ? owner.get(p.id) : null; if (!id) return; if (id === 'books' && p!.book >= 0) { showBook(p!.book); return; } if (e.pointerType === 'touch') { E.hover(things[id].parts ?? [id]); setTimeout(() => E?.hover([]), 500); } use(id); });
view.addEventListener('pointercancel', () => { drag = null; }); view.addEventListener('pointerleave', () => { hideTip(); E?.hover([]); hot = null; });
// the same objects as a list of buttons, for the keyboard and for screen readers
spots.append(h('p', null, 'In this room'), h('ul', null, Object.entries(things).filter(([id]) => id !== 'tape4' && id !== 'notebook').map(([id, t]) => h('li', null, h('button', { type: 'button', onclick: () => use(id), onfocus: () => { if (mode === 'room') E?.hover(t.parts ?? [id]); }, onblur: () => E?.hover([]) }, t.name)))));

// ---------------------------------------------------------------- walking up to the monitor and back
let wideOn = false; const wideBtn = $('b-wide');
const setWide = (on: boolean) => { wideOn = on; store.set('wide', on ? '1' : '0'); placeScreen(); };
const hooks: Hooks = { sky: { get: () => skyPick, now: () => nowSky(), set: setSky }, air: { rain: rainPick, setRain, quiet: () => store.get('quiet') === '1', setQuiet }, wide: { get: () => screenEl.classList.contains('filled'), set: setWide }, leave: () => void leave(), off: () => { power = false; drawScreen(); E?.screenDirty(); void leave(); }, found: () => Object.entries(things).map(([id, t]) => [id, t.name, seen.has(id)] as [string, string, boolean]), resetFound: () => { seen.clear(); store.set('found', ''); paintFound(); }, note: (f) => void readNote('note1', f), room: { lamp: (on) => E?.setLamp(on), tint: (c) => { store.set('tint', c); tint(c); }, strip: (on) => E?.setStrip(on), get: () => (E ? { lamp: E.lamp, strip: E.strip, tint: store.get('tint') ?? 'warm' } : null) } }, os = createOs(screenEl, D, hooks);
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
  screenEl.style.cssText = glass ? fit(r!) : ''; tube.hidden = !glass; wideBtn.hidden = mode !== 'desk' || small || !E || E.portrait(); wideBtn.querySelector('span')!.textContent = glass ? 'Bigger screen' : 'Back to the monitor'; os.layout();
}
wideBtn.addEventListener('click', () => { setWide(!wideOn); });
let early = null as [AppId?, string?] | null; // asked for before the room was ready: done as soon as it is
async function enter(app?: AppId, arg?: string, pc = false) {
  if (mode === 'hand' || (phone && !pc)) { void pickUp(app, arg); return; } if (mode === 'desk' || mode === 'fly') { if (app) os.open(app, arg); return; } if (mode === 'load') { early = [app, arg]; return; } const fromCard = mode === 'look'; mode = 'fly'; document.body.dataset.mode = 'fly'; hideTip(); toastEl.classList.remove('on'); card.classList.remove('on'); card.hidden = true; found('computer'); E?.hover([]); hot = null; shutters.forEach((f) => f()); shutters = []; if (deckIs === 'full') setDeck('small');
  if (E) { E.still(true); E.unpan(); sfx('click'); await E.fly(E.parked(), fromCard ? 1.3 : 1.7); }
  desk(!!app, app, arg);
}
function desk(quickBoot: boolean, app?: AppId, arg?: string) { mode = 'desk'; power = true; document.body.dataset.mode = 'desk'; wideOn = store.get('wide') === '1'; screenEl.hidden = false; placeScreen(); back.hidden = false; requestAnimationFrame(() => screenEl.classList.add('on')); void os.start(quickBoot, app, arg); setTimeout(() => { if (mode === 'desk') E?.pause(); }, 900); }
async function leave() {
  if (mode !== 'desk') return; if (!E) { location.href = '/'; return; } mode = 'fly'; document.body.dataset.mode = 'fly'; E.resume(); screenEl.classList.remove('on'); back.hidden = true; wideBtn.hidden = true; document.body.classList.remove('wide-os'); sfx('close'); await new Promise((r) => setTimeout(r, still ? 0 : 180)); screenEl.hidden = tube.hidden = true; await E.fly(E.home(), 1.6); E.still(false); mode = 'room'; document.body.dataset.mode = 'room'; $('b-enter').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- the handheld: what a phone opens instead of the computer, and what lies on the desk for everybody
const handEl = h('section', { id: 'screen-hand', 'aria-label': 'The handheld', hidden: true }); tube.after(handEl); let hand: ReturnType<typeof createPocket> | null = null;
// both are dressed by the same style sheet, which knows them as #screen: the one in use carries that name
const trade = (to: HTMLElement, from: HTMLElement, spare: string) => { from.id = spare; to.id = 'screen'; };
async function pickUp(app?: AppId, arg?: string) {
  if (mode === 'hand') { if (app) hand!.open(app, arg); return; } if (mode === 'fly' || mode === 'desk') return; const loading = mode === 'load'; mode = 'hand'; document.body.dataset.mode = 'hand'; hideTip(); toastEl.classList.remove('on'); card.classList.remove('on'); card.hidden = true; found('pda'); E?.hover([]); hot = null; shutters.forEach((f) => f()); shutters = []; if (deckIs === 'full') setDeck('small');
  hand ??= createPocket(handEl, D, { ...hooks, leave: () => void putDown(), off: () => void putDown(), computer: () => void putDown().then(() => enter(undefined, undefined, true)) }); if (params.has('dev')) Object.assign(window, { os: hand }); if (!E && !loading) hand.noRoom();
  trade(handEl, screenEl, 'screen-pc'); handEl.hidden = false; const m = E?.meshes.get('pda'); if (m) m.visible = false; if (E) { E.still(true); E.unpan(); void E.fly(phone ? { p: [0.6, 1.2, -0.12], l: [0.56, 0.78, -0.66], fov: 46 } : E.home(), 0.9); }
  void handEl.offsetWidth; handEl.classList.add('on'); sfx('paper'); await hand.start(true, app, arg); handEl.querySelector<HTMLElement>('.win.on')?.focus({ preventScroll: true }); setTimeout(() => { if (mode === 'hand') E?.pause(); }, 1100);
}
async function putDown() {
  if (mode !== 'hand') return; if (!E) { if (!document.body.classList.contains('flat')) { mode = 'load'; document.body.dataset.mode = 'load'; handEl.classList.remove('on'); handEl.hidden = true; trade(screenEl, handEl, 'screen-hand'); return; } location.href = lean ? '/room/?room' : '/'; return; } mode = 'fly'; document.body.dataset.mode = 'fly'; (document.activeElement as HTMLElement | null)?.blur(); E.resume(); handEl.classList.remove('on'); sfx('close');
  const m = E.meshes.get('pda'); if (m) m.visible = true; hop('pda', 0.03); await Promise.all([E.fly(E.home(), 1.1), new Promise((r) => setTimeout(r, still ? 0 : 340))]); handEl.hidden = true; trade(screenEl, handEl, 'screen-hand'); if (params.has('dev')) Object.assign(window, { os }); E.still(false); mode = 'room'; document.body.dataset.mode = 'room'; $('b-enter').focus({ preventScroll: true });
}
handEl.addEventListener('click', (e) => { if (e.target === handEl) hand?.put(); });

// ---------------------------------------------------------------- page controls
const bs = $('b-sound'), paintSound = () => { bs.setAttribute('aria-pressed', String(sound.on)); bs.classList.toggle('off', !sound.on); }; bs.addEventListener('click', () => sound.set(!sound.on)); onDeck(paintSound); paintSound();
if (phone) $('b-enter').textContent = 'Pick up the handheld'; $('b-enter').addEventListener('click', () => void enter()); back.addEventListener('click', () => void leave());
$('b-quick').addEventListener('click', () => { quick.showModal(); sfx('paper'); }); quick.addEventListener('click', (e) => { if (e.target === quick) quick.close(); });
// the same two choices as System Restore on the computer, for when the computer itself is what looks wrong
$('reset').querySelector('button')!.addEventListener('click', () => {
  const go = (k: 'settings' | 'all') => () => { wipe(k); location.replace('/room/'); }, was = [...$('reset').childNodes]; $('reset').replaceChildren(h('span', null, 'Settings only puts back colours, sound, light and layout. Everything also removes your files, lab progress, scores and found items for good.'), h('span.row', null, btn('Settings only', go('settings')), btn('Everything', go('all')), btn('Cancel', () => $('reset').replaceChildren(...was)))); $('reset').querySelector<HTMLElement>('.cta')?.focus();
});
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || quick.open) return; if (mode === 'look') closeCard(); else if (mode === 'desk' && !os.escape()) void leave(); else if (mode === 'hand' && !hand!.escape()) hand!.put(); });
setInterval(drawClock, 5000);

// ---------------------------------------------------------------- start
const want = params.get('open'), OLD: Record<string, AppId> = { about: 'welcome', desktop: 'welcome', terminal: 'cmd', tape: 'media', honey: 'mines', trash: 'bin', settings: 'control', notes: 'notepad', method: 'help', ai: 'bench' };
// ?open=resume, ?open=labs/parcel, ?open=writeups/some-slug. Names from the first version of this page still work
const deep = (): [AppId, string?] | null => { if (!want) return null; const m = want.match(/^(writeups|projects|labs)[:/]([\w.-]+)$/); if (m) return m[1] === 'labs' ? ['labs', m[2]] : m[1] === 'projects' ? ['project', m[2]] : ['reader', `${m[1]}/${m[2]}`]; if (want in OLD) return [OLD[want], want === 'method' || want === 'ai' ? want : undefined]; return want in APPS && !HIDDEN.includes(want as AppId) ? [want as AppId] : null; };
wall.onload = () => { drawScreen(); E?.screenDirty(); }; document.documentElement.dataset.sky = store.get('sky') || 'dusk'; wall.src = '/room/screen.webp'; paintFound(); document.body.dataset.mode = 'load'; if (still) document.body.classList.add('still');
// no WebGL (or it failed): the desktop is plain HTML and does not need it
function flat(why: unknown) {
  console.info('3D is not available here, opening the desktop instead.', why); E = null; document.body.classList.add('flat'); back.querySelector('.wide')!.textContent = 'Back to the site'; os.noRoom(); back.querySelector('.slim')!.textContent = 'Site'; addEventListener('resize', placeScreen); card.hidden = true;
  if (mode === 'hand') { hand!.noRoom(); return; } if (mode === 'desk') { placeScreen(); return; } const d = deep(); if (phone || want === 'handheld') { mode = 'room'; void pickUp(d?.[0], d?.[1]); return; } desk(true, d?.[0] ?? 'welcome', d?.[1]);
}
// on a phone nobody has to wait for the room: the handheld is ready long before it
const lean = phone && !params.has('room') && !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData, soon = $('b-early'); if (phone) setTimeout(() => { if (mode === 'load') soon.hidden = false; }, 1200); soon.addEventListener('click', () => { load.classList.add('bye'); void pickUp(); });
const doneLoading = () => { load.classList.add('bye'); setTimeout(() => load.remove(), 700); };
try {
  // ask for WebGL 2 before fetching the 3D code at all
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe || params.has('flat')) throw new Error('no WebGL 2'); if (lean) throw new Error('the browser is set to save data'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const texts = ['Opening the door', 'Finding the light switch', 'Putting the books back', 'Making chai']; const { createEngine, skyNow } = await import('./engine');
  E = await createEngine(view, D, { calm: still, phone, force: params.has('motion'), screen: scr, clock: lcd, onProgress: (p) => { $('load-b').style.clipPath = `inset(0 ${100 - Math.min(1, p) * 100}% 0 0)`; $('load-t').textContent = texts[Math.min(3, Math.floor(p * 4))]; } });
  if (params.has('dev')) Object.assign(window, { E });
  E.onresize = () => { if (mode === 'desk' && E) { E.snapTo(E.parked()); E.resume(); placeScreen(); setTimeout(() => { if (mode === 'desk') E?.pause(); }, 300); } else if (mode === 'room' && E) E.snapTo(E.home()); }; E.level01 = level; drawScreen(); E.screenDirty(); drawClock(); realSky = skyNow; { const s = store.get('sky') as SkyChoice; setSky(s && skies.includes(s) ? s : 'auto', false); if (store.get('tint')) tint(store.get('tint')!); setRain(rainPick(), false); if (store.get('quiet') === '1') setQuiet(true); }
  if (params.has('sky') && skies.includes(params.get('sky') as Sky)) setSky(params.get('sky') as Sky, false);
  const d = deep(); if ((mode as string) === 'hand') { void E.begin(); E.snapTo(E.home()); E.still(true); const m = E.meshes.get('pda'); if (m) m.visible = false; doneLoading(); setTimeout(() => { if (mode === 'hand') E?.pause(); }, 1500); }
  else if ((d && phone) || want === 'handheld') { void E.begin(); E.snapTo(E.home()); doneLoading(); mode = 'room'; void pickUp(d?.[0], d?.[1]); }
  else if (d) { E.snapTo(E.parked()); void E.begin(); E.snapTo(E.parked()); E.still(true); doneLoading(); desk(true, d[0], d[1]); }
  else { const go = E.begin(); view.classList.add('on'); doneLoading(); mode = 'room'; document.body.dataset.mode = 'room'; { const q = early as [AppId?, string?] | null; if (q) void enter(...q); } await go; if (params.has('at') && params.get('at')! in things) use(params.get('at')!); }
  view.classList.add('on');
} catch (err) { doneLoading(); flat(err); }
view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const lost = E; lost?.pause(); view.classList.remove('on'); flat('the graphics context was lost'); });
document.documentElement.dataset.ready = '1';
// the visitor is still looking around the room: a good moment to fetch the computer's programs
setTimeout(() => void warm().then(() => fill([...D.projects.filter((p) => p.slug).map((p) => 'projects/' + p.slug), ...D.writeups.slice(0, 16).map((x) => 'writeups/' + x.slug)])), 400);
