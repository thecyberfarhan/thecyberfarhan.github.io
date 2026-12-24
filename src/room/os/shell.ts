// FarhanOS: start-up, desktop, windows, taskbar. Plain DOM, so it stays sharp, selectable and readable by screen readers.
import { h, store, touch, calm } from '../ui';
import { sfx, sound, onDeck, deck, play } from '../audio';
import { icon, mark } from './icons';
import { APPS, type App, type AppId } from './registry';
import type { RoomData } from '../types';
import type { Sky } from '../engine';

export interface Win { id: string; app: AppId; el: HTMLElement; body: HTMLElement; title(t: string): void; close(): void; focus(): void; onclose: (() => void)[]; onresize: (() => void)[]; full: boolean }
export interface Os { D: RoomData; open(app: AppId, arg?: string): Win | null; notify(t: string, b: string): void; sky: { get(): Sky; set(s: Sky): void }; leave(): void; found: { list: [string, string, boolean][]; reset(): void }; phone(): boolean; root: HTMLElement; crt(on: boolean): void }
export interface Hooks { sky: Os['sky']; leave(): void; found(): [string, string, boolean][]; resetFound(): void }

const DESK: AppId[] = ['resume', 'projects', 'writeups', 'certs', 'contact', 'terminal', 'flaw', 'lock', 'honey', 'worm', 'tape', 'trash'];
const MENU_L: AppId[] = ['about', 'resume', 'projects', 'writeups', 'certs', 'contact'], MENU_R: AppId[] = ['terminal', 'method', 'ai', 'flaw', 'lock', 'honey', 'worm', 'tape', 'notes', 'found', 'settings'];

export function createOs(root: HTMLElement, D: RoomData, hooks: Hooks) {
  const wins: Win[] = []; let z = 10, n = 0, active: Win | null = null;
  const area = h('div.os-area'), icons = h('div.os-icons', { role: 'group', 'aria-label': 'Desktop' }), tasks = h('div.os-tasks', { role: 'group', 'aria-label': 'Open windows' }), clock = h('time.os-clock'), wall = h('div.os-wall'), balloon = h('div.os-balloon', { role: 'status', hidden: true });
  const startBtn = h('button.os-start', { type: 'button', 'aria-expanded': 'false', 'aria-haspopup': 'true', html: mark + '<span>Start</span>' });
  const snd = h('button.os-tray', { type: 'button', 'aria-label': 'Sound', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path class="w" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.8"/><path class="m" d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>' });
  const crtLayer = h('div.os-crt', { 'aria-hidden': 'true' }), menu = h('div.os-menu', { hidden: true });
  root.append(wall, area, menu, balloon, h('div.os-bar', null, startBtn, tasks, h('div.os-right', null, snd, clock)), crtLayer); area.append(icons);

  const phone = () => root.clientWidth < 640 || root.clientHeight < 440;
  const os: Os = {
    D, root, phone, open, notify, leave: hooks.leave, crt(on) { crtLayer.hidden = !on; store.set('crt', on ? '1' : '0'); },
    sky: { get: hooks.sky.get, set(s) { hooks.sky.set(s); paintWall(); } }, found: { get list() { return hooks.found(); }, reset: hooks.resetFound },
  };
  const paintWall = () => { root.dataset.sky = hooks.sky.get(); }; paintWall(); crtLayer.hidden = store.get('crt') === '0';
  const tickClock = () => { const d = new Date(); clock.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); clock.dateTime = d.toISOString(); clock.title = d.toDateString(); }; tickClock(); setInterval(tickClock, 10000);
  const sndPaint = () => { snd.classList.toggle('off', !sound.on); snd.setAttribute('aria-pressed', String(sound.on)); }; sndPaint(); onDeck(sndPaint); snd.addEventListener('click', () => { sound.set(!sound.on); sndPaint(); });

  // ---- desktop icons: click selects, a second click (or Enter, or a tap on a phone) opens
  DESK.forEach((id) => {
    const a = APPS[id] as App, el = h('button.os-icon', { type: 'button', 'data-app': id }, h('i', { html: icon(a.icon) }), h('span', null, a.short ?? a.title));
    el.addEventListener('click', (e) => { const was = el.classList.contains('sel'); icons.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); if (touch() || e.detail === 0 || e.detail > 1 || was) { open(id); return; } el.classList.add('sel'); sfx('click'); });
    icons.append(el);
  });
  icons.addEventListener('keydown', (e) => { const all = [...icons.children] as HTMLElement[], i = all.indexOf(document.activeElement as HTMLElement); if (i < 0) return; const rows = Math.max(1, Math.round(icons.clientHeight / all[0].offsetHeight)), step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rows, ArrowLeft: -rows }[e.key]; if (step) { e.preventDefault(); all[Math.max(0, Math.min(all.length - 1, i + step))].focus(); } });
  area.addEventListener('pointerdown', (e) => { if (e.target === area || e.target === icons) icons.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); });

  // ---- start menu
  const item = (id: AppId) => h('button.os-item', { type: 'button', role: 'menuitem', onclick: () => { toggleMenu(false); open(id); } }, h('i', { html: icon(APPS[id].icon) }), h('span', null, APPS[id].title));
  menu.setAttribute('role', 'menu'); menu.append(
    h('div.os-me', null, h('b', null, D.name), h('span', null, `${D.role}, ${D.focus}`)),
    h('div.os-cols', null, h('div', null, MENU_L.map(item)), h('div', null, MENU_R.map(item))),
    h('div.os-foot', null, h('a.os-item', { href: '/lab/', role: 'menuitem' }, h('i', { html: icon('lab') }), h('span', null, 'Practice lab')), h('a.os-item', { href: '/', role: 'menuitem' }, h('i', { html: icon('file') }), h('span', null, 'Main site')), h('button.os-item', { type: 'button', role: 'menuitem', onclick: () => { toggleMenu(false); os.leave(); } }, h('i', { html: icon('room') }), h('span', null, 'Back to the room'))));
  function toggleMenu(on: boolean) { menu.hidden = !on; startBtn.setAttribute('aria-expanded', String(on)); startBtn.classList.toggle('on', on); if (on) { menu.querySelector<HTMLElement>('.os-item')?.focus({ preventScroll: true }); } }
  startBtn.addEventListener('click', () => { sfx('click'); toggleMenu(menu.hidden); });
  root.addEventListener('pointerdown', (e) => { if (!menu.hidden && !(e.target as Element).closest('.os-menu, .os-start')) toggleMenu(false); });
  menu.addEventListener('keydown', (e) => { const all = [...menu.querySelectorAll<HTMLElement>('.os-item')], i = all.indexOf(document.activeElement as HTMLElement); const s = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (s) { e.preventDefault(); all[(i + s + all.length) % all.length].focus(); } });

  let bt = 0; function notify(t: string, b: string) { balloon.replaceChildren(h('b', null, t), h('span', null, b)); balloon.hidden = false; clearTimeout(bt); bt = window.setTimeout(() => { balloon.hidden = true; }, 6500); } balloon.addEventListener('click', () => { balloon.hidden = true; });

  // ---- windows
  function setActive(w: Win | null) { active = w; wins.forEach((x) => { const on = x === w; x.el.classList.toggle('on', on); const b = tasks.querySelector(`[data-w="${x.id}"]`); b?.classList.toggle('on', on && !x.el.hidden); b?.setAttribute('aria-pressed', String(on && !x.el.hidden)); }); }
  function top() { return wins.filter((w) => !w.el.hidden).sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex)[0] ?? null; }
  function open(app: AppId, arg?: string): Win | null {
    const A = APPS[app] as App; if (!A) return null; balloon.hidden = true; const same = wins.find((w) => w.app === app && (!A.many || w.id === app + ':' + (arg ?? '')));
    if (same) { same.el.hidden = false; same.focus(); if (arg !== undefined && !A.many) (same as Win & { goto?: (a: string) => void }).goto?.(arg); return same; }
    const id = A.many ? app + ':' + (arg ?? '') : app, AW = area.clientWidth, AH = area.clientHeight, small = phone();
    const W = Math.min(A.size[0], AW - 16), H = Math.min(A.size[1], AH - 14), off = (n++ % 6) * 24, x = Math.max(6, Math.min(AW - W - 8, (AW - W) / 2 + off - 30 + (AW > 860 ? 50 : 0))), y = Math.max(root.matches('.filled, .bleed') ? 60 : 5, Math.min(AH - H - 6, (AH - H) / 2 - 14 + off * 0.7));
    const ttl = h('span.t', { id: `t-${id.replace(/\W/g, '-')}` }, A.title), bMin = h('button', { type: 'button', 'aria-label': 'Minimise', class: 'min' }), bMax = h('button', { type: 'button', 'aria-label': 'Maximise', class: 'max' }), bX = h('button', { type: 'button', 'aria-label': 'Close', class: 'cls' });
    const bar = h('header.os-title', null, h('i', { html: icon(A.icon) }), ttl, h('div.b', null, bMin, bMax, bX)), body = h(`div.os-body`), el = h('section.os-win', { role: 'dialog', 'aria-labelledby': ttl.id, tabindex: '-1', style: `left:${x}px;top:${y}px;width:${W}px;height:${H}px` }, bar, body, h('div.os-grip', { 'aria-hidden': 'true' })); body.classList.add('app-' + app);
    const task = h('button.os-task', { type: 'button', 'data-w': id }, h('i', { html: icon(A.icon) }), h('span', null, A.short ?? A.title));
    const w: Win = { id, app, el, body, full: false, onclose: [], onresize: [], title(t) { ttl.textContent = t; task.querySelector('span')!.textContent = t; }, focus() { el.style.zIndex = String(++z); setActive(w); if (!el.contains(document.activeElement)) el.focus({ preventScroll: true }); }, close() { sfx('close'); w.onclose.forEach((f) => f()); const i = wins.indexOf(w); if (i >= 0) wins.splice(i, 1); task.remove(); const done = () => el.remove(); if (calm()) done(); else { el.classList.add('bye'); setTimeout(done, 140); } const t = top(); setActive(t); if (t) t.el.focus({ preventScroll: true }); else (icons.querySelector<HTMLElement>(`[data-app="${app}"]`) ?? startBtn).focus({ preventScroll: true }); } };
    const full = (on: boolean) => { w.full = on; el.classList.toggle('full', on); bMax.setAttribute('aria-label', on ? 'Restore' : 'Maximise'); w.onresize.forEach((f) => f()); }; const mini = () => { el.hidden = true; sfx('click'); setActive(top()); };
    bMin.addEventListener('click', mini); bMax.addEventListener('click', () => { full(!w.full); sfx('click'); }); bX.addEventListener('click', () => w.close()); bar.addEventListener('dblclick', (e) => { if (!(e.target as Element).closest('button')) full(!w.full); });
    task.addEventListener('click', () => { if (w === active && !el.hidden) mini(); else { el.hidden = false; w.focus(); } }); el.addEventListener('pointerdown', () => { if (active !== w) w.focus(); }, true); el.addEventListener('focusin', () => { if (active !== w) { el.style.zIndex = String(++z); setActive(w); } });
    drag(bar, (dx, dy, s) => { if (w.full) return; el.style.left = Math.max(60 - s.w, Math.min(area.clientWidth - 60, s.x + dx)) + 'px'; el.style.top = Math.max(0, Math.min(area.clientHeight - 32, s.y + dy)) + 'px'; });
    drag(el.querySelector('.os-grip')!, (dx, dy, s) => { el.style.width = Math.max(280, Math.min(area.clientWidth - s.x, s.w + dx)) + 'px'; el.style.height = Math.max(200, Math.min(area.clientHeight - s.y, s.h + dy)) + 'px'; w.onresize.forEach((f) => f()); });
    function drag(grip: Element, move: (dx: number, dy: number, s: { x: number; y: number; w: number; h: number }) => void) { grip.addEventListener('pointerdown', (ev) => { const e = ev as PointerEvent; if (e.button || (e.target as Element).closest('button')) return; const s = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }, x0 = e.clientX, y0 = e.clientY; grip.setPointerCapture(e.pointerId); const mv = (q: Event) => { const p = q as PointerEvent; el.classList.add('drag'); move(p.clientX - x0, p.clientY - y0, s); }, up = () => { el.classList.remove('drag'); grip.removeEventListener('pointermove', mv); }; grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up, { once: true }); grip.addEventListener('pointercancel', up, { once: true }); }); }
    area.append(el); tasks.append(task); wins.push(w); if (small) full(true); sfx('open'); w.focus();
    void A.load().then((m) => { if (!el.isConnected) return; const r = m[A.fn](w, os, arg); if (r) (w as Win & { goto?: (a: string) => void }).goto = r as (a: string) => void; if (document.activeElement === el) (body.querySelector<HTMLElement>('[autofocus]'))?.focus({ preventScroll: true }); }).catch(() => body.replaceChildren(h('p.os-pad', null, 'This window could not load. Check the connection and open it again.')));
    return w;
  }
  addEventListener('resize', () => { if (root.hidden) return; for (const w of wins) { if (phone() && !w.full) { w.full = true; w.el.classList.add('full'); } w.el.style.left = Math.min(w.el.offsetLeft, Math.max(0, area.clientWidth - 120)) + 'px'; w.el.style.top = Math.min(w.el.offsetTop, Math.max(0, area.clientHeight - 60)) + 'px'; w.onresize.forEach((f) => f()); } });

  // ---- start-up: a short boot, skippable, and only once per visit
  let booted = false;
  async function boot(quick: boolean) {
    if (booted) return; booted = true; if (quick || calm()) return; const bar = h('i'), b = h('div.os-boot', { html: mark }); b.append(h('p', null, 'Farhan', h('b', null, 'OS')), h('div.p', null, bar), h('small', null, 'click to skip')); root.append(b); sfx('boot');
    await new Promise<void>((r) => { const t = setTimeout(r, 1900); b.addEventListener('pointerdown', () => { clearTimeout(t); r(); }); addEventListener('keydown', () => { clearTimeout(t); r(); }, { once: true }); }); b.classList.add('bye'); setTimeout(() => b.remove(), 380);
  }
  return Object.assign(os, {
    async start(quick: boolean, app?: AppId, arg?: string) { paintWall(); const first = !booted; await boot(quick); if (app) open(app, arg); else if (first && !wins.length) { open('about'); } if (first && !app && !touch()) setTimeout(() => notify('Welcome to FarhanOS', 'Drag windows around, double-click icons, press Esc to go back to the room.'), 900); },
    // Esc closes the menu first, then the window in front; false means there was nothing left to close
    escape() { if (!menu.hidden) { toggleMenu(false); startBtn.focus(); return true; } if (active && !active.el.hidden) { active.close(); return true; } return false; },
    deck: { play, deck },
  });
}
