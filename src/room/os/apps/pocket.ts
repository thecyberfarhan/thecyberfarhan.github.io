// The handheld's own screens: Today, the program list, and the portfolio in a form that fits a hand. All of it comes from the same data as the computer.
import { h, store, copy, calm } from '../../ui';
import { sound } from '../../audio';
import { icon } from '../icons';
import { APPS, pIcon, SHAPES, type App, type AppId } from '../registry';
import { ask, btn, check, radios } from '../kit';
import { doc, early } from '../docs';
import { files } from '../files';
import { LAB } from '../lab/desk';
import { progress } from '../lab/net';
import { plain } from './writer';
import type { PocketOs } from '../pocket';
import type { Win } from '../shell';

type Kid = Parameters<typeof h>[2];
const line = (ic: string, t: string, s: Kid, run: () => void, cls = '') => h('button', { type: 'button', class: ('pk-row ' + cls).trim(), onclick: run }, icon(ic, 32), h('span', null, h('b', null, t), s ? h('small', null, s) : null), h('i.go', { 'aria-hidden': 'true' }));
const out = (ic: string, t: string, s: string, href: string, o: { download?: boolean } = {}) => h('a.pk-row', { href, target: /^https?:|\.pdf$/.test(href) && !o.download ? '_blank' : undefined, rel: 'noopener', download: o.download ? '' : undefined }, icon(ic, 32), h('span', null, h('b', null, t), h('small', null, s)), h('i.go', { 'aria-hidden': 'true' }));
const page = (w: Win, ...k: Kid[]) => { const el = h('div.pk-page', { tabindex: '0' }, k); w.body.replaceChildren(el); return el; };
const live = (os: PocketOs) => os.D.now.filter((x) => !x.until || Date.parse(x.until) > Date.now());

// ---- a small painted sky over the hill, in the light the room has right now
const SKY: Record<string, [string, string, string, string]> = { dusk: ['#31407f', '#e58a5c', '#38582f', '#24401f'], night: ['#0a1236', '#2b3f7c', '#17331d', '#0d2213'], day: ['#3f97ea', '#bfe4fb', '#67b53a', '#478f24'] };
const banner = (sky: string) => { const [a, b, c, d] = SKY[sky] ?? SKY.dusk, id = 'pk' + sky; return `<svg viewBox="0 0 320 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="320" height="96" fill="url(#${id})"/>${sky === 'night' ? '<circle cx="262" cy="24" r="10" fill="#f4efd8"/><circle cx="257" cy="21" r="9" fill="#101a48"/>' + [[30, 16], [92, 30], [140, 12], [188, 26], [222, 10], [300, 40], [60, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#fff"/>`).join('') : `<circle cx="258" cy="${sky === 'day' ? 26 : 62}" r="13" fill="${sky === 'day' ? '#fff6c8' : '#ffd08a'}"/><path d="M180 34c4-8 15-9 20-3 7-4 15 0 15 6h-40c-2 0 0-3 5-3z" fill="#fff" opacity="${sky === 'day' ? 0.9 : 0.4}"/>`}<path d="M0 74c60-22 120-22 190-8s100 10 130 2v28H0z" fill="${c}"/><path d="M0 84c70-14 150-10 210-3s80 5 110 0v15H0z" fill="${d}"/></svg>`; };

export function today(w: Win, os: PocketOs) {
  const D = os.D, paint = () => {
    const now = new Date(), L = live(os), W = D.writeups[0], n = LAB.filter((l) => progress.done(l.id)).length, next = LAB.find((l) => !progress.done(l.id)), pic = h('div.pk-sky'), at = store.get('set-lab'), busy = LAB.find((l) => l.id === at && !progress.done(l.id)); pic.innerHTML = banner(os.sky.now());
    const el = page(w, h('div.pk-hero', null, pic, h('p', null, h('b', null, now.toLocaleDateString('en-GB', { weekday: 'long' })), now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))),
      line('user', D.name, `${D.role}, ${D.focus}`, () => os.show('about')),
      line('resume', 'Résumé', D.facts.find(([k]) => k === 'Availability')?.[1] ? `Available: ${D.facts.find(([k]) => k === 'Availability')![1].toLowerCase()}` : 'One page', () => os.show('cv')),
      busy ? line('labs', `Go on: ${busy.n}`, 'The lab you started', () => os.open('labs', busy.id)) : line('labs', 'Hacking Labs', n === LAB.length ? 'All six solved' : n ? `${n} of ${LAB.length} solved. Next: ${next!.n}` : 'Break into a small site. The first takes two minutes', () => os.open('labs')),
      line('projects', 'Projects', `${D.projects.length}${D.latest ? `, last updated: ${D.latest.name}` : ''}`, () => os.show('works')),
      W ? line('writeups', `Latest writeup: ${W.title}`, `${W.platform}, ${W.level}`, () => os.show('read', 'writeups/' + W.slug)) : null,
      line('contact', 'Write to Farhan', D.facts.find(([k]) => k === 'Location')?.[1] ?? D.email, () => os.open('contact')),
      L.length ? h('div.pk-note', null, h('b', null, 'Now'), L.map((x) => h('p', null, x.title))) : null,
      h('div.pk-ways', null, h('button', { type: 'button', onclick: () => os.put() }, 'Look around the room'), h('button', { type: 'button', onclick: () => os.computer() }, 'Use the computer'), h('a', { href: '/' }, 'The normal site')));
    return el;
  }; let el = paint(); const again = () => { const y = el.scrollTop; el = paint(); el.scrollTop = y; }; progress.on.add(again); w.onclose.push(() => progress.on.delete(again)); return () => { again(); };
}

const PROGS: [string, [string, string, (os: PocketOs) => void][]][] = [
  ['Farhan', [['user', 'About', (o) => o.show('about')], ['resume', 'Résumé', (o) => o.show('cv')], ['projects', 'Projects', (o) => o.show('works')], ['writeups', 'Writeups', (o) => o.show('boxes')], ['certs', 'Certificates', (o) => o.show('papers')], ['contact', 'Contact', (o) => o.open('contact')]]],
  ['Labs and tools', (['labs', 'web', 'token', 'scan', 'hash', 'codec', 'request', 'cmd', 'flaw'] as AppId[]).map((a) => [APPS[a].icon, (APPS[a] as App).short ?? APPS[a].title, (o: PocketOs) => void o.open(a)])],
  ['For the train', [['paint', 'Ink', (o) => o.show('ink')], ...(['messenger', 'media', 'mines', 'cards', 'lock', 'worm', 'calc'] as AppId[]).map((a): [string, string, (os: PocketOs) => void] => [APPS[a].icon, (APPS[a] as App).short ?? APPS[a].title, (o) => void o.open(a)]), ['control', 'Settings', (o) => o.show('setup')]]],
];
export function programs(w: Win, os: PocketOs) { page(w, PROGS.map(([t, L]) => [h('h2.pk-h', null, t), h('div.pk-grid', null, L.map(([ic, n, run]) => h('button', { type: 'button', onclick: () => run(os) }, icon(ic, 40), h('span', null, n))))])); }

export function about(w: Win, os: PocketOs) {
  const D = os.D, done = D.timeline.filter((t) => t.lane === 'ach');
  page(w, h('div.pk-lead', null, h('h1', null, D.name), h('p', null, `${D.role}, ${D.focus}`)), h('p.pk-say', null, D.statement), h('dl.pk-facts', null, D.facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)]), h('dt', null, 'TryHackMe'), h('dd', null, `Top ${D.thmRank}%, ${D.rooms}+ rooms`)),
    done.length ? [h('h2.pk-h', null, 'Results'), done.map((t) => line('certs', t.title, t.kicker, () => os.show('papers')))] : null, h('h2.pk-h', null, 'How a test goes'), h('ol.pk-steps', null, D.method.map((m) => h('li', null, h('b', null, m.title), h('p', null, m.body)))),
    h('h2.pk-h', null, 'See for yourself'), out('pdf', 'Sample report', 'Made-up company, real structure. PDF', D.report), out('pdf', 'Technical appendix', 'The evidence behind it. PDF', D.appendix), out('user', 'LinkedIn', 'Opens in your browser', D.linkedin), out('code', 'GitHub', 'Opens in your browser', D.github));
}

export function cv(w: Win, os: PocketOs) {
  const D = os.D, job = (t: RoomLine) => h('div.pk-job', null, h('b', null, t.title), h('small', null, t.kicker || t.when), h('p', null, t.body)), of = (l: string) => D.timeline.filter((t) => t.lane === l && !t.now), now = D.timeline.filter((t) => t.now);
  page(w, h('div.pk-lead', null, h('h1', null, D.name), h('p', null, `${D.role}, ${D.focus}`)), h('div.pk-acts', null, h('a.btn.def', { href: D.resume, download: '' }, 'Download PDF'), btn('Write to him', () => void os.open('contact'))), h('p.pk-say', null, `${D.statement} Top ${D.thmRank}% on TryHackMe with ${D.rooms}+ rooms, and ${D.writeups.length} published writeups.`),
    now.length ? [h('h2.pk-h', null, 'Now'), now.map(job)] : null, h('h2.pk-h', null, 'Certification and results'), of('ach').map(job), h('h2.pk-h', null, 'Skills'), D.skills.map((s) => h('div.pk-job', null, h('b', null, s.phase), h('p', null, s.tools.join(', ')))), h('div.pk-job', null, h('b', null, 'Techniques'), h('p', null, D.techniques.join(', '))),
    h('h2.pk-h', null, 'Education'), of('edu').map(job), h('h2.pk-h', null, 'Practical'), h('dl.pk-facts', null, D.facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])));
}
type RoomLine = PocketOs['D']['timeline'][number];

// ---- the writeups: search, filter by difficulty, tap to read
export function boxes(w: Win, os: PocketOs) {
  const D = os.D, q = h('input.inp', { type: 'search', placeholder: 'Name, tool or technique', 'aria-label': 'Search the writeups', autocapitalize: 'off', spellcheck: 'false' }), list = h('div'), levels = ['All', ...['Easy', 'Medium', 'Hard', 'Insane'].filter((l) => D.writeups.some((x) => x.level === l))]; let lv = 'All';
  const chips = h('div.pk-chips', { role: 'group', 'aria-label': 'Difficulty' }, levels.map((l) => h('button', { type: 'button', 'aria-pressed': String(l === lv), onclick: () => { lv = l; [...chips.children].forEach((c) => c.setAttribute('aria-pressed', String(c.textContent === l))); paint(); } }, l)));
  const paint = () => { const t = q.value.trim().toLowerCase(), L = D.writeups.filter((x) => (lv === 'All' || x.level === lv) && (!t || `${x.title} ${x.platform} ${x.focus ?? ''} ${x.summary} ${(x.steps ?? []).join(' ')} ${x.tools.join(' ')}`.toLowerCase().includes(t))); list.replaceChildren(...(L.length ? L.map((x) => h('button.pk-row.box', { type: 'button', onclick: () => os.show('read', 'writeups/' + x.slug) }, h('i.lv', { class: 'lv ' + x.level.toLowerCase(), 'aria-hidden': 'true' }), h('span', null, h('b', null, x.title), h('small', null, `${x.platform}, ${x.level}, ${x.date}`)), h('i.go', { 'aria-hidden': 'true' }))) : [h('p.pk-say', null, `Nothing with "${q.value.trim()}". Try sql, smb or jwt.`)])); };
  q.addEventListener('input', paint); page(w, h('div.pk-find', null, q, chips), list); paint(); D.writeups.slice(0, 3).forEach((x) => early('writeups/' + x.slug));
}

export function works(w: Win, os: PocketOs, arg?: string) {
  const D = os.D; let at = ''; const list = () => { at = ''; w.title('Projects'); const kinds = [...new Set(D.projects.map((p) => p.kind))], NAME: Record<string, string> = { Original: 'His own tools', Fork: 'Forks he repaired', 'Field note': 'Reports', Personal: 'Personal' }; page(w, kinds.map((k) => [h('h2.pk-h', null, NAME[k] ?? k), D.projects.filter((p) => p.kind === k).map((p) => line(pIcon(p.slug), p.name, p.tagline, () => one(p.slug ?? 'venv')))])); };
  const one = (s: string) => { const p = D.projects.find((x) => (x.slug ?? 'venv') === s); if (!p) { list(); return; } at = s; w.title(p.name); if (p.slug) early('projects/' + p.slug); page(w, h('button.pk-up', { type: 'button', onclick: list }, 'All projects'), h('div.pk-lead.ic', null, icon(pIcon(p.slug), 48), h('h1', null, p.name)), h('p.pk-say', null, p.tagline), h('dl.pk-facts', null, [['Kind', p.kind], ['Language', p.language], ['Status', p.status], ['Tests', p.tests ? String(p.tests) : ''], ['Fixes', p.fixes ? String(p.fixes) : '']].filter((x) => x[1]).map(([k, v]) => [h('dt', null, k), h('dd', null, v)])), s in SHAPES ? line(pIcon(p.slug), 'Try its program', 'A small version that runs in here', () => void os.open('project', s)) : null, p.slug ? line('wri', 'Read about it', 'What it does, and how it was made', () => os.show('read', 'projects/' + p.slug)) : null, p.href ? out('code', 'Code on GitHub', 'Opens in your browser', p.href) : null); };
  w.back = () => { if (!at) return false; list(); return true; }; if (arg) one(arg); else list(); return (a: string) => (a ? one(a) : list());
}

// ---- a page of the site as text, in a size that can be read on the way to work
export function read(w: Win, os: PocketOs, arg = '') {
  const go = (ref: string) => {
    const [kind, slug] = ref.split('/'), D = os.D, isW = kind === 'writeups', a = D.writeups.find((x) => x.slug === slug), b = D.projects.find((x) => x.slug === slug), title = isW ? a?.title : b?.name, url = `/${kind}/${slug}.html`; if (!title) { page(w, h('p.pk-say', null, 'That document is not here.')); return; } w.title(title);
    const L = isW ? D.writeups.map((x) => [x.slug, x.title]) : D.projects.filter((p) => p.slug).map((p) => [p.slug!, p.name]), nx = L[(L.findIndex((x) => x[0] === slug) + 1) % L.length], box = h('div.pk-doc.sel-ok', null, h('p.dim', { role: 'status' }, 'Opening...')), text = () => { const S = ['s', 'm', 'l'], i = S.indexOf(store.get('set-pktext') || 'm'); store.set('set-pktext', S[(i + 1) % 3]); os.paint(); };
    page(w, h('div.pk-lead', null, h('h1', null, title), h('p', null, isW && a ? `${a.platform}, ${a.level}, ${a.date}` : b?.tagline ?? '')), h('div.pk-acts', null, btn('Text size', text), h('a.btn', { href: url, target: '_blank', rel: 'noopener' }, 'On the site')), isW && a?.lesson ? h('p.pk-say', null, h('b', null, 'In short: '), a.lesson) : null, box, h('div.pk-end', null, line(isW ? 'writeups' : pIcon(nx[0]), 'Next: ' + nx[1], '', () => step(`${kind}/${nx[0]}`))));
    const get = () => doc(ref).then((e) => { box.replaceChildren(plain(e)); box.querySelectorAll('a[href]').forEach((x) => { x.setAttribute('target', '_blank'); x.setAttribute('rel', 'noopener'); }); early(`${kind}/${nx[0]}`); }).catch(() => box.replaceChildren(h('p', null, 'It did not load. The connection may have dropped.'), btn('Try again', () => void get(), 'def'))); void get();
  }; const trail: string[] = [], step = (ref: string) => { trail.push(ref); go(ref); }; w.back = () => { trail.pop(); const r = trail[trail.length - 1]; if (!r) return false; go(r); return true; }; step(arg); return step;
}

export function papers(w: Win, os: PocketOs) {
  page(w, os.D.certs.map((c) => h('div.pk-paper', null, h('small', null, c.issuer), h('h2', null, c.title), h('p', null, h('b', null, c.result), `, ${c.when}`), c.detail ? h('p', null, c.detail) : null, h('div.pk-acts', null, (c.files ?? []).map(([l, u]) => h('a.btn', { href: u, target: '_blank', rel: 'noopener' }, `${l} (PDF)`)), c.verify ? h('a.btn', { href: c.verify, target: '_blank', rel: 'noopener' }, 'Verify') : null, c.copyId ? btn('Copy ID', () => void copy(c.copyId!).then((ok) => os.notify(ok ? 'Copied' : 'The ID', ok ? 'Paste it on the verify page.' : c.copyId!))) : null))));
}

// ---- Ink: paper, four pens, and nothing else. Drawings go to My Pictures, where the computer finds them too
export function ink(w: Win, os: PocketOs) {
  const cv1 = h('canvas.pk-ink', { 'aria-label': 'Paper. Draw with a finger or a pen' }), PENS = ['#1c2f7a', '#1a1a1a', '#b3261e', '#2c7a35'], strokes: { c: string; p: number[] }[] = JSON.parse(store.get('ink') ?? '[]') as { c: string; p: number[] }[]; let pen = PENS[0], cur: { c: string; p: number[] } | null = null, k = 1; const g = cv1.getContext('2d')!;
  const curve = (s: { c: string; p: number[] }) => { const p = s.p; g.strokeStyle = g.fillStyle = s.c; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 2.4 * k; if (p.length < 4) { g.beginPath(); g.arc(p[0] * k, p[1] * k, 1.5 * k, 0, 7); g.fill(); return; } g.beginPath(); g.moveTo(p[0] * k, p[1] * k); for (let i = 2; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i] * k, p[i + 1] * k, ((p[i] + p[i + 2]) / 2) * k, ((p[i + 1] + p[i + 3]) / 2) * k); g.lineTo(p[p.length - 2] * k, p[p.length - 1] * k); g.stroke(); };
  const paint = () => { g.fillStyle = '#fffbe3'; g.fillRect(0, 0, cv1.width, cv1.height); g.strokeStyle = '#c4d7ec'; g.lineWidth = Math.max(1, k); for (let y = 30; y * k < cv1.height; y += 26) { g.beginPath(); g.moveTo(0, y * k); g.lineTo(cv1.width, y * k); g.stroke(); } strokes.forEach(curve); if (cur) curve(cur); };
  const fit = () => { const r = cv1.getBoundingClientRect(); if (!r.width) return; k = Math.min(2, devicePixelRatio || 1); cv1.width = Math.round(r.width * k); cv1.height = Math.round(r.height * k); paint(); }, keep = () => store.set('ink', JSON.stringify(strokes.slice(-400))), at = (e: PointerEvent) => { const r = cv1.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 10) / 10, Math.round((e.clientY - r.top) * 10) / 10]; };
  cv1.addEventListener('pointerdown', (e) => { if (cur) return; cv1.setPointerCapture(e.pointerId); cur = { c: pen, p: at(e) }; paint(); }); cv1.addEventListener('pointermove', (e) => { if (!cur) return; for (const q of e.getCoalescedEvents?.() ?? [e]) { const [x, y] = at(q), n = cur.p.length; if (Math.hypot(x - cur.p[n - 2], y - cur.p[n - 1]) > 1.2) cur.p.push(x, y); } paint(); }); const up = () => { if (!cur) return; strokes.push(cur); cur = null; keep(); paint(); }; cv1.addEventListener('pointerup', up); cv1.addEventListener('pointercancel', up);
  const pens = h('div.pk-pens', { role: 'radiogroup', 'aria-label': 'Pen' }, PENS.map((c, i) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(c === pen), 'aria-label': ['Blue', 'Black', 'Red', 'Green'][i], style: `--c:${c}`, onclick: () => { pen = c; [...pens.children].forEach((b, j) => b.setAttribute('aria-checked', String(j === i))); } })));
  const save = () => { if (!strokes.length) { os.notify('Ink', 'The paper is still empty.'); return; } let n = 1; while (files.get(`Ink ${n}.png`)) n++; files.save({ name: `Ink ${n}.png`, kind: 'png', data: cv1.toDataURL('image/png') }); os.notify('Saved', `Ink ${n}.png is in My Pictures, on the computer too.`); };
  w.body.replaceChildren(cv1, h('div.pk-tools', null, pens, btn('Undo', () => { strokes.pop(); keep(); paint(); }), btn('Clear', () => { if (!strokes.length) return; void ask(os, { title: 'Ink', icon: 'warn', text: 'Throw this page away?', buttons: ['Yes', 'No'] }).then((r) => { if (r === 'Yes') { strokes.length = 0; keep(); paint(); } }); }), btn('Save', save, 'def'))); w.onresize.push(fit); requestAnimationFrame(fit);
}

export function setup(w: Win, os: PocketOs) {
  const room = os.room.get(), box = (t: string, ...k: Kid[]) => [h('h2.pk-h', null, t), h('div.pk-set', null, k)];
  page(w, box('Handheld', h('p', null, 'Colour'), radios('case', [['silver', 'Silver'], ['graphite', 'Graphite'], ['blue', 'Pond blue']], store.get('set-case') || 'silver', (v) => { store.set('set-case', v); os.paint(); }), h('p', null, 'Text when reading'), radios('text', [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']], store.get('set-pktext') || 'm', (v) => { store.set('set-pktext', v); os.paint(); }), check('Sound', sound.on, (v) => sound.set(v)), check('Less movement', calm(), (v) => { store.set('calm', v ? '1' : ''); os.notify('Less movement', 'The room follows after you open the page again.'); })),
    box('The room', h('p', null, 'Sky outside'), radios('sky', [['auto', 'Real time in Pakistan'], ['day', 'Day'], ['dusk', 'Dusk'], ['night', 'Night']], os.sky.get(), (v) => os.sky.set(v as 'auto')), room ? [check('Desk lamp', room.lamp, (v) => os.room.lamp(v)), check('String lights', room.strip, (v) => os.room.strip(v))] : null, check('Quiet, darker room', os.air.quiet(), (v) => os.air.setQuiet(v))),
    box('Start again', h('p', null, 'If you changed something and want it back as it was. The computer and the handheld share their memory, so this resets both.'), btn('Reset...', () => void os.open('restore'))));
}
