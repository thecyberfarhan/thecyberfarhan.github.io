// Small extras: tape deck, notes, recon log, settings, trash.
import { h, store } from '../../ui';
import { TAPES, deck, play, onDeck, levels, sfx, sound } from '../../audio';
import type { Os, Win } from '../shell';
import type { Sky } from '../../engine';

export function tape(w: Win) {
  const cv = h('canvas', { width: '380', height: '120', role: 'img', 'aria-label': 'Sound level' }), g = cv.getContext('2d')!, name = h('b'), btn = h('button.btn.main', { type: 'button', onclick: () => play(!deck.on) }); let raf = 0, a = 0;
  const paint = () => { name.textContent = TAPES[deck.tape].name; btn.textContent = deck.on ? 'Stop' : 'Play'; list.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === deck.tape && deck.on))); };
  const list = h('div.tapes', null, TAPES.map((t, i) => h('button.btn', { type: 'button', onclick: () => play(true, i) }, t.name)));
  const draw = () => { raf = requestAnimationFrame(draw); const l = levels(); a += deck.on ? 0.05 : 0; g.fillStyle = '#191c21'; g.fillRect(0, 0, 380, 120); for (const x of [70, 310]) { g.save(); g.translate(x, 60); g.rotate(a); g.fillStyle = '#b4232c'; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fill(); g.fillStyle = '#f2ead8'; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); g.fillStyle = '#191c21'; for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.fillRect(-2.5, -15, 5, 7); } g.restore(); } for (let i = 0; i < 16; i++) { const v = l ? l[i + 1] / 255 : 0.03, n = Math.round(v * 9); for (let k = 0; k < 9; k++) { g.fillStyle = k < n ? (k > 6 ? '#e0454c' : '#d9a441') : '#2b2f36'; g.fillRect(126 + i * 8, 96 - k * 9, 6, 7); } } }; draw();
  w.onclose.push(() => cancelAnimationFrame(raf), onDeck(paint)); w.body.append(h('div.os-pad.deck', null, cv, h('div.acts', null, btn, h('span', null, name)), list, h('p.dim', null, 'Made up on the spot by your browser, so it never plays the same way twice.'))); paint();
}

export function notes(w: Win) {
  const first = 'Things I keep telling myself\n\n1. Read the scope twice.\n2. Take the screenshot now, not later.\n3. If a scanner says it, prove it by hand.\n4. The report is the product.\n\n(Type anything. It stays in this browser.)';
  const t = h('textarea.pad', { 'aria-label': 'Notes', spellcheck: 'false', autofocus: true, oninput: () => store.set('notes', t.value) }); t.value = store.get('notes') ?? first; w.body.append(t);
}

export function found(w: Win, os: Os) {
  const paint = () => { const L = os.found.list, n = L.filter((x) => x[2]).length; w.body.replaceChildren(h('div.os-pad', null, h('h2', null, `${n} of ${L.length} found`), h('div.meter', null, h('i', { style: `width:${(100 * n) / L.length}%` })), h('p', null, n === L.length ? 'Full coverage. Nothing in this room is out of scope any more.' : 'Everything in the room that reacts. Click things to fill this in.'), h('ul.log', null, L.map(([, name, ok]) => h('li', { class: ok ? 'ok' : undefined }, h('span', null, ok ? 'open' : 'filtered'), ok ? name : '?'.repeat(Math.min(12, name.length))))), h('div.acts', null, h('button.btn', { type: 'button', onclick: () => os.leave() }, 'Back to the room'), n ? h('button.btn', { type: 'button', onclick: () => { os.found.reset(); paint(); } }, 'Start over') : null))); }; paint();
}

export function settings(w: Win, os: Os) {
  const radio = (label: string, opts: [string, string][], cur: () => string, set: (v: string) => void) => { const box = h('div.seg', { role: 'group', 'aria-label': label }, opts.map(([v, t]) => h('button.btn', { type: 'button', 'data-v': v, onclick: () => { set(v); sfx('click'); mark(); } }, t))); const mark = () => box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === cur()))); mark(); return h('div.set', null, h('b', null, label), box); };
  w.body.append(h('div.os-pad', null, radio('Time of day', [['dusk', 'Dusk'], ['night', 'Night'], ['day', 'Day']], () => os.sky.get(), (v) => os.sky.set(v as Sky)), radio('Sound', [['1', 'On'], ['0', 'Off']], () => (sound.on ? '1' : '0'), (v) => sound.set(v === '1')), radio('Screen lines', [['1', 'On'], ['0', 'Off']], () => store.get('crt') ?? '1', (v) => os.crt(v === '1')), radio('Movement', [['0', 'Normal'], ['1', 'Reduced']], () => store.get('calm') ?? '0', (v) => { store.set('calm', v); os.notify('Saved', 'The room follows this the next time it loads.'); }),
    h('h3', null, 'About this place'), h('p', null, 'FarhanOS is not a real operating system. It is a web page with ambitions. The time of day here also changes the light in the room.'), h('p.dim', null, 'Idea inspired by ', h('a', { href: 'https://github.com/lefotugrapher/kayzee-xp', target: '_blank', rel: 'noopener' }, 'Kayzee XP'), ' by Kshitiz Mittal. Code, room, icons, sounds and games here are original. Built with three.js (MIT). Handwriting: Caveat (OFL).')));
}

export function trash(w: Win) {
  const F: [string, string][] = [['report_FINAL_final_v7.docx', 'Version 8 was the final one. It usually is.'], ['definitely_not_passwords.txt', 'Empty. The real ones are in a password manager, where yours should be too.'], ['admin_admin.log', '1,204 tries. It worked on the first. The other 1,203 were out of disbelief.'], ['rm_rf_story.md', 'We do not talk about the lab VM of last winter. It had no snapshot.'], ['todo_later.txt', '"Later" has been scheduled for later.']];
  const out = h('p.say', { role: 'status' }, 'Five files nobody should restore.'); w.body.append(h('div.os-pad', null, h('div.grid', null, F.map(([n, t]) => h('button.file', { type: 'button', onclick: () => { out.textContent = t; sfx('paper'); } }, h('i', { html: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M11 5h18l8 8v30H11z" fill="#f2ead8" stroke="#191c21" stroke-width="2.2"/><path d="M17 22h14M17 28h14M17 34h9" stroke="#191c21" stroke-width="2.2"/></svg>' }), h('span', null, h('b', null, n))))), out));
}
