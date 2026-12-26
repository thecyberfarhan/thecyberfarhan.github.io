// Clover, the handheld. It runs the same programs as the computer, with the same saved data, but one at a time and made for a thumb.
// On a phone it fills the screen; anywhere else it is a small device floating in front of the room.
import { h, store, calm } from '../ui';
import { sfx, sound, onDeck } from '../audio';
import { icon } from './icons';
import { ADMIN, APPS, pIcon, SHAPES, type App, type AppId } from './registry';
import { closeMenus, menuOpen, plainKeys } from './kit';
import { note } from './log';
import { LAB } from './lab/desk';
import { progress } from './lab/net';
import type { Hooks, Os, Win, WinOpts } from './shell';
import type { RoomData } from '../types';

export type PocketId = 'today' | 'programs' | 'about' | 'boxes' | 'works' | 'cv' | 'read' | 'papers' | 'ink' | 'setup';
type Screen = (w: Win, os: PocketOs, arg?: string) => unknown;
export interface PocketOs extends Os { show(id: PocketId, arg?: string): Win | null; put(): void; computer(): void; around(): void; paint(): void }
const own = () => import('./apps/pocket') as Promise<unknown> as Promise<Record<PocketId, Screen>>;
const MINE: Record<PocketId, [string, string]> = { today: ['Today', 'home'], programs: ['Programs', 'projects'], about: ['Farhan', 'user'], boxes: ['Writeups', 'writeups'], works: ['Projects', 'projects'], cv: ['Résumé', 'resume'], read: ['Reader', 'wri'], papers: ['Certificates', 'certs'], ink: ['Ink', 'paint'], setup: ['Settings', 'control'] };
// programs the computer has in a wide form, and what the handheld opens instead
const INSTEAD: Partial<Record<AppId, PocketId>> = { writeups: 'boxes', projects: 'works', resume: 'cv', reader: 'read', certs: 'papers', welcome: 'today', computer: 'programs', control: 'setup' };
const SIGNS = ["'", '"', '-', '=', '<', '>', '/', '(', ')', ';', ':', '.', '+', '{', '}', '#'];

export function createPocket(root: HTMLElement, D: RoomData, hooks: Hooks & { computer(): void; around(): void }) {
  const wins: Win[] = [], stack: Win[] = []; let n = 0, active: Win | null = null, typing: HTMLInputElement | HTMLTextAreaElement | null = null;
  const area = h('div.area'), title = h('b', { id: 'pk-title' }, 'Today'), clock = h('button.pk-clock', { type: 'button', 'aria-label': 'Time' , onclick: () => open('clock') }), bubble = h('div.balloon', { role: 'status', hidden: true });
  const hard = (id: string, label: string, run: () => void, cls = '') => h('button', { type: 'button', class: 'pk-hb ' + cls, 'aria-label': label, title: label, onclick: () => { sfx('click'); run(); } }, icon(id, 24));
  const soft = (label: string, run: () => void, cls = '') => h('button', { type: 'button', class: 'pk-sb ' + cls, onclick: run }, label);
  const backBtn = soft('Back', () => back()), labBtn = soft('Lab', () => open('labs')), openBtn = soft('', () => pickOpen()), menuBtn = h('button.pk-leaf', { type: 'button', 'aria-label': 'All programs', onclick: () => { if (active?.app === ('programs' as AppId)) back(); else show('programs'); } }, icon('meadow', 24));
  const mute = h('button.pk-snd', { type: 'button', onclick: () => sound.set(!sound.on) }), paintMute = () => { mute.replaceChildren(icon(sound.on ? 'sound' : 'mute')); mute.setAttribute('aria-label', sound.on ? 'Sound is on' : 'Sound is off'); }; paintMute(); onDeck(paintMute);
  const keys = h('div.pk-keys', { role: 'group', 'aria-label': 'Signs', hidden: true }, SIGNS.map((s) => h('button', { type: 'button', onpointerdown: (e: Event) => { e.preventDefault(); insert(s); } }, s)));
  const slot = h('div.pk-slot'), bars = new Map<Win, Element>(); // the menu of the program in front sits in the bar at the bottom
  const pad = h('div.pk-pad', null, h('button', { type: 'button', class: 'up', 'aria-label': 'Scroll up', onclick: () => roll(-1) }), h('button', { type: 'button', class: 'mid', 'aria-label': 'Programs', onclick: () => { sfx('click'); show('programs'); } }), h('button', { type: 'button', class: 'down', 'aria-label': 'Scroll down', onclick: () => roll(1) }));
  const device = h('div.pk', { role: 'group', 'aria-label': 'Handheld' },
    h('div.pk-top', null, h('i.pk-led', { 'aria-hidden': 'true' }), h('span.pk-name', { 'aria-hidden': 'true' }, 'clover'), h('i.pk-ear', { 'aria-hidden': 'true' }), h('button.pk-put', { type: 'button', onclick: () => put() }, h('span', null, 'Put it down'))),
    h('div.pk-scr', null, h('div.pk-bar', null, menuBtn, title, mute, clock), area, h('div.pk-cmd', null, backBtn, labBtn, slot, openBtn), keys, bubble),
    h('div.pk-deck', null, hard('home', 'Today', () => home()), hard('resume', 'Résumé', () => show('cv')), pad, hard('labs', 'Hacking Labs', () => open('labs')), hard('contact', 'Write to Farhan', () => open('contact'))));
  root.classList.add('pocket'); root.append(device);
  const tick = () => { clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }; tick(); setInterval(tick, 5000);
  const dress = () => { root.dataset.case = store.get('set-case') || 'silver'; root.dataset.text = store.get('set-pktext') || 'm'; };

  const os: PocketOs = {
    D, root, area, wins, phone: () => true, open, window: make, notify, leave: () => put(), wide: { get: () => false, set() { /* it has one size */ } }, active: () => active, user: 'Guest', changed: new Set(), show, put, computer: () => hooks.computer(), around: () => hooks.around(), paint: dress,
    crt() { /* no tube in here */ }, look: { get: () => ({ scheme: 'blue', wall: 'meadow', saver: 'none', wait: 4, big: false, ...JSON.parse(store.get('look') ?? '{}') }), set(p) { store.set('look', JSON.stringify({ ...os.look.get(), ...p })); } },
    room: hooks.room, sky: hooks.sky, air: hooks.air, found: { get list() { return hooks.found(); }, reset: hooks.resetFound }, power: () => put(), crash() { notify('Clover', 'Nothing happened. A handheld has no lawn to run out of.'); }, idle() { /* the phone has its own screensaver */ },
  };
  const fire = () => os.changed.forEach((f) => f());

  // ---- one program at a time: the newest is on top, Back goes to the one before it
  const body = () => active?.body ?? area;
  function paint() {
    active = stack[stack.length - 1] ?? null; for (const w of wins) w.el.hidden = w !== active && !(w.app === 'dialog' && stack.includes(w)) && !(active?.app === 'dialog' && w === under()); title.textContent = (under() ?? active)?.name.replace(/ - (Compass|Hacking Labs|Notepad|Writer|Paint)$/, '') ?? 'Clover';
    const real = wins.filter((w) => w.app !== 'dialog'), top = under(); backBtn.disabled = !top || top.app === ('today' as AppId); for (const w of real) { const m = w.body.querySelector('.mb'); if (m) { bars.set(w, m); m.remove(); } } const bar = top ? bars.get(top) : undefined; if (slot.firstElementChild !== (bar ?? null)) slot.replaceChildren(...(bar ? [bar] : [])); openBtn.hidden = real.length < 3 || !!bar; openBtn.textContent = `${real.length - 1} open`; labBtn.hidden = !LAB.some((l) => store.get('set-lab') === l.id && !progress.done(l.id)) || top?.app === 'labs'; wins.forEach((w) => w.el.classList.toggle('on', w === active)); root.dataset.app = top?.app ?? '';
  }
  const under = () => [...stack].reverse().find((w) => w.app !== 'dialog') ?? null;
  const raise = (w: Win) => { const i = stack.indexOf(w); if (i >= 0) stack.splice(i, 1); stack.push(w); };
  function back(): boolean {
    if (menuOpen()) { closeMenus(); return true; } if (active?.app === 'dialog') { void active.close(); return true; } const t = under(); if (!t || t.app === ('today' as AppId)) return false; sfx('nav'); if (t.back?.()) return true; if (['programs', 'read', 'about', 'setup', 'papers'].includes(t.app)) void t.close(); else { stack.splice(stack.indexOf(t), 1); stack.unshift(t); const h1 = wins.find((w) => w.app === ('today' as AppId)); if (h1 && stack[stack.length - 1] !== h1 && !stack.slice(1).some((w) => w !== h1)) raise(h1); paint(); } active?.el.focus({ preventScroll: true }); return true;
  }
  const home = () => { closeMenus(); wins.filter((w) => w.app === 'dialog').forEach((w) => void w.close()); show('today'); };
  // what is running: switch to it, or close it
  function pickOpen() {
    closeMenus(); const box = make({ app: 'dialog', title: 'Open programs', icon: null, size: [300, 0], id: 'pk-open' }), list = () => { const L = wins.filter((w) => w.app !== 'dialog' && w.app !== ('today' as AppId)); if (!L.length) { void box.close(); return; } box.body.replaceChildren(h('div.pk-run', null, L.map((w) => h('div', null, h('button', { type: 'button', onclick: () => { void box.close(); raise(w); paint(); } }, w.name), h('button.x', { type: 'button', 'aria-label': `Close ${w.name}`, onclick: () => void w.close().then(list) }, '×'))))); }; list();
  }

  function make(o: WinOpts): Win {
    const id = o.id ?? `${o.app}#${n++}`, dialog = o.app === 'dialog' || !!o.modal, was = wins.find((x) => x.id === id && dialog); if (was) void was.close();
    const ttl = h('b', { id: `t-${id.replace(/\W/g, '-')}` }, o.title), inner = h('div.wb'); inner.classList.add('app-' + o.app); const el = h('section.win', { role: 'dialog', 'aria-labelledby': ttl.id, tabindex: '-1', class: dialog ? 'win dlg' : 'win full' }, dialog ? h('header.pk-dh', null, ttl, h('button', { type: 'button', 'aria-label': 'Close', onclick: () => void w.close() }, '×')) : h('span.sr', null, ttl), inner), shade = dialog ? h('div.pk-shade', { onpointerdown: (e: Event) => { e.preventDefault(); } }) : null;
    const w: Win = {
      id, app: o.app, os, el, body: inner, full: true, name: o.title, born: Date.now(), mayClose: null, onclose: [], onresize: [], title(t) { w.name = t; ttl.textContent = t; if (w === under()) paint(); fire(); }, icon() { /* the bar shows no pictures */ },
      focus() { raise(w); paint(); if (!el.contains(document.activeElement)) el.focus({ preventScroll: true }); }, minimise() { if (w === under()) back(); }, maximise() { /* always */ }, center() { /* always */ }, place() { /* always */ },
      async close() { if (!wins.includes(w)) return; if (w.mayClose && !(await w.mayClose())) return; const i = wins.indexOf(w); if (i < 0) return; wins.splice(i, 1); const k = stack.indexOf(w); if (k >= 0) stack.splice(k, 1); bars.delete(w); w.onclose.forEach((f) => f()); shade?.remove(); el.remove(); if (!stack.length || !under()) { const t = wins.find((x) => x.app === ('today' as AppId)); if (t) raise(t); } paint(); active?.el.focus({ preventScroll: true }); fire(); },
    };
    if (shade) area.append(shade); area.append(el); wins.push(w); w.focus(); if (!dialog) sfx('open'); fire(); const old = stack.filter((x) => x.app !== 'dialog' && x.app !== ('today' as AppId) && !x.mayClose); if (old.length > 7) void old[0].close(); /* a handheld has little memory */ return w;
  }
  function load(w: Win, name: string, ic: string, get: () => Promise<(w: Win) => unknown>) {
    const text = h('p', null, `Opening ${name}...`), box = h('div.opening', { role: 'status' }, icon(ic, 48), h('div', null, text, h('div.prog', null, h('i')))); const wait = window.setTimeout(() => w.body.replaceChildren(box), 140), slow = window.setTimeout(() => { text.textContent = 'The connection is slow. It opens by itself as soon as it arrives.'; }, 6000), stop = () => { clearTimeout(wait); clearTimeout(slow); };
    get().then((f) => { stop(); if (!wins.includes(w)) return; w.body.replaceChildren(); const r = f(w); if (typeof r === 'function') w.goto = r as (a: string) => void; paint(); }).catch((e: unknown) => { stop(); console.info(`${name} did not load`, e); note('programs', 'error', name, `${name} did not load`); if (wins.includes(w)) w.body.replaceChildren(h('div.opening.failed', { role: 'status' }, icon(ic, 48), h('div', null, h('p', null, `${name} did not load. The connection may have dropped.`), h('div.ln', null, h('button.btn.def', { type: 'button', onclick: () => load(w, name, ic, get) }, 'Try again'))))); });
  }
  function show(id: PocketId, arg?: string): Win | null {
    closeMenus(); bubble.hidden = true; const same = wins.find((w) => w.id === id); if (same) { same.focus(); if (same.goto && (arg !== undefined || id === 'today')) same.goto(arg ?? ''); return same; }
    const w = make({ app: id as unknown as AppId, id, title: MINE[id][0], icon: MINE[id][1], size: [0, 0] }); load(w, MINE[id][0], MINE[id][1], async () => { const m = await own(); return (x) => m[id](x, os, arg); }); return w;
  }
  function open(app: AppId, arg?: string): Win | null {
    if (INSTEAD[app]) return show(INSTEAD[app]!, arg); let A = APPS[app] as App | undefined; if (!A) return null; if (app === 'project') { const p = D.projects.find((x) => (x.slug ?? 'venv') === arg); if (!p) return null; if (!(arg! in SHAPES)) return p.slug ? show('read', 'projects/' + p.slug) : null; A = { ...A, title: p.name, icon: pIcon(p.slug) }; }
    if (ADMIN.includes(app)) { notify('Administrator only', 'That one needs the computer, and the password on the pink note.'); return null; } if (app === 'labs' && arg) store.set('set-lab', arg); closeMenus(); bubble.hidden = true;
    const id = A.many ? `${app}:${arg ?? Math.random()}` : app, same = wins.find((w) => w.id === id); if (same) { same.focus(); if (arg !== undefined) same.goto?.(arg); return same; } note('programs', 'info', A.short ?? A.title, `${A.short ?? A.title} was opened`);
    const w = make({ app, id, title: A.short ?? A.title, icon: A.icon, size: A.size }); load(w, A.short ?? A.title, A.icon, async () => { const m = await A!.load(); return (x) => m[A!.fn](x, os, arg); }); return w;
  }

  let bt = 0; function notify(t: string, b: string, run?: () => void) { bubble.replaceChildren(h('div', null, icon('info'), h('b', null, t), h('button', { type: 'button', 'aria-label': 'Close', onclick: (e: Event) => { e.stopPropagation(); bubble.hidden = true; } }, '×')), h('p', null, b)); bubble.onclick = () => { bubble.hidden = true; run?.(); }; bubble.hidden = false; sfx('balloon'); clearTimeout(bt); bt = window.setTimeout(() => { bubble.hidden = true; }, 6000 + b.length * 30); }

  // ---- the scroll pad: whatever can scroll under the middle of the screen
  function roll(d: number) { const L = [active?.el, ...body().querySelectorAll<HTMLElement>('*')].filter((e): e is HTMLElement => !!e && e.clientHeight > 90 && e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)), e = L.sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0]; e?.scrollBy({ top: d * e.clientHeight * 0.8, behavior: calm() ? 'auto' : 'smooth' }); sfx('nav'); }

  // ---- the keyboard of the phone: give it the room it needs, and put the signs it hides within reach
  const field = (e: EventTarget | null): e is HTMLInputElement | HTMLTextAreaElement => (e instanceof HTMLInputElement && /^(text|search|number|)$/.test(e.type)) || e instanceof HTMLTextAreaElement;
  const code = () => !!typing?.closest('.app-web, .app-token, .app-request, .app-codec, .app-hash, .app-cmd, .app-scan, .dlg'); plainKeys(root);
  root.addEventListener('focusin', (e) => { if (field(e.target) && !e.target.readOnly) { typing = e.target; fitKeys(); setTimeout(() => typing?.scrollIntoView({ block: 'nearest' }), 320); } }); root.addEventListener('focusout', () => { typing = null; setTimeout(fitKeys, 60); });
  function insert(s: string) { const t = typing; if (!t) return; const a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? a; t.setRangeText(s, a, b, 'end'); t.dispatchEvent(new InputEvent('input', { bubbles: true, data: s, inputType: 'insertText' })); }
  const vv = window.visualViewport; function fitKeys() { if (root.hidden) return; const H = vv?.height ?? innerHeight, tall = Math.max(document.documentElement.clientHeight, innerHeight), up = !!typing && matchMedia('(pointer: coarse)').matches && (tall - H > 120 || H < full - 120); root.classList.toggle('typing', up); keys.hidden = !(typing && code() && (up || matchMedia('(pointer: coarse)').matches)); root.style.setProperty('--vh', up || H < tall - 4 ? `${H}px` : '100dvh'); root.style.setProperty('--vt', up ? `${vv?.offsetTop ?? 0}px` : '0px'); }
  let full = innerHeight, wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; full = innerHeight; } else full = Math.max(full, innerHeight); fitKeys(); wins.forEach((w) => w.onresize.forEach((f) => f())); }); vv?.addEventListener('resize', fitKeys); vv?.addEventListener('scroll', fitKeys);
  root.addEventListener('pointerdown', (e) => { const t = e.target as Element; if (!t.closest('.pop') && !t.closest('.mb') && menuOpen()) closeMenus(); }, true); progress.on.add((l) => { if (l && store.get('set-lab') === l) store.set('set-lab', ''); paint(); });

  // ---- the back button of the phone goes back in here before it leaves the page
  let guard = false; const hold = () => { if (!guard) { history.pushState({ clover: 1 }, ''); guard = true; } };
  addEventListener('popstate', () => { if (root.hidden || !guard) return; guard = false; if (back()) hold(); else hooks.leave(); });
  function put() { if (guard) { guard = false; history.back(); } hooks.leave(); }
  return Object.assign(os, { layout() { fitKeys(); }, noRoom() { root.querySelector('.pk-put span')!.textContent = 'To the site'; }, escape(): boolean { if (menuOpen()) { closeMenus(); return true; } return back(); },
    async start(_quick: boolean, app?: AppId, arg?: string) { dress(); full = innerHeight; fitKeys(); if (!wins.length) show('today'); if (app) open(app, arg); hold(); paint(); } });
}
