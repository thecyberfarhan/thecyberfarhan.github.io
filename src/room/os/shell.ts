// The computer's shell: start-up, log on, desktop, windows, taskbar, Start menu. Plain DOM, so it stays sharp,
// selectable and readable by screen readers. The system is called Meadow; it is not anybody's real product.
import { h, store, touch, calm } from '../ui';
import { sfx, sound, onDeck } from '../audio';
import { icon, iconUrl } from './icons';
import { APPS, GROUPS, type App, type AppId } from './registry';
import { popup, closeMenus, menuOpen, ask, type MenuItem } from './kit';
import { files } from './files';
import scene from './scene.json';
import type { RoomData } from '../types';
import type { Sky } from '../engine';

export interface WinOpts { app: AppId | 'dialog'; title: string; icon: string | null; size: [number, number]; min?: [number, number]; resizable?: boolean; task?: boolean; modal?: Win; id?: string; at?: [number, number] }
export interface Win { id: string; app: AppId | 'dialog'; os: Os; el: HTMLElement; body: HTMLElement; full: boolean; name: string; born: number; title(t: string): void; icon(id: string): void; close(): Promise<void>; focus(): void; minimise(): void; maximise(on: boolean): void; center(): void; place(x: number, y: number, w: number, h: number): void; mayClose: (() => Promise<boolean> | boolean) | null; onclose: (() => void)[]; onresize: (() => void)[]; goto?: (arg: string) => void }
export interface Os {
  D: RoomData; root: HTMLElement; area: HTMLElement; wins: Win[]; open(app: AppId, arg?: string): Win | null; window(o: WinOpts): Win; notify(t: string, b: string, run?: () => void): void; phone(): boolean; leave(): void; wide: { get(): boolean; set(on: boolean): void };
  sky: { get(): Sky; set(s: Sky): void }; found: { list: [string, string, boolean][]; reset(): void }; crt(on: boolean): void; look: { get(): Look; set(p: Partial<Look>): void }; active(): Win | null; power(): void; crash(why?: string): void; idle(run: (() => void) | null): void; user: string; changed: Set<() => void>;
}
export interface Look { scheme: 'blue' | 'olive' | 'silver'; wall: string; saver: string; wait: number; big: boolean }
export interface Hooks { sky: Os['sky']; leave(): void; off(): void; found(): [string, string, boolean][]; resetFound(): void; wide: Os['wide'] }

type Thing = keyof typeof scene.items;
// the big desktop objects: which program each opens, and where it stands (share of the width, then a nudge upwards in scene pixels)
const DESK: { id: Thing; app: AppId; label: string; x: number; up: number; k: number }[] = [
  { id: 'resume', app: 'resume', label: 'Résumé', x: 0.125, up: 70, k: 0.92 }, { id: 'projects', app: 'projects', label: 'Projects', x: 0.375, up: 70, k: 0.92 }, { id: 'writeups', app: 'writeups', label: 'Writeups', x: 0.625, up: 70, k: 0.92 }, { id: 'contact', app: 'contact', label: 'Contact', x: 0.875, up: 70, k: 0.92 },
  { id: 'about', app: 'computer', label: 'My Computer', x: 0.125, up: 26, k: 0.80 }, { id: 'labs', app: 'labs', label: 'Hacking Labs', x: 0.375, up: 26, k: 0.88 }, { id: 'games', app: 'games', label: 'Games', x: 0.625, up: 26, k: 0.86 }, { id: 'bin', app: 'bin', label: 'Recycle Bin', x: 0.875, up: 26, k: 0.76 },
];

export function createOs(root: HTMLElement, D: RoomData, hooks: Hooks) {
  const wins: Win[] = []; let z = 10, n = 0, active: Win | null = null, lastEsc = 0, idleRun: (() => void) | null = null;
  const area = h('div.area'), wall = h('div.wall'), things = h('div.things', { role: 'group', 'aria-label': 'Desktop' }), tasks = h('div.tasks', { role: 'group', 'aria-label': 'Open windows' }), clock = h('button.clock', { type: 'button', onclick: () => open('clock') }), balloon = h('div.balloon', { role: 'status', hidden: true }), crtLayer = h('div.crt', { 'aria-hidden': 'true' });
  const startBtn = h('button.start', { type: 'button', 'aria-expanded': 'false', 'aria-haspopup': 'menu', 'aria-label': 'Start' }, icon('meadow', 24), h('span', { 'aria-hidden': 'true' }, 'start')); const bar = h('div.bar');
  root.append(wall, area, bar, crtLayer); area.append(things);
  const phone = () => root.clientWidth < 640 || root.clientHeight < 440;
  const look: Look = { scheme: 'blue', wall: 'meadow', saver: 'stars', wait: 4, big: false, ...JSON.parse(store.get('look') ?? '{}') };
  const paintLook = () => { const own = look.wall.startsWith('file:') ? files.get(look.wall.slice(5)) : null; root.dataset.scheme = look.scheme; root.dataset.wall = own ? 'own' : look.wall.startsWith('file:') ? 'meadow' : look.wall; wall.style.backgroundImage = own ? `url("${own.data}")` : ''; root.classList.toggle('big', look.big); }; paintLook();
  const os: Os = {
    D, root, area, wins, phone, open, window: make, notify, leave: hooks.leave, wide: hooks.wide, active: () => active, user: 'Guest', changed: new Set(),
    crt(on) { crtLayer.hidden = !on; store.set('crt', on ? '1' : '0'); }, look: { get: () => ({ ...look }), set(p) { Object.assign(look, p); store.set('look', JSON.stringify(look)); paintLook(); } },
    sky: hooks.sky, found: { get list() { return hooks.found(); }, reset: hooks.resetFound }, power: () => turnOff(), crash, idle(run) { idleRun = run; },
  };
  crtLayer.hidden = store.get('crt') === '0'; const fire = () => os.changed.forEach((f) => f());

  // ================================================================ taskbar
  const trayBtn = (id: string, label: string, run: () => void) => h('button', { type: 'button', title: label, 'aria-label': label, onclick: run }, icon(id));
  const snd = trayBtn('sound', 'Sound', () => { sound.set(!sound.on); }), sndPaint = () => { const l = sound.on ? 'Sound is on' : 'Sound is off'; snd.replaceChildren(icon(sound.on ? 'sound' : 'mute')); snd.title = l; snd.setAttribute('aria-label', l); snd.setAttribute('aria-pressed', String(sound.on)); }; sndPaint(); onDeck(sndPaint);
  const wideBtn = trayBtn('desktop', 'Fill the window', () => hooks.wide.set(!hooks.wide.get())); wideBtn.classList.add('tw'); const showDesk = trayBtn('desktop', 'Show the desktop', () => { const v = wins.filter((w) => !w.el.hidden && w.app !== 'dialog'); if (v.length) v.forEach((w) => w.minimise()); else wins.forEach((w) => { w.el.hidden = false; }); setActive(top()); });
  bar.append(startBtn, h('div.quickl', null, showDesk, trayBtn('web', 'Compass, the web browser', () => open('web')), trayBtn('labs', 'Hacking Labs', () => open('labs'))), tasks, h('div.tray', null, trayBtn('shield', 'Lab network: everything here is simulated', () => notify('Lab network', 'Every site and tool on this computer is made up and runs inside this page. Nothing is sent anywhere.')), wideBtn, snd, clock));
  const tick = () => { const d = new Date(); clock.textContent = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); clock.title = d.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }); }; tick(); setInterval(tick, 5000);
  bar.addEventListener('contextmenu', (e) => { e.preventDefault(); if ((e.target as Element).closest('.task')) return; const p = at(e); popup(root, [{ t: 'Cascade Windows', off: !wins.length, run: cascade }, { t: 'Tile Windows', off: !wins.length, run: tile }, { t: 'Show the Desktop', run: () => showDesk.click() }, '-', { t: 'Task Manager', run: () => open('taskmgr') }, '-', { t: 'Properties', run: () => open('display') }], p[0], p[1]); });
  const at = (e: MouseEvent): [number, number] => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const usable = () => wins.filter((w) => !w.el.hidden && w.app !== 'dialog');
  function cascade() { usable().forEach((w, i) => { w.maximise(false); w.place(12 + i * 26, 8 + i * 26, Math.min(620, area.clientWidth - 120), Math.min(420, area.clientHeight - 90)); w.focus(); }); }
  function tile() { const L = usable(), c = Math.ceil(Math.sqrt(L.length)), r = Math.ceil(L.length / c), W = area.clientWidth, H = area.clientHeight; L.forEach((w, i) => { w.maximise(false); const inRow = Math.floor(i / c) === r - 1 ? L.length - (r - 1) * c : c; w.place(((i % c) * W) / inRow, (Math.floor(i / c) * H) / r, W / inRow, H / r); }); }

  // ================================================================ the desktop and its big objects
  const sel = new Set<HTMLElement>(), choose = (L: HTMLElement[], add = false) => { if (!add) { sel.forEach((x) => x.classList.remove('sel')); sel.clear(); } L.forEach((x) => { sel.add(x); x.classList.add('sel'); }); };
  const moved = new Map<string, [number, number]>(); let tipped = false;
  const icons = DESK.map((d) => {
    const s = scene.items[d.id], el = h('button.thing', { type: 'button', 'data-app': d.app, 'data-id': d.id }, h('img', { src: `/room/icon-${d.id}.webp`, alt: '', draggable: 'false', decoding: 'async' }), h('span', null, d.label));
    el.addEventListener('dblclick', () => open(d.app)); el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(d.app); } });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) choose([el]); });
    el.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); choose([el]); const p = at(e); popup(root, [{ t: 'Open', bold: true, run: () => open(d.app) }, '-', { t: 'Put back in place', off: !moved.has(d.id), run: () => { moved.delete(d.id); layout(); } }, '-', { t: 'Properties', run: () => void ask(os, { title: d.label + ' Properties', icon: APPS[d.app].icon, text: `${d.label} is a shortcut to ${APPS[d.app].title}. The object was modelled and rendered for this desktop.` }) }], p[0], p[1]); });
    el.addEventListener('pointerdown', (e) => {
      if (e.button) return; e.stopPropagation(); closeMenus(); startMenu(false); const was = sel.has(el); if (!was) { choose([el], e.ctrlKey); sfx('click'); } const x0 = e.clientX, y0 = e.clientY, l0 = el.offsetLeft, t0 = el.offsetTop; let go = false; el.setPointerCapture(e.pointerId);
      const mv = (q: PointerEvent) => { if (!go && Math.hypot(q.clientX - x0, q.clientY - y0) < (touch() ? 14 : 5)) return; go = true; el.classList.add('drag'); el.style.left = l0 + q.clientX - x0 + 'px'; el.style.top = t0 + q.clientY - y0 + 'px'; };
      const up = () => { el.removeEventListener('pointermove', mv); el.classList.remove('drag'); if (go) { moved.set(d.id, [(el.offsetLeft - l0) / area.clientWidth + (moved.get(d.id)?.[0] ?? 0), (el.offsetTop - t0) / area.clientHeight + (moved.get(d.id)?.[1] ?? 0)]); return; } if (touch()) open(d.app); else if (!tipped && !store.get('dbl')) { tipped = true; setTimeout(() => { if (!wins.length) notify('One more click', `Double-click ${d.label} to open it.`); }, 900); } };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up, { once: true }); el.addEventListener('pointercancel', up, { once: true });
    });
    return { d, s, el };
  });
  things.append(...icons.map((i) => i.el));
  function layout() {
    const W = area.clientWidth, H = root.clientHeight; if (!W || !H) return; const s = Math.max(W / scene.w, H / scene.h), narrow = W / H < 1.05; wall.style.backgroundSize = `${scene.w * s}px ${scene.h * s}px`; const Y0 = H - scene.h * s;
    icons.forEach(({ d, s: it, el }, i) => { const front = i > 3, col = W / 4, solidW = it.solid[2] * s, fit = Math.min(1, (col * (narrow ? 0.80 : 0.74)) / solidW, narrow ? 1 : 2), k = s * d.k * fit, m = moved.get(d.id) ?? [0, 0];
      const footY = narrow ? H * (front ? 0.865 : 0.70) : Y0 + (it.y + it.foot[1] - d.up) * s, cx = W * d.x; el.style.left = Math.round(cx - (it.solid[2] * k) / 2 + m[0] * W) + 'px'; const base = it.solid[1] + it.solid[3]; el.style.top = Math.round(footY - it.solid[3] * k + (base - it.foot[1]) * k * 0.4 + m[1] * area.clientHeight) + 'px'; el.style.width = Math.round(it.solid[2] * k) + 'px'; el.style.height = Math.round(it.solid[3] * k) + 'px'; const im = el.firstElementChild as HTMLElement; im.style.cssText = `left:${-it.solid[0] * k}px;top:${-it.solid[1] * k}px;width:${it.w * k}px;height:${it.h * k}px`; });
  }
  things.addEventListener('keydown', (e) => { const L = icons.map((i) => i.el), i = L.indexOf(document.activeElement as HTMLButtonElement), s = { ArrowDown: 4, ArrowUp: -4, ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (i >= 0 && s) { e.preventDefault(); const t = L[i + s]; if (t) { t.focus(); choose([t]); } } });
  const band = h('div.band', { hidden: true }); area.append(band);
  area.addEventListener('pointerdown', (e) => { if (e.target !== area && e.target !== things) return; closeMenus(); choose([]); if (e.button || touch()) return; const [x0, y0] = at(e); area.setPointerCapture(e.pointerId); const mv = (q: PointerEvent) => { const [x, y] = at(q), l = Math.min(x, x0), t = Math.min(y, y0), w = Math.abs(x - x0), hh = Math.abs(y - y0); band.hidden = false; band.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${hh}px`; choose(icons.map((i) => i.el).filter((b) => b.offsetLeft < l + w && b.offsetLeft + b.offsetWidth > l && b.offsetTop < t + hh && b.offsetTop + b.offsetHeight > t)); }, up = () => { band.hidden = true; area.removeEventListener('pointermove', mv); }; area.addEventListener('pointermove', mv); area.addEventListener('pointerup', up, { once: true }); area.addEventListener('pointercancel', up, { once: true }); });
  area.addEventListener('contextmenu', (e) => { if (e.target !== area && e.target !== things) return; e.preventDefault(); const p = at(e); popup(root, [{ t: 'Put Icons Back', off: !moved.size, run: () => { moved.clear(); layout(); } }, { t: 'Refresh', run: () => { things.classList.remove('blink'); void things.offsetWidth; things.classList.add('blink'); } }, '-', { t: 'New', sub: [{ t: 'Text Document', icon: 'note', run: () => open('notepad') }, { t: 'Picture', icon: 'picture', run: () => open('paint') }] }, '-', { t: 'Properties', run: () => open('display') }], p[0], p[1]); });
  root.addEventListener('contextmenu', (e) => { if (!(e.target as Element).closest('input, textarea, a, .sel-ok')) e.preventDefault(); });

  // ================================================================ Start menu
  const name = (i: AppId) => (APPS[i] as App).short ?? APPS[i].title; const entry = (id: AppId, sub?: string) => h('button.se', { type: 'button', role: 'menuitem', onclick: () => { startMenu(false); open(id); } }, icon(APPS[id].icon, sub ? 32 : 24), h('span', null, h('b', null, name(id)), sub ? h('small', null, sub) : null));
  const act = (ic: string, t: string, run: () => void) => h('button.se', { type: 'button', role: 'menuitem', onclick: () => { startMenu(false); run(); } }, icon(ic, 24), h('span', null, h('b', null, t)));
  const programs = (): MenuItem[] => [...GROUPS.map(([g, ic, ids]) => ({ t: g, icon: ic, sub: ids.map((i) => ({ t: name(i), icon: APPS[i].icon, run: () => { startMenu(false); open(i); } })) })), '-' as const, ...(['labs', 'web', 'help'] as AppId[]).map((i) => ({ t: APPS[i].title, icon: APPS[i].icon, run: () => { startMenu(false); open(i); } }))];
  const allBtn = h('button.all', { type: 'button', role: 'menuitem', 'aria-haspopup': 'menu' }, h('b', null, 'All Programs'), h('i')); let allT = 0; const showAll = (focus: boolean) => { const r = allBtn.getBoundingClientRect(), R = root.getBoundingClientRect(); allBtn.classList.add('on'); const p = popup(root, programs(), phone() ? 8 : r.right - R.left + 2, r.bottom - R.top + 4, { cls: 'progs', back: allBtn, onclose: () => allBtn.classList.remove('on') }); p.style.top = Math.max(2, r.bottom - R.top + 4 - p.offsetHeight) + 'px'; if (focus) p.querySelector('button')?.focus({ preventScroll: true }); };
  allBtn.addEventListener('click', () => showAll(true)); allBtn.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') allT = window.setTimeout(() => showAll(false), 380); }); allBtn.addEventListener('pointerleave', () => clearTimeout(allT));
  const me = h('div.sm-top', null, h('span.pic', null, icon('user', 48)), h('b', null, os.user));
  const menu = h('div.sm', { hidden: true, role: 'menu', 'aria-label': 'Start menu' }, me, h('div.sm-mid', null,
    h('div.sm-l', null, entry('labs', 'Start here: first one takes 2 minutes'), entry('web', 'Internet'), h('hr'), entry('resume'), entry('projects'), entry('writeups'), entry('contact'), h('div.sm-fill'), h('hr'), allBtn),
    h('div.sm-r', null, entry('docs'), entry('pics'), entry('games'), entry('computer'), h('hr'), entry('control'), entry('taskmgr'), h('hr'), entry('help'), entry('search'), act('run', 'Run...', () => open('run')))),
  h('div.sm-foot', null, h('button', { type: 'button', role: 'menuitem', onclick: () => { startMenu(false); hooks.leave(); } }, icon('room', 24), h('span.lv', null, 'Back to the room')), h('span.sm-fill'), h('button', { type: 'button', role: 'menuitem', onclick: () => { startMenu(false); void logOff(); } }, icon('logoff', 24), 'Log Off'), h('button', { type: 'button', role: 'menuitem', onclick: () => { startMenu(false); turnOff(); } }, icon('power', 24), 'Turn Off Computer')));
  root.append(menu, balloon);
  function startMenu(on: boolean) { if (on === !menu.hidden) return; closeMenus(); menu.hidden = !on; startBtn.setAttribute('aria-expanded', String(on)); startBtn.classList.toggle('on', on); if (on) { sfx('menu'); menu.querySelector<HTMLElement>('.se')?.focus({ preventScroll: true }); } }
  startBtn.addEventListener('click', () => startMenu(menu.hidden));
  menu.addEventListener('keydown', (e) => { const L = [...menu.querySelectorAll<HTMLElement>('button')], i = L.indexOf(document.activeElement as HTMLElement); const s = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (s) { e.preventDefault(); L[(i + s + L.length) % L.length].focus(); } if (e.key === 'ArrowRight' && document.activeElement === allBtn) { e.preventDefault(); showAll(true); } });
  root.addEventListener('pointerdown', (e) => { const t = e.target as Element; if (!t.closest('.pop') && !t.closest('.mb') && menuOpen()) closeMenus(); if (!menu.hidden && !t.closest('.sm, .start, .pop')) startMenu(false); }, true);

  let bt = 0; function notify(t: string, b: string, run?: () => void) { balloon.replaceChildren(h('div', null, icon('info'), h('b', null, t), h('button', { type: 'button', 'aria-label': 'Close', onclick: (e: Event) => { e.stopPropagation(); balloon.hidden = true; } }, '×')), h('p', null, b)); balloon.onclick = () => { balloon.hidden = true; run?.(); }; balloon.classList.toggle('go', !!run); balloon.hidden = false; balloon.classList.remove('in'); void balloon.offsetWidth; balloon.classList.add('in'); sfx('balloon'); clearTimeout(bt); bt = window.setTimeout(() => { balloon.hidden = true; }, 7500 + b.length * 30); }

  // ================================================================ windows
  function setActive(w: Win | null) { active = w; wins.forEach((x) => { const on = x === w || (!!w && (w as Win & { parent?: Win }).parent === x && false); x.el.classList.toggle('on', on); const b = tasks.querySelector<HTMLElement>(`[data-w="${CSS.escape(x.id)}"]`); b?.classList.toggle('on', on && !x.el.hidden); b?.setAttribute('aria-pressed', String(on && !x.el.hidden)); }); }
  function top() { return wins.filter((w) => !w.el.hidden).sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex)[0] ?? null; }
  const nudge = (el: HTMLElement, from: DOMRect, to: DOMRect, rev = false) => { if (calm()) return Promise.resolve(); const g = h('div.ghost'); root.append(g); const R = root.getBoundingClientRect(), fr = (r: DOMRect) => ({ left: r.left - R.left + 'px', top: r.top - R.top + 'px', width: r.width + 'px', height: '28px' }); const a = g.animate(rev ? [fr(to), fr(from)] : [fr(from), fr(to)], { duration: 190, easing: 'ease-in-out' }); return a.finished.then(() => g.remove(), () => g.remove()); };
  function make(o: WinOpts): Win {
    const id = o.id ?? `${o.app}#${n}`, AW = area.clientWidth, AH = area.clientHeight, small = phone(), dialog = o.app === 'dialog' || !!o.modal, big = look.big ? 1.15 : 1;
    const W = Math.min(o.size[0] * big, AW - (small ? 16 : 8)), H = o.size[1] ? Math.min(o.size[1] * big, AH - 6) : 0, off = (n++ % 7) * 22; let x = o.at?.[0] ?? Math.max(4, Math.min(AW - W - 4, (AW - W) / 2 - 44 + off)), y = o.at?.[1] ?? Math.max(2, Math.min(AH - (H || 160) - 4, (AH - (H || 180)) / 2 - 40 + off * 0.8));
    const ttl = h('span.tt', { id: `t-${id.replace(/\W/g, '-')}` }, o.title), ic = h('i.ti'), setIcon = (i: string | null) => { ic.replaceChildren(...(i ? [icon(i)] : [])); ic.hidden = !i; }; setIcon(o.icon);
    const bMin = h('button.min', { type: 'button', 'aria-label': 'Minimise' }), bMax = h('button.max', { type: 'button', 'aria-label': 'Maximise', disabled: o.resizable === false }), bX = h('button.cls', { type: 'button', 'aria-label': 'Close' });
    const tb = h('header.tb', null, ic, ttl, h('div.bs', null, dialog ? null : bMin, dialog ? null : bMax, bX)), body = h('div.wb'), el = h('section.win', { role: 'dialog', 'aria-labelledby': ttl.id, tabindex: '-1', style: `left:${x}px;top:${y}px;width:${W}px;${H ? `height:${H}px` : ''}` }, tb, body); if (dialog) el.classList.add('dlg'); body.classList.add('app-' + o.app);
    const task = o.task === false || dialog ? null : h('button.task', { type: 'button', 'data-w': id, title: o.title }, h('i', null, o.icon ? icon(o.icon) : null), h('span', null, o.title)); let shield: HTMLElement | null = null;
    const w: Win = {
      id, app: o.app, os, el, body, full: false, name: o.title, born: Date.now(), mayClose: null, onclose: [], onresize: [],
      title(t) { w.name = t; ttl.textContent = t; if (task) { task.title = t; task.querySelector('span')!.textContent = t; } fire(); }, icon(i) { setIcon(i); task?.querySelector('i')?.replaceChildren(icon(i)); },
      focus() { const kid = wins.find((q) => (q as Win & { parent?: Win }).parent === w); el.style.zIndex = String(++z); if (kid) { kid.focus(); return; } if (el.hidden) { el.hidden = false; } setActive(w); if (!el.contains(document.activeElement)) (body.querySelector<HTMLElement>('[data-focus]') ?? el).focus({ preventScroll: true }); },
      minimise() { if (dialog || el.hidden) return; const r = el.getBoundingClientRect(); el.hidden = true; sfx('mini'); if (task) void nudge(el, r, task.getBoundingClientRect()); setActive(top()); const t = top(); if (t) t.focus(); else task?.focus({ preventScroll: true }); fire(); },
      maximise(on) { if (o.resizable === false && !small) return; w.full = on; el.classList.toggle('full', on); bMax.classList.toggle('re', on); bMax.setAttribute('aria-label', on ? 'Restore' : 'Maximise'); w.onresize.forEach((f) => f()); }, center() { el.style.left = Math.max(2, Math.round((area.clientWidth - el.offsetWidth) / 2)) + 'px'; el.style.top = Math.max(2, Math.round((area.clientHeight - el.offsetHeight) / 2.3)) + 'px'; },
      place(a, b, c, d) { el.style.left = Math.round(a) + 'px'; el.style.top = Math.round(b) + 'px'; el.style.width = Math.round(c) + 'px'; el.style.height = Math.round(d) + 'px'; w.onresize.forEach((f) => f()); },
      async close() { if (!wins.includes(w)) return; if (w.mayClose && !(await w.mayClose())) return; const i = wins.indexOf(w); if (i < 0) return; wins.splice(i, 1); wins.filter((q) => (q as Win & { parent?: Win }).parent === w).forEach((q) => void q.close()); w.onclose.forEach((f) => f()); task?.remove(); shield?.remove(); el.remove(); if (!dialog) sfx('close'); const t = o.modal && wins.includes(o.modal) ? o.modal : top(); setActive(t); if (t) t.focus(); else (things.querySelector<HTMLElement>(`[data-app="${o.app}"]`) ?? startBtn).focus({ preventScroll: true }); fire(); },
    };
    if (o.modal) { (w as Win & { parent?: Win }).parent = o.modal; shield = h('div.shield'); shield.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); w.focus(); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); sfx('ding'); }); o.modal.el.append(shield); }
    bMin.addEventListener('click', () => w.minimise()); bMax.addEventListener('click', () => { w.maximise(!w.full); sfx('click'); }); bX.addEventListener('click', () => void w.close()); tb.addEventListener('dblclick', (e) => { const t = e.target as Element; if (t.closest('.ti')) { void w.close(); return; } if (!t.closest('button') && !dialog && !small) w.maximise(!w.full); });
    const sys = (): MenuItem[] => [{ t: 'Restore', off: !w.full && !el.hidden, run: () => { if (el.hidden) w.focus(); else w.maximise(false); } }, { t: 'Minimise', off: dialog || el.hidden, run: () => w.minimise() }, { t: 'Maximise', off: dialog || w.full || o.resizable === false, run: () => { w.focus(); w.maximise(true); } }, '-', { t: 'Close', bold: true, key: 'Alt+F4', run: () => void w.close() }];
    tb.addEventListener('contextmenu', (e) => { e.preventDefault(); const p = at(e); popup(root, sys(), p[0], p[1]); });
    if (task) { task.addEventListener('click', () => { if (w === active && !el.hidden) w.minimise(); else { const was = el.hidden; el.hidden = false; if (was) { sfx('restore'); void nudge(el, el.getBoundingClientRect(), task.getBoundingClientRect(), true); } w.focus(); fire(); } }); task.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); const p = at(e); popup(root, sys(), p[0], p[1]); }); tasks.append(task); }
    el.addEventListener('pointerdown', () => { if (active !== w) w.focus(); }, true); el.addEventListener('focusin', () => { if (active !== w && wins.includes(w)) { el.style.zIndex = String(++z); setActive(w); } });
    const drag = (grip: Element, move: (dx: number, dy: number, s: { x: number; y: number; w: number; h: number }) => void) => grip.addEventListener('pointerdown', (ev) => { const e = ev as PointerEvent; if (e.button || w.full || (e.target as Element).closest('button')) return; const s = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }, x0 = e.clientX, y0 = e.clientY; grip.setPointerCapture(e.pointerId); const mv = (q: Event) => { const p = q as PointerEvent; root.classList.add('dragging'); move(p.clientX - x0, p.clientY - y0, s); }, up = () => { root.classList.remove('dragging'); grip.removeEventListener('pointermove', mv); }; grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up, { once: true }); grip.addEventListener('pointercancel', up, { once: true }); });
    drag(tb, (dx, dy, s) => { el.style.left = Math.max(70 - s.w, Math.min(area.clientWidth - 70, s.x + dx)) + 'px'; el.style.top = Math.max(0, Math.min(area.clientHeight - 26, s.y + dy)) + 'px'; });
    if (o.resizable !== false && !dialog) { const mw = o.min?.[0] ?? 260, mh = o.min?.[1] ?? 160; for (const side of ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw']) { const g = h('div.rz', { class: 'rz ' + side, 'aria-hidden': 'true' }); drag(g, (dx, dy, s) => { let { x: X, y: Y, w: ww, h: hh } = s; if (side.includes('e')) ww = Math.max(mw, s.w + dx); if (side.includes('s')) hh = Math.max(mh, s.h + dy); if (side.includes('w')) { ww = Math.max(mw, s.w - dx); X = s.x + s.w - ww; } if (side.includes('n')) { hh = Math.max(mh, s.h - dy); Y = Math.max(0, s.y + s.h - hh); } w.place(X, Y, ww, hh); }); el.append(g); } }
    area.append(el); wins.push(w); if (small && !dialog) w.maximise(true); if (!dialog) sfx('open'); w.focus(); fire(); return w;
  }
  function open(app: AppId, arg?: string): Win | null {
    const A = APPS[app] as App | undefined; if (!A) return null; balloon.hidden = true; store.set('dbl', '1');
    const id = A.many ? `${app}:${arg ?? Math.random()}` : app, same = wins.find((w) => w.id === id); if (same) { same.focus(); if (arg !== undefined) same.goto?.(arg); return same; }
    const w = make({ app, id, title: A.title, icon: A.icon, size: A.size, min: A.min, resizable: A.fixed ? false : true });
    void A.load().then((m) => { if (!wins.includes(w)) return; const r = m[A.fn](w, os, arg); if (typeof r === 'function') w.goto = r as (a: string) => void; if (document.activeElement === w.el) w.body.querySelector<HTMLElement>('[data-focus]')?.focus({ preventScroll: true }); }).catch((e) => { console.error(e); w.body.replaceChildren(h('p.pad', null, 'This program could not start. Check the connection and open it again.')); });
    return w;
  }
  // the desktop got smaller: when a window no longer fits, all of them keep their share of the screen, so they stay side by side
  let was: [number, number] = [0, 0]; const refit = () => {
    const W = area.clientWidth, H = area.clientHeight, L = wins.filter((w) => !w.full && !w.el.hidden), kx = was[0] > W && L.some((w) => w.el.offsetLeft + w.el.offsetWidth > W) ? W / was[0] : 1, ky = was[1] > H && L.some((w) => w.el.offsetTop + w.el.offsetHeight > H) ? H / was[1] : 1;
    for (const { el: e } of L) { const own = !!e.style.height && !!e.querySelector('.rz'); let ww = e.offsetWidth, hh = e.offsetHeight; if (own) { ww = Math.min(W, Math.max(Math.min(240, ww), ww * kx)); hh = Math.min(H, Math.max(Math.min(180, hh), hh * ky)); e.style.width = ww + 'px'; e.style.height = hh + 'px'; } e.style.left = Math.max(0, Math.min(e.offsetLeft * kx, W - Math.min(ww, W))) + 'px'; e.style.top = Math.max(0, Math.min(e.offsetTop * ky, H - Math.min(hh, H))) + 'px'; }
  };
  new ResizeObserver(() => { if (root.hidden || !area.clientWidth) return; layout(); const small = phone(); if (!small) refit(); for (const w of wins) { if (small && !w.full && w.app !== 'dialog') w.maximise(true); w.onresize.forEach((f) => f()); } was = [area.clientWidth, area.clientHeight]; }).observe(root);

  // ---- switching windows from the keyboard: hold Alt, press ` (or Tab where the browser lets it through)
  let sw: { el: HTMLElement; L: Win[]; i: number } | null = null;
  addEventListener('keydown', (e) => {
    if (root.hidden) return; awake(); if (e.altKey && (e.key === '`' || e.key === 'Tab') && wins.length) { e.preventDefault(); if (!sw) { const L = wins.filter((w) => w.app !== 'dialog').sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex); if (!L.length) return; sw = { el: h('div.switch', { role: 'status' }), L, i: 0 }; root.append(sw.el); } sw.i = (sw.i + (e.shiftKey ? -1 : 1) + sw.L.length) % sw.L.length; sw.el.replaceChildren(h('div', null, sw.L.map((w, i) => h('span', { class: i === sw!.i ? 'on' : undefined }, icon(w.app === 'dialog' ? 'info' : APPS[w.app].icon, 32)))), h('p', null, sw.L[sw.i].name)); }
    else if (e.altKey && e.key === 'F4' && active) { e.preventDefault(); void active.close(); } else if (e.ctrlKey && e.key === 'Escape') { e.preventDefault(); startMenu(menu.hidden); }
  });
  addEventListener('keyup', (e) => { if (e.key === 'Alt' && sw) { const w = sw.L[sw.i]; sw.el.remove(); sw = null; w.focus(); } });
  // ---- idle: the screensaver
  let last = Date.now(); const awake = () => { last = Date.now(); }; root.addEventListener('pointermove', awake); root.addEventListener('pointerdown', awake);
  setInterval(() => { if (!root.hidden && look.saver !== 'none' && !document.hidden && !calm() && Date.now() - last > look.wait * 60000 && !root.querySelector('.boot, .saver, .bsod')) { last = Date.now(); if (idleRun) idleRun(); else void import('./apps/system').then((m) => m.runSaver(os)); } }, 5000);

  // ================================================================ start-up, log on, log off, turn off
  let booted = false; const pause = (ms: number, el?: HTMLElement) => new Promise<void>((r) => { const t = setTimeout(r, ms), k = () => { clearTimeout(t); removeEventListener('keydown', k); r(); }; el?.addEventListener('pointerdown', k); addEventListener('keydown', k); setTimeout(() => removeEventListener('keydown', k), ms); });
  async function boot(text = 'click to skip') { const b = h('div.boot', null, h('div.logo', null, icon('meadow', 96), h('p', null, h('b', null, 'Meadow'), h('span', null, 'Home Edition'))), h('div.prog', null, h('i')), h('small', null, text)); root.append(b); await pause(calm() ? 300 : 2100, b); return b; }
  function logon(auto: boolean) {
    return new Promise<void>((done) => {
      const pw = h('input.inp.pw', { type: 'text', 'aria-label': 'Password for Administrator', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), hint = h('p.hint', { hidden: true }); let t = 0; const enter = (who: string) => { clearTimeout(t); os.user = who; me.querySelector('b')!.textContent = who; el.classList.add('going'); el.querySelector('.lo-main')!.replaceChildren(h('p.wel', null, 'welcome')); sfx('logon'); setTimeout(() => { el.classList.add('bye'); setTimeout(() => el.remove(), calm() ? 0 : 320); done(); }, calm() ? 60 : 850); };
      const guest = h('button.usr', { type: 'button', onclick: () => enter('Guest') }, h('span.pic', null, icon('user', 48)), h('span', null, h('b', null, 'Guest'), h('small', null, auto ? 'Logging you on...' : 'No password needed')));
      const admin = h('div.usr', { role: 'button', tabindex: '0' }, h('span.pic', null, icon('shield', 48)), h('span', null, h('b', null, 'Administrator'), h('form.pwf', { hidden: true, onsubmit: (e: Event) => { e.preventDefault(); if (/^scope ?first!?$/i.test(pw.value.trim())) { enter('Administrator'); setTimeout(() => notify('You read the note', 'The password was stuck to the monitor. It usually is.'), 2600); } else { hint.hidden = false; hint.textContent = /'|--|1=1/.test(pw.value) ? 'Good instinct, but this box checks passwords properly.' : 'Hint: people write passwords down. Have a look at the monitor.'; sfx('error'); pw.select(); } } }, h('small', null, 'Type your password'), h('span', null, pw, h('button.go', { type: 'submit', 'aria-label': 'Log on' }, icon('go', 20))), hint)));
      const ask1 = () => { clearTimeout(t); guest.querySelector('small')!.textContent = 'No password needed'; admin.querySelector('form')!.hidden = false; admin.classList.add('on'); pw.focus(); }; admin.addEventListener('click', ask1); admin.addEventListener('keydown', (e) => { if (e.target === admin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ask1(); } });
      const el = h('div.logon', null, h('div.lo-top'), h('div.lo-main', null, h('div.lo-l', null, h('div.logo', null, icon('meadow', 72), h('p', null, h('b', null, 'Meadow'), h('span', null, 'Home Edition'))), h('p', null, 'To begin, click your user name')), h('div.lo-r', null, guest, admin)), h('div.lo-bot', null, h('button', { type: 'button', onclick: () => { el.remove(); hooks.leave(); } }, icon('power', 24), 'Turn off computer'), h('span', null, 'Guest can open everything. Nothing you do here can break anything.')));
      root.append(el); guest.focus({ preventScroll: true }); if (auto) t = window.setTimeout(() => enter('Guest'), 2600);
    });
  }
  const closeAll = async () => { for (const w of [...wins].reverse()) { await w.close(); if (wins.includes(w)) return false; } return true; };
  async function logOff() { if (!(await closeAll()) || root.querySelector('.logon')) return; sfx('logoff'); await logon(false); }
  function turnOff() {
    if (root.querySelector('.offbox')) return; closeMenus(); root.classList.add('grey'); const end = () => { root.classList.remove('grey'); box.remove(); }; const big = (ic: string, t: string, run: () => void) => h('button', { type: 'button', onclick: () => { end(); run(); } }, icon(ic, 40), h('span', null, t));
    const box = h('div.offbox', { role: 'dialog', 'aria-label': 'Turn off computer' }, h('div.ob', null, h('header', null, h('b', null, 'Turn off computer'), icon('meadow', 32)), h('div.obs', null, big('standby', 'Stand By', () => void import('./apps/system').then((m) => m.runSaver(os, 'blank'))), big('power', 'Turn Off', async () => { if (!(await closeAll())) return; sfx('logoff'); const s = h('div.logon.going', null, h('div.lo-top'), h('div.lo-main', null, h('p.wel.sm2', null, 'Meadow is shutting down...')), h('div.lo-bot')); root.append(s); await pause(calm() ? 200 : 1300, s); s.remove(); booted = false; hooks.off(); }), big('restart', 'Restart', async () => { if (!(await closeAll())) return; booted = false; void api.start(false); })), h('footer', null, h('button.btn', { type: 'button', onclick: end }, 'Cancel')))); root.append(box); box.querySelector<HTMLElement>('.obs button')?.focus({ preventScroll: true }); sfx('ding'); box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); end(); } });
  }
  function crash(why = 'MEADOW_RAN_OUT_OF_GRASS') {
    const el = h('div.bsod', { role: 'alert', tabindex: '0' }, h('p', null, 'A problem has been detected and Meadow has been paused to protect your daydream.'), h('p', null, why), h('p', null, 'If this is the first time you have seen this screen, well done. Not many people look in that folder. If it appears again, follow these steps:'), h('p', null, 'Check that the grass has been watered. If a new file was deleted, ask yourself why it was called do_not_delete. Remove any newly installed goats.'), h('p', null, 'Technical information:'), h('p', null, '*** STOP: 0x0000CA7F (0xDEADBEEF, 0x00000C0F, 0xFEEDFACE, 0x0BADF00D)'), h('p', null, 'No data was lost. This is a joke, not a real error.'), h('p', null, 'Press any key or click to restart.')); root.append(el); el.focus(); sfx('error');
    void pause(60000, el).then(async () => { el.remove(); for (const w of [...wins]) { w.mayClose = null; await w.close(); } booted = false; void api.start(false); });
  }
  const api = Object.assign(os, {
    layout,
    async start(quick: boolean, app?: AppId, arg?: string) {
      layout(); const first = !booted; if (first) { booted = true; if (!quick && !calm()) { const b = await boot(); const l = logon(true); b.remove(); await l; } }
      if (app) open(app, arg); else if (first && !wins.length) { if (store.get('nowelcome') !== '1') open('welcome'); else notify('Welcome back', 'Hacking Labs is a good place to start.', () => open('labs')); }
      if (first && !app && !touch()) setTimeout(() => { if (!root.hidden && !quick && !wins.some((w) => w.app !== 'welcome')) notify('Welcome to Meadow', 'New here? Open Hacking Labs. The first one takes about two minutes.', () => open('labs')); }, 2200);
    },
    // Esc closes menus, then a message box; with nothing like that open, pressing it twice gets up from the desk
    escape() {
      const s = root.querySelector('.saver, .switch'); if (s) return true; if (menuOpen()) { closeMenus(); return true; } if (!menu.hidden) { startMenu(false); startBtn.focus(); return true; } if (!balloon.hidden) { balloon.hidden = true; } if (active?.app === 'dialog') { void active.close(); return true; }
      if (Date.now() - lastEsc < 2600) return false; lastEsc = Date.now(); notify('Leaving?', 'Press Esc once more to go back to the room.', () => hooks.leave()); return true;
    },
  });
  void iconUrl; return api;
}
