// The windows that show the portfolio itself. All text comes from the site's data, or from the page it already lives on.
import { h, link, copy } from '../../ui';
import { icon } from '../icons';
import { sfx } from '../../audio';
import type { Os, Win } from '../shell';

const chip = (t: string, tone?: string) => h('span.chip', { style: tone ? `--t:${tone}` : undefined }, t);
const copyBtn = (label: string, text: string) => h('button.btn', { type: 'button', onclick: async (e: Event) => { const b = e.currentTarget as HTMLButtonElement; const ok = await copy(text); b.textContent = ok ? 'Copied' : text; setTimeout(() => { b.textContent = label; }, 1800); } }, label);

export function about(w: Win, os: Os) {
  const D = os.D, c = D.certs[0]; const go = (id: Parameters<Os['open']>[0], t: string, sub: string) => h('button.go', { type: 'button', onclick: () => os.open(id) }, h('i', { html: icon(id) }), h('span', null, h('b', null, t), h('small', null, sub)));
  w.body.append(h('div.os-pad.about', null, h('h2', null, D.name), h('p.lead', null, `${c ? c.title + '-certified ' : ''}${D.role.toLowerCase()}, ${D.focus}. Top ${D.thmRank}% on TryHackMe.`), h('p', null, D.statement),
    h('div.gos', null, go('resume', 'Résumé', 'Read it here or take the PDF'), go('projects', 'Projects', `${D.projects.length} tools and builds`), go('writeups', 'Writeups', `${D.writeups.length} boxes, start to finish`), go('contact', 'Contact', D.facts[0] ? D.facts[0][1] : D.email)),
    h('p.dim', null, 'Rather play? Try ', h('button.txt', { type: 'button', onclick: () => os.open('flaw') }, 'Find the flaw'), ' or pick the ', h('button.txt', { type: 'button', onclick: () => os.open('lock') }, 'padlock'), '.')));
}

export function resume(w: Win, os: Os) {
  const D = os.D, job = D.timeline.filter((t) => t.now), wins = D.timeline.filter((t) => t.lane === 'ach'), edu = D.timeline.filter((t) => t.lane === 'edu');
  const sec = (t: string, ...k: Parameters<typeof h>[2][]) => h('section', null, h('h3', null, t), ...k), row = (a: string, b: string, c: string) => h('div.job', null, h('div', null, h('b', null, a), h('span', null, b)), h('p', null, c));
  w.body.append(h('div.os-tools', null, h('a.btn.main', { href: D.resume, download: '' }, 'Download PDF'), link('Open PDF', D.resume, 'btn'), h('button.btn', { type: 'button', onclick: () => os.open('contact') }, 'Get in touch')),
    h('div.desk', null, h('article.sheet', null, h('header', null, h('h2', null, D.name), h('p', null, `${D.role}, ${D.focus}`), h('p.dim', null, link(D.email, `mailto:${D.email}`), ' · ', link('LinkedIn', D.linkedin), ' · ', link('GitHub', D.github), ' · ', link('TryHackMe', D.tryhackme))),
      sec('Summary', h('p', null, D.statement + ` Top ${D.thmRank}% on TryHackMe with ${D.rooms}+ rooms, and ${D.writeups.length} published writeups.`)),
      job.length ? sec('Now', job.map((j) => row(j.title, j.kicker, j.body))) : null,
      sec('Certification and results', wins.map((j) => row(j.title, j.kicker, j.body))),
      sec('Tools', D.skills.map((s) => h('p.skill', null, h('b', null, s.phase), s.tools.join(', ')))), sec('Techniques', h('p', null, D.techniques.join(', ') + '.')), sec('Languages and systems', h('p', null, D.stack.join(', ') + '.')),
      sec('Selected projects', D.projects.filter((p) => p.slug && D.top.includes(p.slug)).map((p) => row(p.name, p.language, p.tagline))),
      sec('Education', edu.map((j) => row(j.title, j.when + (j.planned ? ', planned' : ''), j.body))), sec('Practical', D.facts.map(([k, v]) => h('p.skill', null, h('b', null, k), v)))),
      h('p.dim.c', null, 'Built from the same data as the site. The PDF has the full detail.')));
}

export function projects(w: Win, os: Os, arg?: string) {
  const D = os.D, groups = [...new Set(D.projects.map((p) => p.group))], list = h('div.files', { role: 'list' }), side = h('aside.side'); let sel = D.projects[0], filter = 'All';
  const detail = () => side.replaceChildren(...[h('h3', null, sel.name), h('p', null, sel.tagline), h('dl', null, [['Kind', sel.group], ['Language', sel.language], ['Area', sel.area ?? ''], ['Status', sel.status]].filter((r) => r[1]).map(([k, v]) => [h('dt', null, k), h('dd', null, v)])), sel.slug ? h('button.btn.main', { type: 'button', onclick: () => os.open('reader', 'projects/' + sel.slug) }, 'Read about it') : null, sel.href ? link('Code on GitHub ↗', sel.href, 'btn') : null].filter((x) => x !== null));
  const paint = () => list.replaceChildren(...groups.filter((g) => filter === 'All' || g === filter).flatMap((g) => [h('h3.grp', null, g, h('small', null, String(D.projects.filter((p) => p.group === g).length))), h('div.grid', null, D.projects.filter((p) => p.group === g).map((p) => h('button.file', { type: 'button', role: 'listitem', class: p === sel ? 'file on' : 'file', onclick: (e: MouseEvent) => { if (p.slug && (e.detail > 1 || (sel === p && e.detail === 0) || os.phone())) { os.open('reader', 'projects/' + p.slug); return; } sel = p; sfx('click'); list.querySelectorAll('.on').forEach((x) => x.classList.remove('on')); (e.currentTarget as Element).classList.add('on'); detail(); } }, h('i', { html: icon(p.group === 'Personal' ? 'folder' : p.kind === 'Field note' ? 'file' : 'terminal') }), h('span', null, h('b', null, p.name), h('small', null, p.language || p.status)))))]));
  const tabs = h('div.os-tools', { role: 'group', 'aria-label': 'Filter' }, ['All', ...groups].map((g) => h('button.btn', { type: 'button', 'aria-pressed': String(g === filter), onclick: (e: Event) => { filter = g; tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); paint(); } }, g)));
  paint(); detail(); w.body.append(tabs, h('div.split', null, list, side)); if (arg) os.open('reader', 'projects/' + arg);
}

export function writeups(w: Win, os: Os, arg?: string) {
  const D = os.D, order = ['Very Easy', 'Easy', 'Medium', 'Hard', 'Insane', 'Challenge', 'Lab'], levels = [...new Set(D.writeups.map((x) => x.level))].sort((a, b) => order.indexOf(a) - order.indexOf(b)); let q = '', lv = 'All';
  const count = h('span.dim', { role: 'status' }), rows = h('div.rows'); const input = h('input', { type: 'search', placeholder: 'Search boxes and techniques', 'aria-label': 'Search writeups', oninput: () => { q = input.value.trim().toLowerCase(); paint(); } });
  const paint = () => { const L = D.writeups.filter((x) => (lv === 'All' || x.level === lv) && (!q || `${x.title} ${x.platform} ${x.level} ${x.summary}`.toLowerCase().includes(q))); count.textContent = `${L.length} of ${D.writeups.length}`; rows.replaceChildren(...(L.length ? L.map((x) => h('button.rowb', { type: 'button', onclick: () => os.open('reader', 'writeups/' + x.slug) }, h('b', null, x.title), chip(x.level, x.tone), h('span.dim.pf', null, x.platform), h('span.dim.dt', null, x.date), h('p', null, x.summary))) : [h('p.os-pad', null, 'Nothing matches that. Try a tool or a box name.')])); };
  const sel = h('select', { 'aria-label': 'Difficulty', onchange: () => { lv = sel.value; paint(); } }, ['All', ...levels].map((l) => h('option', { value: l }, l === 'All' ? 'All levels' : l))); paint(); w.body.append(h('div.os-tools', null, input, sel, count), rows); if (arg) os.open('reader', 'writeups/' + arg);
}

// opens a page of this site inside a window: fetches it and shows only the article, so nothing is stored twice
export async function reader(w: Win, os: Os, arg = '') {
  const [kind, slug] = arg.split('/'), D = os.D, url = `/${kind}/${slug}.html`; const it = kind === 'writeups' ? D.writeups.find((x) => x.slug === slug) : D.projects.find((x) => x.slug === slug);
  if (!it) { w.body.append(h('p.os-pad', null, 'That file is not here.')); return; }
  const title = 'title' in it ? it.title : it.name; w.title(title); const page = h('article.read', { tabindex: '0' }, h('p.dim', null, 'Opening…'));
  w.body.append(h('div.os-tools', null, link('Open full page', url, 'btn'), 'level' in it ? [chip(it.level, it.tone), h('span.dim', null, `${it.platform} · ${it.date}`)] : [chip(it.group), h('span.dim', null, it.language)]), page);
  try {
    const r = await fetch(url); if (!r.ok) throw 0; const doc = new DOMParser().parseFromString(await r.text(), 'text/html'), src = doc.querySelector('#prose'); if (!src) throw 0;
    src.querySelectorAll('.finish, .pn, .end, script, style, button').forEach((x) => x.remove()); src.querySelectorAll('[style], [id], [data-scout], [data-reveal]').forEach((x) => { if (!x.closest('pre')) x.removeAttribute('style'); x.removeAttribute('data-reveal'); });
    src.querySelectorAll('a[href]').forEach((a) => { const u = a.getAttribute('href')!; if (u.startsWith('#')) return; a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }); src.querySelectorAll('img').forEach((i) => i.setAttribute('loading', 'lazy'));
    page.replaceChildren(h('h2', null, title), ...[...src.childNodes].map((n) => document.importNode(n, true)));
    page.addEventListener('click', (e) => { const a = (e.target as Element).closest('a[href^="#"]'); if (a) { e.preventDefault(); page.querySelector(`[id="${CSS.escape(a.getAttribute('href')!.slice(1))}"]`)?.scrollIntoView(); } });
  } catch { page.replaceChildren(h('p', null, 'The page did not load. '), link('Open it on the site instead', url)); }
}

export function certs(w: Win, os: Os) {
  w.body.append(h('div.os-pad.certs', null, os.D.certs.map((c) => h('article', null, h('div.seal', { html: icon('certs') }), h('div', null, h('h3', null, c.title), h('p', null, `${c.result} · ${c.issuer} · ${c.when}`), c.detail ? h('p.dim', null, c.detail) : null, h('p.ids', null, c.ids.map((i) => h('code', null, i))), h('div.acts', null, (c.files ?? []).map(([l, u]) => h('a.btn', { href: u, target: '_blank', rel: 'noopener' }, l + ' (PDF)')), c.verify ? link('Verify ↗', c.verify, 'btn') : null, c.copyId ? copyBtn('Copy ID', c.copyId) : null))))));
}

export function contact(w: Win, os: Os) {
  const D = os.D, sub = h('input', { type: 'text', value: 'Hello Farhan', id: 'm-sub', maxlength: '120' }), msg = h('textarea', { id: 'm-msg', rows: '6', placeholder: 'What are you working on?', maxlength: '1500' });
  w.body.append(h('form.mail', { onsubmit: (e: Event) => { e.preventDefault(); sfx('open'); location.href = `mailto:${D.email}?subject=${encodeURIComponent(sub.value)}&body=${encodeURIComponent(msg.value)}`; } }, h('div.ln', null, h('span', null, 'To'), h('b', null, D.email), copyBtn('Copy', D.email)), h('div.ln', null, h('label', { for: 'm-sub' }, 'Subject'), sub), h('label.sr', { for: 'm-msg' }, 'Message'), msg, h('div.acts', null, h('button.btn.main', { type: 'submit' }, 'Open in my mail app'), link('LinkedIn ↗', D.linkedin, 'btn'), link('GitHub ↗', D.github, 'btn')), h('dl.fx', null, D.facts.map(([k, v]) => [h('dt', null, k), h('dd', null, v)]))));
}

export function method(w: Win, os: Os) { const D = os.D; w.body.append(h('ol.steps', null, D.method.map((m) => h('li', null, h('span.n', null, m.n), h('div', null, h('h3', null, m.name, h('small', null, m.title)), h('p', null, m.body))))), h('div.os-tools.end', null, link('Sample report (PDF)', D.report, 'btn main'), link('Technical appendix (PDF)', D.appendix, 'btn'), h('span.dim', null, 'Fictional company'))); }

export function ai(w: Win, os: Os) { const a = os.D.ai; w.body.append(h('div.os-pad', null, h('h2', null, 'Local models, tested'), h('p', null, 'Open models running on my own card, and what each one is trusted with.'), h('dl.fx', null, a.rig.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])), h('h3', null, 'In daily use'), h('ul.drv', null, a.drivers.map((d) => h('li', null, h('b', null, d.name), h('span', null, d.outcome)))), h('div.acts', null, h('a.btn.main', { href: '/ai/' }, 'Open the AI workbench')))); }
