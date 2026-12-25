// The page: loads the room, connects every object to something it does, and hands over to the computer when the
// visitor walks up to the monitor. Without WebGL the desktop still works on its own.
import { h, link, copy, store, calm, touch, wipe } from './ui';
import { sfx, sound, play, deck, level, onDeck } from './audio';
import { createOs, type Os } from './os/shell';
import { APPS, HIDDEN, warm, type AppId } from './os/registry';
import { fill } from './os/docs';
import { MON, TUBE } from './layout';
import type { Engine, Pose, Sky } from './engine';
import type { RoomData } from './types';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const D = JSON.parse($('room-data').textContent!) as RoomData;
const view = $<HTMLCanvasElement>('view'), tip = $('tip'), toastEl = $('toast'), hint = $('hint'), card = $('card'), screenEl = $('screen'), back = $('b-back'), quick = $<HTMLDialogElement>('quick'), load = $('load'), spots = $('spots'), foundEl = $('found');
const still = calm(), phone = Math.min(innerWidth, innerHeight) < 600, params = new URLSearchParams(location.search);
let E: Engine | null = null, mode: 'load' | 'room' | 'look' | 'fly' | 'desk' = 'load';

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
  focusBack = document.activeElement as HTMLElement; mode = 'look'; document.body.dataset.mode = 'look'; card.replaceChildren(h('button.x', { type: 'button', 'aria-label': 'Close', onclick: closeCard }, '×'), h('h2', null, title), ...kids.filter(Boolean) as Node[]); card.hidden = false; requestAnimationFrame(() => card.classList.add('on')); toastEl.classList.remove('on'); hideTip(); if (E) E.unpan(); if (pose && E) void E.fly(aside(pose), 1.1); card.focus({ preventScroll: true }); sfx('paper');
}
function closeCard() { if (mode !== 'look') return; card.classList.remove('on'); setTimeout(() => { if (mode !== 'look') card.hidden = true; }, still ? 0 : 260); if (after) { const f = after; after = null; f(); return; } mode = 'room'; document.body.dataset.mode = 'room'; if (E) void E.fly(E.home(), 1.1); focusBack?.focus?.({ preventScroll: true }); }
// leave space for the card: to its left on a wide screen, above it on a phone
const aside = (q: Pose): Pose => { if (!E) return q; const d = Math.hypot(q.p[0] - q.l[0], q.p[1] - q.l[1], q.p[2] - q.l[2]), k = Math.tan((q.fov * Math.PI) / 360) * d; if (E.portrait()) { const f = 1.6, y = k * f * 0.5; return { p: [q.l[0] + (q.p[0] - q.l[0]) * f, q.l[1] + (q.p[1] - q.l[1]) * f - y, Math.min(2.5, q.l[2] + (q.p[2] - q.l[2]) * f)], l: [q.l[0], q.l[1] - y, q.l[2]], fov: q.fov }; } const s = innerWidth > 900 ? k * 0.42 : k * 0.3; return { p: [q.p[0] + s, q.p[1], q.p[2] + 0.12], l: [q.l[0] + s, q.l[1], q.l[2]], fov: q.fov }; };
const P = (...k: (string | Node)[]) => h('p', null, k), row = (...k: Node[]) => h('p.row', null, k), btn = (t: string, f: () => void, cls = 'cta line') => h('button', { type: 'button', class: cls, onclick: f }, t), a = (t: string, u: string, main = false) => link(t, u, main ? 'cta' : 'cta line');
const pdf = (t: string, u: string) => h('a.cta.line', { href: u, target: '_blank', rel: 'noopener' }, t);
const certCard = (i: number) => { const c = D.certs[i]; return h('div.cert', null, h('h3', null, c.title), P(`${c.result} · ${c.issuer} · ${c.when}`), c.detail ? h('p.dim', null, c.detail) : null, h('p.row', null, (c.files ?? []).map(([l, u]) => pdf(l + ' (PDF)', u)), c.verify ? a('Verify ↗', c.verify) : null, c.copyId ? btn('Copy ID', () => void copy(c.copyId!).then((ok) => toast(ok ? 'ID copied. Paste it on the verify page.' : c.copyId!))) : null)); };

// ---------------------------------------------------------------- every object: its name, and what happens
interface Thing { name: string; tip?: () => string; run: () => void; parts?: string[]; quiet?: boolean }
let napT = 0, quacks = 0, sips = 0, drawer = false; const skies: Sky[] = ['dusk', 'night', 'day'];
const wig = (ids: string | string[], amt = 0.05) => E?.act(ids, 0.55, (m, k) => { m.rotation.z = Math.sin(k * 22) * amt * (1 - k); }), hop = (ids: string | string[], y = 0.03) => E?.act(ids, 0.5, (m, k, r) => { m.position.y = r.y + Math.abs(Math.sin(k * Math.PI * 2)) * y * (1 - k); });
const setSky = (s: Sky, keep = true) => { if (keep) store.set('sky', s); E?.setSky(s); if (mode === 'desk' && E) { E.resume(); clearTimeout(napT); napT = window.setTimeout(() => { if (mode === 'desk') E?.pause(); }, 2600); } document.documentElement.dataset.sky = s; };
// the string lights can change colour, but only the Administrator's Room Remote offers it
const TINTS: Record<string, [number, number, number]> = { warm: [1, 0.56, 0.22], ice: [0.35, 0.72, 1.1], rose: [1.1, 0.3, 0.55], lime: [0.4, 1, 0.3], violet: [0.68, 0.36, 1.2] }; let partyT = 0;
const tint = (c: string) => { clearInterval(partyT); if (c === 'party' && !still) { const L = Object.values(TINTS); let i = 0; partyT = window.setInterval(() => { if (mode !== 'desk' && !document.hidden) E?.stripTint(L[i++ % L.length]); }, 520); } E?.stripTint(TINTS[c] ?? TINTS.warm); };
const lampSwitch = () => { if (!E) return; E.setLamp(!E.lamp); sfx('lamp'); };
const things: Record<string, Thing> = {
  computer: { name: 'Computer', tip: () => (power ? 'Use the computer' : 'Turn it on'), run: () => void enter() },
  books: { name: 'Writeups shelf', tip: () => 'One book per writeup', run: () => openCard(`${D.writeups.length} writeups`, [P('Every book is a box I broke into, legally, and wrote up from first scan to fix. The colour is the difficulty, and new ones land on the shelf by themselves.'), h('ul.mini', null, D.writeups.slice(0, 6).map((w) => h('li', null, h('button', { type: 'button', onclick: () => void enter('reader', 'writeups/' + w.slug) }, h('b', null, w.title), h('span', null, `${w.platform} · ${w.level}`))))), row(btn('Browse them all', () => void enter('writeups'), 'cta'))], { p: [1.3, 1.62, 0.35], l: [1.33, 1.6, -1.25], fov: 42 }) },
  board: { name: 'Attack path board', run: () => openCard('How I test', [h('ol.steps', null, D.method.map((m) => h('li', null, h('b', null, m.name), h('span', null, m.title + '.')))), row(btn('Read each step', () => void enter('help', 'method'), 'cta'), pdf('Sample report', D.report))], { p: [-0.02, 1.8, 0.25], l: [-0.05, 1.82, -1.3], fov: 40 }) },
  cert: { name: 'Certificate', run: () => openCard('On paper', [certCard(0), h('p.row', null, btn('All certificates', () => void enter('certs')))], { p: [-0.95, 1.79, -0.42], l: [-0.985, 1.79, -1.3], fov: 40 }) },
  trophy: { name: 'Trophy', run: () => { hop('trophy', 0.05); sfx('win'); const i = D.certs.findIndex((c) => /1st/.test(c.result)); if (i >= 0) openCard('First place', [certCard(i)], { p: [1.0, 2.05, -0.35], l: [1.05, 2.03, -1.25], fov: 40 }); } },
  resume: { name: 'Résumé', run: () => openCard('Résumé', [P(D.statement), row(h('a.cta', { href: D.resume, download: '' }, 'Download PDF'), btn('Read it on the computer', () => void enter('resume')))], { p: [-0.6, 1.4, -0.22], l: [-0.64, 0.76, -0.68], fov: 40 }) },
  report: { name: 'Sample report', run: () => openCard('Sample report', [P('A full penetration test report for a made-up company. The main part is written for people who do not read code, and the appendix has the evidence for people who do.'), row(pdf('Report (PDF)', D.report), pdf('Technical appendix (PDF)', D.appendix))], { p: [-0.9, 1.35, -0.2], l: [-0.93, 0.76, -0.65], fov: 40 }) },
  phone: { name: 'Telephone', run: () => { sfx('ring'); wig('phone', 0.06); openCard('Say hello', [h('dl', null, D.facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])), row(h('a.cta', { href: `mailto:${D.email}` }, 'Email'), btn('Copy address', () => void copy(D.email).then((ok) => toast(ok ? 'Email address copied.' : D.email))), a('LinkedIn ↗', D.linkedin))], { p: [0.72, 1.2, -0.12], l: [0.8, 0.82, -0.98], fov: 40 }); } },
  rig: { name: 'AI rig', run: () => openCard('Local models, tested', [P('The machine that runs my open models. Everything stays on this card, and every model has to pass a test before I trust it with work.'), h('ul.mini', null, D.ai.drivers.map((d) => h('li', null, h('b', null, d.name), h('span', null, d.outcome)))), row(h('a.cta', { href: '/ai/' }, 'Open the AI workbench'), btn('The setup', () => void enter('help', 'ai')))], { p: [0.62, 1.02, -0.2], l: [1.4, 0.79, -1.05], fov: 42 }) },
  lamp: { name: 'Desk lamp', tip: () => (E?.lamp ? 'Lamp off' : 'Lamp on'), run: lampSwitch },
  switch: { name: 'String lights', parts: ['switch', 'string'], tip: () => (E?.strip ? 'String lights off' : 'String lights on'), run: () => { E?.setStrip(!E.strip); sfx('lamp'); } },
  window: { name: 'Window', parts: ['window', 'curtain'], tip: () => ({ dusk: 'Wait for night', night: 'Wait for morning', day: 'Wait for sunset' })[E?.sky ?? 'dusk'], run: () => { const n = skies[(skies.indexOf(E!.sky) + 1) % 3]; setSky(n); toast({ dusk: 'Sunset over the rooftops. Someone is still flying a kite.', night: 'Night. The best hours for a quiet scan.', day: 'Morning. The report is due today.' }[n]); } },
  radio: { name: 'Radio', tip: () => (deck.on ? 'Stop the tape' : 'Play a tape'), run: () => { play(!deck.on); wig('radio', 0.02); if (deck.on) toast('Playing. There are more tapes on the computer.'); } },
  clock: { name: 'Clock', run: () => { const there = pkt(), here = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); toast(there === here ? `${there}. We are in the same time zone.` : `It is ${there} in Pakistan and ${here} where you are.`); } },
  chai: { name: 'Chai', run: () => { hop('chai', 0.025); toast(['Doodh patti, no sugar.', 'Still hot.', 'That was the good part of the cup.', 'Third cup. The scan is still running.', 'You have finished it. Someone will make more.'][Math.min(sips++, 4)]); } },
  duck: { name: 'Rubber duck', run: () => { sfx('quack'); E?.act('duck', 0.5, (m, k) => { const s = Math.sin(k * Math.PI * 3) * 0.22 * (1 - k); m.scale.set(1 + s, 1 - s, 1 + s); }); toast(++quacks > 4 ? 'It has heard enough about that one bug.' : ['Quack.', 'Explain the bug to it, out loud.', 'It says to check the input validation.', 'Not the USB kind.'][quacks - 1]); } },
  padlock: { name: 'Padlock and picks', tip: () => 'Pick it', run: () => void enter('lock') },
  bin: { name: 'Waste bin', run: () => { wig('bin', 0.05); sfx('paper'); void enter('bin'); } },
  poster: { name: 'Poster', run: () => { wig('poster', 0.015); toast('The whole job, in three words.'); } },
  stitch: { name: 'Cross-stitch', run: () => { wig('stitch', 0.04); toast('Home sweet localhost. Took longer than the site.'); } },
  drawer: { name: 'Top drawer', tip: () => (drawer ? 'Close the drawer' : 'Open the drawer'), run: () => { drawer = !drawer; sfx('drawer'); const from = drawer ? 0 : 0.27, to = drawer ? 0.27 : 0; E?.act('drawer', 0.7, (m, k, r) => { const e = from + (to - from) * (1 - (1 - k) ** 3); m.position.set(r.x - 0.04 * e, r.y, r.z + e); }); if (drawer) openCard('Old files', [P('The previous version of this site lives in here. Nobody asked for it back, but it still runs.'), row(h('a.cta', { href: '/old/' }, 'Open the old site'))], { p: [1.02, 1.12, 0.12], l: [1.42, 0.46, -0.8], fov: 44 }); } },
  cabinet: { name: 'Bottom drawer', run: () => { wig('cabinet', 0.004); sfx('error'); toast('Locked. At least one thing in here is configured properly.'); } },
  router: { name: 'Router', run: () => { wig('router', 0.03); toast('Guest network, own VLAN, no default password.'); } },
  jacket: { name: 'Jacket', parts: ['jacket', 'chair'], run: () => { E?.act(['jacket', 'chair'], 2.2, (m, k) => { m.rotation.y = Math.PI * 2 * (1 - (1 - k) ** 3); if (k >= 1) m.rotation.y = 0; }); toast('A windbreaker for the evening walk. It gets the good chair.'); } },
  keyboard: { name: 'Keyboard', run: () => { hop('keyboard', 0.012); for (let i = 0; i < 7; i++) setTimeout(() => sfx('key'), i * 70 + Math.random() * 40); toast('Escape is the green one. Always know your way out.'); } },
  mouse: { name: 'Mouse', run: () => { E?.act('mouse', 0.6, (m, k, r) => { m.position.x = r.x + Math.sin(k * 12) * 0.018 * (1 - k); }); sfx('click'); toast('It has a ball inside. Be gentle.'); } },
  note0: { name: 'Yellow note', tip: () => 'It says click me', run: () => void readNote('note0') }, note1: { name: 'Pink note', tip: () => 'Read the note', run: () => void readNote('note1') },
  plant: { name: 'Plant', run: () => { wig('plant', 0.05); toast('Watered on patch days, so about once a month.'); } }, cactus: { name: 'Cactus', run: () => { wig('cactus', 0.06); toast('Hardened by default.'); } },
  charpai: { name: 'Charpai', run: () => toast('A charpai: a woven bed, a sofa, and where most ideas arrive.') }, paper: { name: 'Crumpled paper', run: () => { hop('paper', 0.12); sfx('paper'); toast('A first draft. It said "critical" eleven times.'); } }, rug: { name: 'Rug', quiet: true, run: () => toast('Nothing under it. Good that you checked.') },
};
const owner = new Map<string, string>(); for (const [id, t] of Object.entries(things)) for (const p of t.parts ?? [id]) owner.set(p, id); owner.set('shelf', 'books'); owner.set('chair', 'jacket');

// ---------------------------------------------------------------- the two notes on the monitor, up close. They can be read from the desk as well
const ago = () => { const c = Math.cos(MON.yaw), s = Math.sin(MON.yaw); return (x: number, y: number, z: number): [number, number, number] => [MON.pos[0] + x * c + z * s, MON.pos[1] + y, MON.pos[2] - x * s + z * c]; };
const STICK = { note0: { at: [0.262, 0.4, 0.212], text: ['click', 'me'] }, note1: { at: [-0.258, 0.2, 0.212], text: ['admin:', 'scope', 'first'] } } as const;
async function readNote(id: 'note0' | 'note1', back?: () => void) {
  const desk0 = mode === 'desk' || !!after; if (mode === 'fly' || mode === 'load') return; found(id); const n = STICK[id], w = ago(), [x, y, z] = n.at, pose: Pose = { p: w(x * 1.05, y + 0.02, z + 0.42), l: w(x, y, z), fov: 34 };
  const paper = (cls: string, l: readonly string[]) => h('div.sticky', { class: 'sticky ' + cls }, l.map((t) => h('span', null, t))), kids: (Node | null)[] = [];
  if (id === 'note1') kids.push(paper('pink', n.text), P('The password of the Administrator, on a note, on the monitor. Every office has one of these.'), P(desk0 ? 'On the log-on screen, pick Administrator and type: ' : 'Turn the computer on, choose Start, then Log Off, pick Administrator and type: ', h('b', null, 'scope first')));
  else kids.push(paper('yellow flip', ['click', 'me']), paper('yellow back', ['well done.', 'now read the', 'pink one']), P('You clicked it. Good instinct, although a stranger\'s note is exactly how people get caught.'), P('This computer has a second user, the Administrator, with a few things a guest never sees.'));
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
function use(id: string) { const t = things[id]; if (!t) return; found(id); hint.classList.add('used'); t.run(); showTip(id); }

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
view.addEventListener('pointerdown', (e) => { if (mode === 'look') { closeCard(); return; } if (mode === 'desk' && E) { const q = E.pick(e.clientX, e.clientY)?.id; if (q === 'note0' || q === 'note1') void readNote(q); return; } if (mode !== 'room') return; drag = { x: e.clientX, x0: e.clientX, moved: false }; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointerup', (e) => { const d = drag; drag = null; if (!d || d.moved || mode !== 'room' || !E) return; const p = E.pick(e.clientX, e.clientY), id = p ? owner.get(p.id) : null; if (!id) return; if (id === 'books' && p!.book >= 0 && !touch()) { found('books'); void enter('reader', 'writeups/' + D.writeups[p!.book].slug); return; } if (e.pointerType === 'touch') { E.hover(things[id].parts ?? [id]); setTimeout(() => E?.hover([]), 500); } use(id); });
view.addEventListener('pointercancel', () => { drag = null; }); view.addEventListener('pointerleave', () => { hideTip(); E?.hover([]); hot = null; });
// the same objects as a list of buttons, for the keyboard and for screen readers
spots.append(h('p', null, 'In this room'), h('ul', null, Object.entries(things).map(([id, t]) => h('li', null, h('button', { type: 'button', onclick: () => use(id), onfocus: () => { if (mode === 'room') E?.hover(t.parts ?? [id]); }, onblur: () => E?.hover([]) }, t.name)))));

// ---------------------------------------------------------------- walking up to the monitor and back
let wideOn = false; const wideBtn = $('b-wide');
const setWide = (on: boolean) => { wideOn = on; store.set('wide', on ? '1' : '0'); placeScreen(); };
const os = createOs(screenEl, D, { sky: { get: () => E?.sky ?? (document.documentElement.dataset.sky as Sky) ?? 'dusk', set: setSky }, wide: { get: () => screenEl.classList.contains('filled'), set: setWide }, leave: () => void leave(), off: () => { power = false; drawScreen(); E?.screenDirty(); void leave(); }, found: () => Object.entries(things).map(([id, t]) => [id, t.name, seen.has(id)] as [string, string, boolean]), resetFound: () => { seen.clear(); store.set('found', ''); paintFound(); }, note: (f) => void readNote('note1', f), room: { lamp: (on) => E?.setLamp(on), tint: (c) => { store.set('tint', c); tint(c); }, strip: (on) => E?.setStrip(on), get: () => (E ? { lamp: E.lamp, strip: E.strip, tint: store.get('tint') ?? 'warm' } : null) } });
if (params.has('dev')) Object.assign(window, { os });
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
async function enter(app?: AppId, arg?: string) {
  if (mode === 'desk' || mode === 'fly') { if (app) os.open(app, arg); return; } if (mode === 'load') { early = [app, arg]; return; } const fromCard = mode === 'look'; mode = 'fly'; document.body.dataset.mode = 'fly'; hideTip(); toastEl.classList.remove('on'); card.classList.remove('on'); card.hidden = true; found('computer'); E?.hover([]); hot = null;
  if (E) { E.still(true); E.unpan(); sfx('click'); await E.fly(E.parked(), fromCard ? 1.3 : 1.7); }
  desk(!!app, app, arg);
}
function desk(quickBoot: boolean, app?: AppId, arg?: string) { mode = 'desk'; power = true; document.body.dataset.mode = 'desk'; wideOn = store.get('wide') === '1'; screenEl.hidden = false; placeScreen(); back.hidden = false; requestAnimationFrame(() => screenEl.classList.add('on')); void os.start(quickBoot, app, arg); setTimeout(() => { if (mode === 'desk') E?.pause(); }, 900); }
async function leave() {
  if (mode !== 'desk') return; if (!E) { location.href = '/'; return; } mode = 'fly'; document.body.dataset.mode = 'fly'; E.resume(); screenEl.classList.remove('on'); back.hidden = true; wideBtn.hidden = true; document.body.classList.remove('wide-os'); sfx('close'); await new Promise((r) => setTimeout(r, still ? 0 : 180)); screenEl.hidden = tube.hidden = true; await E.fly(E.home(), 1.6); E.still(false); mode = 'room'; document.body.dataset.mode = 'room'; $('b-enter').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- page controls
const bs = $('b-sound'), paintSound = () => { bs.setAttribute('aria-pressed', String(sound.on)); bs.classList.toggle('off', !sound.on); }; bs.addEventListener('click', () => sound.set(!sound.on)); onDeck(paintSound); paintSound();
$('b-enter').addEventListener('click', () => void enter()); back.addEventListener('click', () => void leave());
$('b-quick').addEventListener('click', () => { quick.showModal(); sfx('paper'); }); quick.addEventListener('click', (e) => { if (e.target === quick) quick.close(); });
// the same two choices as System Restore on the computer, for when the computer itself is what looks wrong
$('reset').querySelector('button')!.addEventListener('click', () => {
  const go = (k: 'settings' | 'all') => () => { wipe(k); location.replace('/room/'); }, was = [...$('reset').childNodes]; $('reset').replaceChildren(h('span', null, 'Settings only puts back colours, sound, light and layout. Everything also removes your files, lab progress, scores and found items for good.'), h('span.row', null, btn('Settings only', go('settings')), btn('Everything', go('all')), btn('Cancel', () => $('reset').replaceChildren(...was)))); $('reset').querySelector<HTMLElement>('.cta')?.focus();
});
addEventListener('keydown', (e) => { if (e.key !== 'Escape' || quick.open) return; if (mode === 'look') closeCard(); else if (mode === 'desk' && !os.escape()) void leave(); });
setInterval(drawClock, 5000);

// ---------------------------------------------------------------- start
const want = params.get('open'), OLD: Record<string, AppId> = { about: 'welcome', desktop: 'welcome', terminal: 'cmd', tape: 'media', honey: 'mines', trash: 'bin', settings: 'control', notes: 'notepad', method: 'help', ai: 'help' };
// ?open=resume, ?open=labs/parcel, ?open=writeups/some-slug. Names from the first version of this page still work
const deep = (): [AppId, string?] | null => { if (!want) return null; const m = want.match(/^(writeups|projects|labs)[:/]([\w.-]+)$/); if (m) return m[1] === 'labs' ? ['labs', m[2]] : m[1] === 'projects' ? ['project', m[2]] : ['reader', `${m[1]}/${m[2]}`]; if (want in OLD) return [OLD[want], want === 'method' || want === 'ai' ? want : undefined]; return want in APPS && !HIDDEN.includes(want as AppId) ? [want as AppId] : null; };
wall.onload = () => { drawScreen(); E?.screenDirty(); }; document.documentElement.dataset.sky = store.get('sky') ?? 'dusk'; wall.src = '/room/screen.webp'; paintFound(); document.body.dataset.mode = 'load'; if (still) document.body.classList.add('still');
// no WebGL (or it failed): the desktop is plain HTML and does not need it
function flat(why: unknown) {
  console.info('3D is not available here, opening the desktop instead.', why); E = null; document.body.classList.add('flat'); back.querySelector('.wide')!.textContent = 'Back to the site'; os.noRoom(); back.querySelector('.slim')!.textContent = 'Site'; addEventListener('resize', placeScreen); card.hidden = true;
  if (mode === 'desk') { placeScreen(); return; } const d = deep(); desk(true, d?.[0] ?? 'welcome', d?.[1]);
}
const doneLoading = () => { load.classList.add('bye'); setTimeout(() => load.remove(), 700); };
try {
  // ask for WebGL 2 before fetching the 3D code at all
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe || params.has('flat')) throw new Error('no WebGL 2'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const texts = ['Opening the door', 'Finding the light switch', 'Putting the books back', 'Making chai']; const { createEngine } = await import('./engine');
  E = await createEngine(view, D, { calm: still, phone, force: params.has('motion'), screen: scr, clock: lcd, onProgress: (p) => { $('load-b').style.clipPath = `inset(0 ${100 - Math.min(1, p) * 100}% 0 0)`; $('load-t').textContent = texts[Math.min(3, Math.floor(p * 4))]; } });
  if (params.has('dev')) Object.assign(window, { E });
  E.onresize = () => { if (mode === 'desk' && E) { E.snapTo(E.parked()); E.resume(); placeScreen(); setTimeout(() => { if (mode === 'desk') E?.pause(); }, 300); } else if (mode === 'room' && E) E.snapTo(E.home()); }; E.level01 = level; drawScreen(); E.screenDirty(); drawClock(); { const s = store.get('sky') as Sky; setSky(skies.includes(s) ? s : 'dusk'); if (store.get('tint')) tint(store.get('tint')!); }
  if (params.has('sky') && skies.includes(params.get('sky') as Sky)) setSky(params.get('sky') as Sky, false);
  const d = deep(); if (d) { E.snapTo(E.parked()); void E.begin(); E.snapTo(E.parked()); E.still(true); doneLoading(); desk(true, d[0], d[1]); }
  else { const go = E.begin(); view.classList.add('on'); doneLoading(); mode = 'room'; document.body.dataset.mode = 'room'; { const q = early as [AppId?, string?] | null; if (q) void enter(...q); } await go; if (params.has('at') && params.get('at')! in things) use(params.get('at')!); }
  view.classList.add('on');
} catch (err) { doneLoading(); flat(err); }
view.addEventListener('webglcontextlost', (e) => { e.preventDefault(); const lost = E; lost?.pause(); view.classList.remove('on'); flat('the graphics context was lost'); });
document.documentElement.dataset.ready = '1';
// the visitor is still looking around the room: a good moment to fetch the computer's programs
setTimeout(() => void warm().then(() => fill([...D.projects.filter((p) => p.slug).map((p) => 'projects/' + p.slug), ...D.writeups.slice(0, 16).map((x) => 'writeups/' + x.slug)])), 400);
