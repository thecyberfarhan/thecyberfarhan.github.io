// The parts every window is made of: menus, toolbars, address and status bars, blue task panes, tabs, message boxes.
import { h } from '../ui';
import { icon } from './icons';
import { sfx } from '../audio';
import type { Os, Win } from './shell';

export type MenuItem = '-' | { t: string; run?: () => void; key?: string; icon?: string; on?: boolean; dot?: boolean; off?: boolean; bold?: boolean; sub?: MenuItem[] | (() => MenuItem[]) };
type Kid = Parameters<typeof h>[2];

// ------------------------------------------------------------------ menus
let openMenus: { el: HTMLElement; close(): void }[] = [];
export function closeMenus(from = 0) { for (const m of openMenus.splice(from)) m.close(); }
export const menuOpen = () => openMenus.length > 0;
export function popup(root: HTMLElement, items: MenuItem[], x: number, y: number, o: { level?: number; onclose?: () => void; cls?: string; edge?: number; back?: HTMLElement | null; lift?: number } = {}) {
  const level = o.level ?? 0; closeMenus(level); const back = o.back ?? (document.activeElement as HTMLElement | null); let timer = 0;
  const el = h('div.pop', { role: 'menu', tabindex: '-1', class: 'pop ' + (o.cls ?? '') }), btns: HTMLButtonElement[] = [];
  const openSub = (it: Exclude<MenuItem, '-'>, b: HTMLElement, focus: boolean) => { const r = b.getBoundingClientRect(), R = root.getBoundingClientRect(); const s = popup(root, typeof it.sub === 'function' ? it.sub() : it.sub!, r.right - R.left - 3, r.top - R.top - 3, { level: level + 1, cls: o.cls, edge: r.left - R.left + 3, back: b }); if (focus) s.querySelector<HTMLElement>('button:not([disabled])')?.focus({ preventScroll: true }); };
  for (const it of items) {
    if (it === '-') { el.append(h('hr')); continue; }
    const b = h('button', { type: 'button', role: it.on !== undefined ? 'menuitemcheckbox' : 'menuitem', disabled: !!it.off, 'aria-checked': it.on !== undefined ? String(it.on) : undefined, 'aria-haspopup': it.sub ? 'menu' : undefined, class: it.bold ? 'bold' : undefined }, h('i', null, it.on ? (it.dot ? '•' : '✓') : it.icon ? icon(it.icon) : null), h('span', null, it.t), h('kbd', null, it.key ?? ''), h('em', null, it.sub ? '▶' : ''));
    b.addEventListener('click', () => { if (it.sub) { openSub(it, b, true); return; } closeMenus(); back?.focus?.({ preventScroll: true }); it.run?.(); });
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; b.focus({ preventScroll: true }); clearTimeout(timer); timer = window.setTimeout(() => { if (it.sub) openSub(it, b, false); else closeMenus(level + 1); }, 220); });
    btns.push(b); el.append(b);
  }
  el.addEventListener('keydown', (e) => {
    const L = btns.filter((b) => !b.disabled), i = L.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); L[(i + (e.key === 'ArrowDown' ? 1 : -1) + L.length) % L.length]?.focus(); }
    else if (e.key === 'ArrowRight' && document.activeElement?.getAttribute('aria-haspopup')) { e.preventDefault(); e.stopPropagation(); (document.activeElement as HTMLElement).click(); }
    else if ((e.key === 'ArrowLeft' && level) || e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); closeMenus(level); back?.focus?.({ preventScroll: true }); }
  });
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); });
  root.append(el); const W = root.clientWidth, H = root.clientHeight, w = el.offsetWidth, hh = el.offsetHeight; let X = x, Y = y; if (X + w > W - 2) X = o.edge !== undefined ? Math.max(2, o.edge - w) : Math.max(2, W - w - 2); if (Y + hh > H - 2) Y = level || y - hh < 2 ? Math.max(2, H - hh - 2) : y - hh - (o.lift ?? 0); el.style.left = X + 'px'; el.style.top = Y + 'px';
  openMenus.push({ el, close: () => { clearTimeout(timer); el.remove(); o.onclose?.(); } }); if (!level) { sfx('menu'); el.focus({ preventScroll: true }); } return el;
}
export const inMenu = (t: Element) => !!t.closest('.pop, .mb');

// a window's menu bar; the menus are built each time they open, so ticks and greyed items are always right
export function menubar(w: Win, menus: Record<string, () => MenuItem[]>) {
  const names = Object.keys(menus), bar = h('div.mb', { role: 'menubar' }); let cur = -1;
  const show = (i: number) => { const b = bar.children[i] as HTMLElement, r = b.getBoundingClientRect(), R = w.os.root.getBoundingClientRect(); [...bar.children].forEach((x) => x.classList.remove('on')); b.classList.add('on'); cur = i; const el = popup(w.os.root, menus[names[i]](), r.left - R.left, r.bottom - R.top, { back: b, lift: r.height, onclose: () => { b.classList.remove('on'); if (cur === i) cur = -1; } }); cur = i; el.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); show((i + (e.key === 'ArrowRight' ? 1 : -1) + names.length) % names.length); } }); };
  names.forEach((n, i) => { const b = h('button', { type: 'button', role: 'menuitem', 'aria-haspopup': 'menu' }, n); b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (cur === i) { closeMenus(); cur = -1; } else show(i); }); b.addEventListener('click', (e) => { if (e.detail === 0) show(i); }); b.addEventListener('pointerenter', () => { if (cur >= 0 && cur !== i) show(i); }); bar.append(b); });
  return bar;
}

// ------------------------------------------------------------------ opening things. Two clicks up to this many ms apart count as a double click:
// half a second, the usual limit, is too short for a trackpad or a tired hand, and a click that only selects looks like a slow computer
export const TWICE = 900;
export function onOpen(el: HTMLElement, pick: () => void, run: () => void) { let t = 0; el.addEventListener('click', (e) => { const now = performance.now(), go = e.detail === 0 || (e as PointerEvent).pointerType === 'touch' || now - t < TWICE; t = go ? 0 : now; pick(); if (go) run(); }); }

// phone keyboards swap plain quotes and dashes for typographic ones, which no query or script understands: put the plain ones back while typing code
export function plainKeys(root: HTMLElement) { root.addEventListener('input', (e) => { const t = e.target; if (!(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) || !t.closest('.app-web, .app-token, .app-request, .app-codec, .app-hash, .app-scan, .app-cmd, .dlg') || !/[‘’“”–—]/.test(t.value)) return; const at = t.selectionStart ?? t.value.length, fix = (s: string) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '--'), head = fix(t.value.slice(0, at)); t.value = head + fix(t.value.slice(at)); t.setSelectionRange(head.length, head.length); }, true); }

// ------------------------------------------------------------------ toolbars, bars
export const tool = (ic: string, label: string, run: () => void, o: { text?: boolean; big?: boolean; title?: string } = {}) => h('button.tbtn', { type: 'button', title: o.title ?? label, 'aria-label': label, onclick: run }, icon(ic, o.big === false ? 16 : 24), o.text === false ? null : h('span', null, label));
export const toolbar = (...k: Kid[]) => h('div.tbr', { role: 'toolbar' }, k);
export const tsep = () => h('span.tsep', { 'aria-hidden': 'true' });
export const statusbar = (...k: Kid[]) => h('div.sb', null, k.map((x) => (x instanceof HTMLElement && x.tagName === 'SPAN' ? x : h('span', null, x))), h('i.grip', { 'aria-hidden': 'true' }));
export const btn = (t: string, run: () => void, cls = '') => h('button.btn', { type: 'button', class: ('btn ' + cls).trim(), onclick: run }, t);
export const lnk = (t: string, href: string, cls = 'btn') => h('a', { href, class: cls, target: '_blank', rel: 'noopener' }, t);
export const group = (t: string, ...k: Kid[]) => h('fieldset.grp', null, h('legend', null, t), k);
export function check(label: string, on: boolean, set: (v: boolean) => void) { const i = h('input', { type: 'checkbox', onchange: () => set(i.checked) }); i.checked = on; return h('label.chk', null, i, h('span', null, label)); }
export function radios(name: string, opts: [string, string][], cur: string, set: (v: string) => void) { const id = name + Math.random().toString(36).slice(2, 7); return h('div.rads', { role: 'radiogroup', 'aria-label': name }, opts.map(([v, t]) => { const i = h('input', { type: 'radio', name: id, value: v, onchange: () => set(v) }); i.checked = v === cur; return h('label.chk', null, i, h('span', null, t)); })); }
export const pick = (label: string, opts: [string, string][], set: (v: string) => void, cls = '') => { const s = h('select.inp', { 'aria-label': label, class: 'inp ' + cls, onchange: () => set(s.value) }, opts.map(([v, t]) => h('option', { value: v }, t))); return s; };
export function tabs(pages: [string, () => Node][], first = 0) {
  const bar = h('div.tabs', { role: 'tablist' }), page = h('div.page', { role: 'tabpanel' }), show = (i: number) => { [...bar.children].forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); (b as HTMLElement).tabIndex = k === i ? 0 : -1; }); page.replaceChildren(pages[i][1]()); };
  pages.forEach(([t], i) => bar.append(h('button', { type: 'button', role: 'tab', onclick: () => show(i) }, t))); bar.addEventListener('keydown', (e) => { const i = [...bar.children].indexOf(document.activeElement as Element), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d && i >= 0) { const n = (i + d + pages.length) % pages.length; show(n); (bar.children[n] as HTMLElement).focus(); } }); show(first); return Object.assign(h('div.tabbox', null, bar, page), { show });
}
// one blue box in the panel on the left of a folder window; click its header to fold it
export interface Task { icon?: string; t: string; run?: () => void; href?: string; off?: boolean }
export function taskbox(title: string, body: (Task | Node | null)[], main = false) {
  const inner = h('div.tb-in', null, body.filter(Boolean).map((x) => { if (x instanceof Node) return x; const t = x as Task, k = [t.icon ? icon(t.icon) : null, h('span', null, t.t)]; return t.href ? h('a.tl', { href: t.href, target: /^https?:|\.pdf$/.test(t.href) ? '_blank' : undefined, rel: 'noopener' }, k) : h('button.tl', { type: 'button', disabled: !!t.off, onclick: t.run }, k); }));
  const head = h('button.tb-h', { type: 'button', 'aria-expanded': 'true', onclick: () => { const f = box.classList.toggle('shut'); head.setAttribute('aria-expanded', String(!f)); } }, h('span', null, title), h('i')); const box = h('section.tbox', { class: main ? 'tbox main' : 'tbox' }, head, h('div.tb-w', null, inner)); return box;
}

// ------------------------------------------------------------------ message boxes. Resolves with the button pressed, or the text typed
export interface Ask { title: string; icon?: 'info' | 'warn' | 'error' | 'help' | string; text: Kid; input?: string; buttons?: string[]; sound?: boolean; wide?: number }
export function ask(os: Os, o: Ask, parent?: Win): Promise<string | null> {
  return new Promise((done) => {
    const bs = o.buttons ?? ['OK'], w = os.window({ app: 'dialog', title: o.title, icon: null, size: [o.wide ?? 340, 0], resizable: false, task: false, modal: parent }); let out: string | null = null;
    const inp = o.input !== undefined ? h('input.inp', { type: 'text', value: o.input, 'aria-label': o.title }) : null; const end = (v: string | null) => { out = v; w.close(); };
    const row = h('div.mrow', null, bs.map((b, i) => btn(b, () => end(inp ? (i === 0 ? inp.value : null) : b), i === 0 ? 'def' : '')));
    w.body.append(h('div.msg', null, o.icon ? icon(o.icon, 32) : null, h('div', null, typeof o.text === 'string' ? h('p', null, o.text) : o.text, inp)), row); w.onclose.push(() => done(out));
    w.el.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.target as Element).tagName !== 'BUTTON') { e.preventDefault(); (row.firstElementChild as HTMLElement).click(); } }); w.center(); if (o.sound !== false) sfx(o.icon === 'error' ? 'error' : o.icon === 'warn' ? 'warn' : 'ding'); if (inp) { inp.focus(); inp.select(); } else (row.firstElementChild as HTMLElement).focus({ preventScroll: true });
  });
}
export const say = (os: Os, title: string, text: Kid, ic: Ask['icon'] = 'info', parent?: Win) => ask(os, { title, text, icon: ic }, parent);

// a list with columns: click a heading to sort, a row to choose it, twice to open it
export interface Row { c: (string | Node)[]; icon?: string; by?: (string | number)[]; tone?: string }
export function listview(cols: [string, number][], o: { pick?: (i: number) => void; open?: (i: number) => void; label?: string } = {}) {
  let rows: Row[] = [], by = -1, dir = 1, sel = -1; const head = h('div.lvh', { role: 'row' }), body = h('div.lvb', { role: 'listbox', 'aria-label': o.label ?? 'List' }), el = h('div.lv', { style: `--lv:${cols.map(([, n]) => `minmax(0,${n}fr)`).join(' ')}` }, head, body);
  const text = (r: Row, k: number) => r.by?.[k] ?? (typeof r.c[k] === 'string' ? (r.c[k] as string) : (r.c[k] as Node).textContent ?? '');
  const paint = () => {
    head.replaceChildren(...cols.map(([t], k) => h('button', { type: 'button', 'aria-label': `Sort by ${t}`, onclick: () => { dir = by === k ? -dir : 1; by = k; paint(); } }, t, by === k ? h('i', null, dir > 0 ? '▲' : '▼') : null)));
    const order = rows.map((_, i) => i); if (by >= 0) order.sort((a, b) => { const x = text(rows[a], by), y = text(rows[b], by); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })) * dir; });
    body.replaceChildren(...order.map((i) => { const r = rows[i], b = h('button.lvr', { type: 'button', role: 'option', 'aria-selected': String(sel === i) }, r.c.map((c, k) => h('span', { style: r.tone && k === cols.length - 1 ? `color:${r.tone}` : undefined }, k === 0 && r.icon ? icon(r.icon) : null, c))); onOpen(b, () => { if (sel !== i) { sel = i; body.querySelectorAll('[aria-selected="true"]').forEach((x) => x.setAttribute('aria-selected', 'false')); b.setAttribute('aria-selected', 'true'); o.pick?.(i); } }, () => o.open?.(i)); return b; }));
  };
  body.addEventListener('keydown', (e) => { const L = [...body.children] as HTMLElement[], i = L.indexOf(document.activeElement as HTMLElement), t = e.key === 'ArrowDown' ? L[i + 1] : e.key === 'ArrowUp' ? L[i - 1] : null; if (t) { e.preventDefault(); t.focus(); if (t.getAttribute('aria-selected') !== 'true') { const n = sel; t.click(); if (n === sel) t.click(); } } });
  return { el, get sel() { return sel; }, set(R: Row[], keep = false) { rows = R; if (!keep || sel >= R.length) sel = -1; paint(); }, choose(i: number) { sel = i; paint(); if (i >= 0) o.pick?.(i); } };
}
