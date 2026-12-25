// Writer, the word processor. The résumé, the writeups and the visitor's own documents all open in it, as plain
// documents: one typeface, black on white, nothing left of the way the site shows them.
import { h, link, touch } from '../../ui';
import { sfx } from '../../audio';
import { icon } from '../icons';
import { ask, btn, closeMenus, menubar, popup, say, statusbar, type MenuItem } from '../kit';
import { clean, files } from '../files';
import { doc, early } from '../docs';
import { eachBlock } from '../cv';
import type { Os, Win } from '../shell';

const FONTS = ['Arial', 'Comic Sans MS', 'Courier New', 'Georgia', 'Tahoma', 'Times New Roman', 'Trebuchet MS', 'Verdana'], SIZES = [8, 10, 12, 14, 18, 24, 36];
const INKS = ['#000000', '#800000', '#008000', '#808000', '#000080', '#800080', '#008080', '#808080', '#c0c0c0', '#ff0000', '#00c000', '#c0a000', '#0000ff', '#ff00ff', '#00a0a0', '#ffffff'];

// ------------------------------------------------------------------ any HTML in, a plain document out. Only the tags below survive
const KEEP: Record<string, string> = { p: 'p', h1: 'h1', h2: 'h2', h3: 'h3', h4: 'h3', h5: 'h3', ul: 'ul', ol: 'ol', li: 'li', strong: 'b', b: 'b', em: 'i', i: 'i', u: 'u', code: 'code', pre: 'pre', table: 'table', thead: 'thead', tbody: 'tbody', tr: 'tr', td: 'td', th: 'th', br: 'br', blockquote: 'blockquote', a: 'a', img: 'img', font: 'font', div: 'div', hr: 'hr' };
export function plain(from: Node, into: Node = document.createDocumentFragment()): Node {
  from.childNodes.forEach((n) => {
    if (n.nodeType === 3) { into.appendChild(document.createTextNode(n.nodeValue ?? '')); return; } if (n.nodeType !== 1) return; const e = n as Element, t = e.localName;
    if (['script', 'style', 'button', 'nav', 'svg', 'template', 'iframe', 'figcaption', 'input'].includes(t) || e.matches('.finish, .pn, .end, .fig-n')) return;
    if (t === 'pre') { const o = h('pre'); o.textContent = (e.textContent ?? '').replace(/\n+$/, ''); into.appendChild(o); return; }
    if (e.matches('p.label')) { into.appendChild(h('h2', null, e.textContent ?? '')); return; } if (e.matches('p.aside, p.stamp')) { const o = h('p'), i = h('i'); plain(e, i); o.append(i); into.appendChild(o); return; }
    const k = KEEP[t]; if (!k || (t === 'div' && from !== undefined && !e.hasAttribute('align'))) { plain(e, into); return; }
    const o = document.createElement(k); if (k === 'a') { const u = e.getAttribute('href') ?? ''; if (/^(https?:|mailto:|\/|#)/.test(u)) o.setAttribute('href', u); } if (k === 'img') { const u = e.getAttribute('src') ?? ''; if (!/^(\/|data:image\/)/.test(u)) return; o.setAttribute('src', u); o.setAttribute('alt', e.getAttribute('alt') ?? ''); o.setAttribute('loading', 'lazy'); }
    for (const a of k === 'font' ? ['face', 'size', 'color'] : k === 'p' || k === 'div' || k[0] === 'h' ? ['align'] : []) { const v = e.getAttribute(a); if (v && /^[\w #,'-]{1,40}$/.test(v)) o.setAttribute(a, v); }
    plain(e, o); into.appendChild(o);
  }); return into;
}

export interface Paper { icon?: string; name: string; note?: string; file?(): MenuItem[]; view?(): MenuItem[]; save?(): void; extra?: Node[]; print?: string; status?: string }
const last = { face: 'Arial', size: 10 };
export function writer(w: Win, os: Os, o: Paper) {
  const edit = !touch(), page = h('article.wp.sel-ok', { tabindex: '0', 'data-focus': '', role: 'document', 'aria-label': o.name, spellcheck: 'false' }), desk = h('div.wdesk', null, page), info = h('span', null, o.status ?? 'For Help, press F1'), num = h('span', null, 'NUM'); if (edit) page.contentEditable = 'true';
  let zoom = 1; const show = { bar: true, format: edit, ruler: true, status: true };
  const cmd = (c: string, v?: string) => { page.focus({ preventScroll: true }); document.execCommand('styleWithCSS', false, 'false'); document.execCommand(c, false, v); state(); };
  // ---- what the buttons do
  const T = (ic: string, label: string, run: () => void, key = '') => h('button.fb1', { type: 'button', title: label + (key ? ` (${key})` : ''), 'aria-label': label, onmousedown: (e: Event) => e.preventDefault(), onclick: run }, icon(ic));
  const saveCopy = async () => { const n = await ask(os, { title: 'Save As', icon: 'save', text: 'File name (it goes in My Documents, in this browser):', input: o.name.replace(/\.wri$/, ''), buttons: ['Save', 'Cancel'] }, w); if (!n) return; const f = clean(n, 'wri'); files.save({ name: f, kind: 'doc', data: page.innerHTML }); os.notify('Saved', `${f} is in My Documents.`); }; const save = o.save ?? (() => void saveCopy());
  let q = ''; const find = async (again = false) => {
    if (!again || !q) { const r = await ask(os, { title: 'Find', icon: 'search', text: 'Find what:', input: q || (getSelection()?.toString() ?? '').slice(0, 60), buttons: ['Find Next', 'Cancel'] }, w); if (!r) return; q = r; }
    const walk = document.createTreeWalker(page, NodeFilter.SHOW_TEXT), L: { n: Text; at: number }[] = []; let all = ''; while (walk.nextNode()) { const n = walk.currentNode as Text; L.push({ n, at: all.length }); all += n.data; } const sel = getSelection()!, here = L.find((x) => x.n === sel.focusNode), from = here ? here.at + sel.focusOffset : 0, low = all.toLowerCase(); let i = low.indexOf(q.toLowerCase(), from); if (i < 0) i = low.indexOf(q.toLowerCase());
    if (i < 0) { void ask(os, { title: 'Writer', icon: 'info', text: `Writer has finished searching the document. "${q}" was not found.` }, w); return; } const spot = (k: number) => { const x = [...L].reverse().find((y) => y.at <= k)!; return [x.n, k - x.at] as const; }, r = document.createRange(); r.setStart(...spot(i)); r.setEnd(...spot(i + q.length)); page.focus({ preventScroll: true }); sel.removeAllRanges(); sel.addRange(r); const b = r.getBoundingClientRect(), d = desk.getBoundingClientRect(); desk.scrollTop += b.top - d.top - d.height / 3;
  };
  const print = () => { if (o.print) window.open(o.print, '_blank', 'noopener'); }, when = () => cmd('insertText', new Date().toLocaleString()), clip = (c: 'cut' | 'copy') => () => { page.focus({ preventScroll: true }); document.execCommand(c); }, paste = () => void navigator.clipboard?.readText?.().then((t) => cmd('insertText', t), () => say(os, 'Paste', 'Your browser keeps the clipboard to itself. Press Ctrl+V instead.', 'info', w));
  const face = h('select.inp', { 'aria-label': 'Font', onchange: () => { last.face = face.value; cmd('fontName', face.value); } }, FONTS.map((f) => h('option', { value: f }, f))), size = h('select.inp', { 'aria-label': 'Font size', onchange: () => { last.size = +size.value; cmd('fontSize', String(SIZES.indexOf(+size.value) + 1)); } }, SIZES.map((s) => h('option', { value: String(s) }, String(s))));
  const F = (id: string, label: string, c: string, inner: Node | string, key = '') => h('button.fb1', { type: 'button', 'data-c': c, 'aria-pressed': 'false', title: label + (key ? ` (${key})` : ''), 'aria-label': label, class: 'fb1 f-' + id, onmousedown: (e: Event) => e.preventDefault(), onclick: () => cmd(c) }, inner), al = (k: string) => h('span.al', { class: 'al al-' + k }, h('i'), h('i'), h('i'), h('i'));
  const ink = h('button.fb1.f-ink', { type: 'button', title: 'Colour', 'aria-label': 'Text colour', onmousedown: (e: Event) => e.preventDefault(), onclick: () => { const r = ink.getBoundingClientRect(), R = os.root.getBoundingClientRect(), el = popup(os.root, [], r.left - R.left, r.bottom - R.top, { cls: 'inks' }); el.append(...INKS.map((c) => h('button', { type: 'button', 'aria-label': c, style: `background:${c}`, onmousedown: (e: Event) => e.preventDefault(), onclick: () => { closeMenus(); cmd('foreColor', c); } }))); } }, h('b', null, 'A'), h('i'));
  const std = h('div.wbar', { role: 'toolbar', 'aria-label': 'Standard' }, h('i.gr1'), T('note', 'New', () => void os.open('writer')), T('open', 'Open', () => void os.open('docs')), T('save', o.save ? 'Save' : 'Save a copy', save, 'Ctrl+S'), h('span.tsep'), o.print ? T('print', 'Print', print) : null, T('search', 'Find', () => void find(), 'Ctrl+F'), ...(edit ? [h('span.tsep'), T('cut', 'Cut', clip('cut'), 'Ctrl+X'), T('copy', 'Copy', clip('copy'), 'Ctrl+C'), T('paste', 'Paste', paste, 'Ctrl+V'), T('undo', 'Undo', () => cmd('undo'), 'Ctrl+Z'), h('span.tsep'), T('history', 'Date and time', when)] : []), ...(o.extra?.length ? [h('span.tsep'), ...o.extra] : []));
  const fmt = h('div.wbar', { role: 'toolbar', 'aria-label': 'Format' }, h('i.gr1'), face, size, h('span.tsep'), F('b', 'Bold', 'bold', 'B', 'Ctrl+B'), F('i', 'Italic', 'italic', 'I', 'Ctrl+I'), F('u', 'Underline', 'underline', 'U', 'Ctrl+U'), ink, h('span.tsep'), F('l', 'Align left', 'justifyLeft', al('l')), F('c', 'Centre', 'justifyCenter', al('c')), F('r', 'Align right', 'justifyRight', al('r')), h('span.tsep'), F('d', 'Bullets', 'insertUnorderedList', h('span.al.al-d', null, h('i'), h('i'), h('i'))));
  // ---- the ruler: inches, and two markers that really move the edges of the text
  const mL = h('i.mk.ml', { title: 'Left indent' }), mR = h('i.mk.mr', { title: 'Right indent' }), ruler = h('div.wrul', { 'aria-hidden': 'true' }, h('div.wrin', null, Array.from({ length: 10 }, (_, i) => h('b', { style: `left:${(i + 1) * 96}px` }, String(i + 1))), mL, mR)); let left = 0, right = 624;
  const edges = () => { page.style.setProperty('--l', `${left}px`); page.style.setProperty('--w', `${right}px`); mL.style.left = left + 'px'; mR.style.left = Math.min(right, Math.max(200, desk.clientWidth - 40)) + 'px'; }; const pull = (m: HTMLElement, set: (x: number) => void) => m.addEventListener('pointerdown', (e) => { e.preventDefault(); m.setPointerCapture(e.pointerId); const x0 = ruler.firstElementChild!.getBoundingClientRect().left, mv = (p: PointerEvent) => { set(Math.round((p.clientX - x0) / 12) * 12); edges(); }; m.addEventListener('pointermove', mv); m.addEventListener('pointerup', () => m.removeEventListener('pointermove', mv), { once: true }); }); pull(mL, (x) => { left = Math.max(0, Math.min(right - 144, x)); }); pull(mR, (x) => { right = Math.max(left + 144, Math.min(940, x)); });
  desk.addEventListener('scroll', () => { (ruler.firstElementChild as HTMLElement).style.transform = `translateX(${-desk.scrollLeft}px)`; });
  function state() {
    if (!edit) return; const s = getSelection(), at = s?.focusNode; if (!at || !page.contains(at)) return; for (const b of fmt.querySelectorAll<HTMLElement>('[data-c]')) { let on = false; try { on = document.queryCommandState(b.dataset.c!); } catch { /* not known here */ } b.setAttribute('aria-pressed', String(on)); }
    const el = (at.nodeType === 1 ? at : at.parentElement) as HTMLElement, cs = getComputedStyle(el), f = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(), pt = (parseFloat(cs.fontSize) * 0.75) / zoom; face.value = FONTS.includes(f) ? f : 'Arial'; size.value = String(SIZES.reduce((a, b) => (Math.abs(b - pt) < Math.abs(a - pt) ? b : a)));
  }
  const watch = () => { if (page.contains(document.activeElement) || document.activeElement === page) state(); }; document.addEventListener('selectionchange', watch); w.onclose.push(() => document.removeEventListener('selectionchange', watch));
  page.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData?.getData('text/plain') ?? ''); });
  page.addEventListener('click', (e) => { const a = (e.target as Element).closest('a'); if (!a) return; e.preventDefault(); const u = a.getAttribute('href') ?? ''; if (u.startsWith('#')) { page.querySelector(`[id="${CSS.escape(u.slice(1))}"]`)?.scrollIntoView(); return; } if (u.startsWith('mailto:')) location.href = u; else if (u) window.open(u, '_blank', 'noopener'); });
  const paint = () => { std.hidden = !show.bar; fmt.hidden = !show.format; ruler.hidden = !show.ruler; bar.hidden = !show.status; page.style.setProperty('--z', String(zoom)); edges(); }, tog = (k: keyof typeof show, t: string): MenuItem => ({ t, on: show[k], run: () => { show[k] = !show[k]; paint(); } });
  const bar = statusbar(info, num); num.classList.add('fix');
  w.body.append(menubar(w, {
    File: () => [{ t: 'New', icon: 'note', run: () => void os.open('writer') }, { t: 'Open...', icon: 'open', run: () => void os.open('docs') }, { t: o.save ? 'Save' : 'Save a copy...', icon: 'save', key: 'Ctrl+S', run: save }, ...(o.save ? [{ t: 'Save As...', run: () => void saveCopy() }] : []), ...(o.print ? ['-' as const, { t: 'Print...', icon: 'print', run: print }] : []), ...(o.file ? ['-' as const, ...o.file()] : []), '-', { t: 'Exit', run: () => void w.close() }],
    Edit: () => [...(edit ? [{ t: 'Undo', key: 'Ctrl+Z', icon: 'undo', run: () => cmd('undo') }, '-' as const, { t: 'Cut', key: 'Ctrl+X', icon: 'cut', run: clip('cut') }, { t: 'Copy', key: 'Ctrl+C', icon: 'copy', run: clip('copy') }, { t: 'Paste', key: 'Ctrl+V', icon: 'paste', run: paste }] : []), { t: 'Select All', key: 'Ctrl+A', run: () => { page.focus({ preventScroll: true }); getSelection()?.selectAllChildren(page); } }, '-', { t: 'Find...', key: 'Ctrl+F', icon: 'search', run: () => void find() }, { t: 'Find Next', key: 'F3', run: () => void find(true) }],
    View: () => [tog('bar', 'Toolbar'), ...(edit ? [tog('format', 'Format Bar')] : []), tog('ruler', 'Ruler'), tog('status', 'Status Bar'), '-', { t: 'Text Size', sub: [0.85, 1, 1.2, 1.45].map((z, i) => ({ t: ['Small', 'Normal', 'Large', 'Largest'][i], on: zoom === z, dot: true, run: () => { zoom = z; paint(); } })) }, ...(o.view ? ['-' as const, ...o.view()] : [])],
    ...(edit ? { Insert: () => [{ t: 'Date and Time', icon: 'history', run: when }], Format: () => [{ t: 'Bold', key: 'Ctrl+B', run: () => cmd('bold') }, { t: 'Italic', key: 'Ctrl+I', run: () => cmd('italic') }, { t: 'Underline', key: 'Ctrl+U', run: () => cmd('underline') }, '-', { t: 'Bullet Style', run: () => cmd('insertUnorderedList') }, { t: 'Paragraph', sub: [['Left', 'justifyLeft'], ['Centre', 'justifyCenter'], ['Right', 'justifyRight']].map(([t, c]) => ({ t, run: () => cmd(c) })) }] } : {}),
    Help: () => [{ t: 'About Writer', icon: 'wri', run: () => void say(os, 'About Writer', o.note ?? 'A small word processor. What you save stays in this browser.', 'wri', w) }],
  }), std, fmt, ruler, desk, bar); paint(); w.onresize.push(edges); setTimeout(edges, 60);
  w.el.addEventListener('keydown', (e) => { const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (c && k === 's') { e.preventDefault(); save(); } else if (c && k === 'f') { e.preventDefault(); void find(); } else if (e.key === 'F3') { e.preventDefault(); void find(true); } else if (e.key === 'F1') { e.preventDefault(); os.open('help'); } });
  return { page, info, desk, set: (k: Node) => { page.replaceChildren(k); desk.scrollTop = 0; } };
}

// ------------------------------------------------------------------ a blank page, or one the visitor saved
export function blank(w: Win, os: Os, arg?: string) {
  let name = arg ?? '', was = ''; const f = arg ? files.get(arg) : undefined;
  const save = async (): Promise<boolean> => { if (!name) { const n = await ask(os, { title: 'Save As', icon: 'save', text: 'File name (it goes in My Documents, in this browser):', input: 'Document', buttons: ['Save', 'Cancel'] }, w); if (!n) return false; name = clean(n, 'wri'); } files.save({ name, kind: 'doc', data: W.page.innerHTML }); was = W.page.innerHTML; w.title(`${name} - Writer`); W.info.textContent = 'Saved'; sfx('click'); return true; };
  const W = writer(w, os, { name: name || 'Document', save: () => void save() }); if (f) W.set(plain(new DOMParser().parseFromString(f.data, 'text/html').body)); was = W.page.innerHTML; w.title(`${name || 'Document'} - Writer`);
  w.mayClose = async () => { if (W.page.innerHTML === was) return true; const r = await ask(os, { title: 'Writer', icon: 'warn', text: `Save changes to ${name || 'Document'}?`, buttons: ['Yes', 'No', 'Cancel'] }, w); return r === 'Yes' ? save() : r === 'No'; };
}

// ------------------------------------------------------------------ the résumé, set like one typed in a word processor
export function resume(w: Win, os: Os) {
  const D = os.D, pdf = h('a', { href: D.resume, download: '', class: 'fb1 wide', title: 'Download the résumé as a PDF' }, icon('pdf'), 'Download PDF');
  const W = writer(w, os, { name: 'Résumé', icon: 'resume', print: D.resume, extra: [pdf], note: 'The whole résumé, word for word the same as the PDF. You may type in it; nothing you change here is saved on the site.', status: 'The same text as the PDF', file: () => [{ t: 'Download PDF', icon: 'pdf', run: () => pdf.click() }, { t: 'Send a message', icon: 'contact', run: () => void os.open('contact') }] });
  W.set(eachBlock((k, a, b) => (k === 'name' ? h('h1', { align: 'center' }, a) : k === 'mid' ? h('p', { align: 'center' }, a) : k === 'h' ? h('h2.rule', null, a) : k === 'job' ? h('p.job', null, h('b', null, a), h('span', null, b)) : k === 'sub' ? h('p.under', null, h('i', null, a)) : k === 'list' ? h('ul', null, a) : h('p', null, a)))); W.page.classList.add('cv');
}

// ------------------------------------------------------------------ a page of this site as a document. Fetched once, kept in memory
export function reader(w: Win, os: Os, arg = '') {
  const [kind, slug] = arg.split('/'), D = os.D, url = `/${kind}/${slug}.html`, isW = kind === 'writeups', a = D.writeups.find((x) => x.slug === slug), b = D.projects.find((x) => x.slug === slug); const title = isW ? a?.title : b?.name;
  if (!title) { w.body.append(h('div.msg', null, icon('error', 32), h('div', null, h('p', null, 'Writer cannot find that document.'))), h('div.mrow', null, btn('OK', () => void w.close(), 'def'))); return; }
  w.title(`${isW ? title : 'Read me, ' + title} - Writer`); const L = isW ? D.writeups.map((x) => ({ s: x.slug, t: x.title })) : D.projects.filter((p) => p.slug).map((p) => ({ s: p.slug!, t: p.name })), i = L.findIndex((x) => x.s === slug), at = (n: number) => L[(i + n + L.length) % L.length], jump = (s: string) => { void w.close(); os.open('reader', `${kind}/${s}`); };
  const W = writer(w, os, { name: isW ? title : `${title} read me`, print: url, note: 'The text comes from the site. You may type in it; nothing you change here is saved there.', status: 'Opening', file: () => [1, 2, 3, 4].map((n) => ({ t: `${n} ${at(n).t}`, run: () => jump(at(n).s) })), view: () => [{ t: 'See it on the site', icon: 'web', run: () => { window.open(url, '_blank', 'noopener'); } }, ...(!isW && b?.href ? [{ t: 'Code on GitHub', icon: 'code', run: () => { window.open(b.href, '_blank', 'noopener'); } }] : [])] });
  const top = () => isW && a ? [h('h1', null, title), h('p', null, h('b', null, 'Platform: '), a.platform, '    ', h('b', null, 'Difficulty: '), a.level, '    ', h('b', null, 'Date: '), a.date)] : [h('h1', null, title), b ? h('p', null, h('i', null, b.tagline)) : ''];
  const get = async () => {
    const late = h('div.ln', { hidden: true }, btn('Open it on the site', () => { window.open(url, '_blank', 'noopener'); })), text = h('p', null, `Opening ${title}...`), box = h('div.opening', { role: 'status', contenteditable: 'false' }, icon('wri', 48), h('div', null, text, h('div.prog', null, h('i')), late)); W.page.hidden = true; W.desk.append(box); W.info.textContent = 'Opening';
    const t = setTimeout(() => { late.hidden = false; text.textContent = 'This is taking longer than usual. The connection may be slow.'; }, 6000);
    try { const src = await doc(`${kind}/${slug}`); if (!os.wins.includes(w)) return; const f = document.createDocumentFragment(); f.append(...top(), plain(src)); box.remove(); W.page.hidden = false; W.set(f); W.info.textContent = `${(W.page.textContent ?? '').trim().split(/\s+/).length.toLocaleString('en')} words`; if (document.activeElement === w.el) W.page.focus({ preventScroll: true }); }
    catch { W.info.textContent = 'Not loaded'; box.classList.add('failed'); text.textContent = `${title} did not load. The connection may have dropped.`; late.hidden = false; late.prepend(btn('Try again', () => { box.remove(); void get(); }, 'def')); } finally { clearTimeout(t); }
  }; void get(); early(`${kind}/${at(1).s}`);
}
