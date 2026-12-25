// Reversi: put a disc so that it encloses a row of the other colour, and the row turns over. Written for this computer.
import { h, store, calm } from '../../ui';
import { sfx } from '../../audio';
import { menubar, statusbar, ask } from '../kit';
import type { Os, Win } from '../shell';

const DIRS = [-11, -10, -9, -1, 1, 9, 10, 11], IN = Array.from({ length: 64 }, (_, i) => (1 + (i >> 3)) * 10 + 1 + (i & 7)); // a border of nines around the board saves checking the edges
const WORTH = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5]; // the top half; the bottom one mirrors it
const val = (i: number) => { const y = i >> 3; return WORTH[(y < 4 ? y : 7 - y) * 8 + (i & 7)]; };
type Board = Int8Array; const LEVEL: Record<string, number> = { Easy: 1, Normal: 3, Hard: 5 };
export const rules = {
  start(): Board { const b = new Int8Array(100).fill(9); IN.forEach((p) => { b[p] = 0; }); b[44] = b[55] = -1; b[45] = b[54] = 1; return b; },
  flips(b: Board, p: number, me: number): number[] { if (b[p]) return []; const out: number[] = []; for (const d of DIRS) { let q = p + d; const n = out.length; while (b[q] === -me) { out.push(q); q += d; } if (b[q] !== me) out.length = n; } return out; },
  moves(b: Board, me: number) { return IN.filter((p) => rules.flips(b, p, me).length); },
  play(b: Board, p: number, me: number): Board { const c = b.slice(); for (const q of rules.flips(b, p, me)) c[q] = me; c[p] = me; return c; },
  count(b: Board): [number, number] { let x = 0, o = 0; for (const p of IN) { if (b[p] === 1) x++; else if (b[p] === -1) o++; } return [x, o]; },
};
function score(b: Board, me: number) { let s = 0; IN.forEach((p, i) => { if (b[p]) s += b[p] * me * val(i); }); return s + 9 * (rules.moves(b, me).length - rules.moves(b, -me).length); }
function look(b: Board, me: number, deep: number, lo: number, hi: number, passed = false): number {
  const [x, o] = rules.count(b); if (x + o === 64) return (x - o) * me * 1000; if (deep <= 0) return score(b, me); const M = rules.moves(b, me).sort((p, q) => val(IN.indexOf(q)) - val(IN.indexOf(p)));
  if (!M.length) return passed ? (x - o) * me * 1000 : -look(b, -me, deep, -hi, -lo, true); for (const p of M) { const v = -look(rules.play(b, p, me), -me, deep - 1, -hi, -lo); if (v > lo) lo = v; if (lo >= hi) break; } return lo;
}
export function think(b: Board, me: number, level: string) { const left = 64 - rules.count(b).reduce((p, q) => p + q), deep = level === 'Hard' && left <= 9 ? left : LEVEL[level] ?? 3; let best = -Infinity, at = 0; for (const p of rules.moves(b, me)) { const v = -look(rules.play(b, p, me), -me, deep - 1, -Infinity, -best) + Math.random() * (level === 'Easy' ? 60 : 1); if (v > best) { best = v; at = p; } } return at; }

export function reversi(w: Win, os: Os) {
  let b = rules.start(), turn = 1, level = store.get('reversi-lv') ?? 'Normal', hints = store.get('reversi-hints') !== '0', over = false, last = 0, t = 0; const past: Board[] = [];
  const cells = IN.map((p, i) => h('button', { type: 'button', role: 'gridcell', tabindex: i === 19 ? '0' : '-1', onclick: () => put(p) })), grid = h('div.rv', { role: 'grid', 'aria-label': 'Board, 8 by 8' }, cells), msg = h('span', { role: 'status' }), sc = h('span'), A = h('b'), B = h('b'); sc.classList.add('fix');
  const paint = (turned: number[] = []) => {
    const M = turn === 1 && !over ? rules.moves(b, 1) : []; IN.forEach((p, i) => { const c = cells[i], v = b[p], was = c.dataset.v; c.dataset.v = String(v); c.classList.toggle('can', hints && M.includes(p)); c.classList.toggle('last', p === last); if (was !== c.dataset.v || !c.firstChild) c.replaceChildren(...(v ? [h('i', { class: turned.includes(p) && !calm() ? 'turn' : undefined })] : [])); c.setAttribute('aria-label', `Row ${(i >> 3) + 1}, column ${(i & 7) + 1}: ${v === 1 ? 'black' : v ? 'white' : M.includes(p) ? 'free, you can play here' : 'free'}`); });
    const [x, o] = rules.count(b); A.textContent = String(x); B.textContent = String(o); sc.textContent = level;
  };
  const end = () => { over = true; const [x, o] = rules.count(b), won = x > o; msg.textContent = x === o ? 'A draw.' : won ? `You win, ${x} to ${o}.` : `The computer wins, ${o} to ${x}.`; paint(); sfx(won ? 'win' : 'lose'); if (won) { const n = Number(store.get('reversi-won') ?? 0) + 1; store.set('reversi-won', String(n)); } };
  const next = () => { const mine = rules.moves(b, turn).length, other = rules.moves(b, -turn).length; if (!mine && !other) { end(); return; } if (!mine) { msg.textContent = turn === 1 ? 'You cannot move, so the computer goes again.' : 'The computer cannot move. Your turn again.'; turn = -turn; } else msg.textContent = turn === 1 ? 'Your turn. You are black.' : 'The computer is thinking...'; paint(); if (turn === -1) { clearTimeout(t); t = window.setTimeout(reply, calm() ? 250 : 620); } };
  const lay = (p: number) => { const f = rules.flips(b, p, turn); b = rules.play(b, p, turn); last = p; turn = -turn; paint(f); sfx('card'); next(); };
  function reply() { if (over || turn !== -1 || !os.wins.includes(w)) return; lay(think(b, -1, level)); }
  function put(p: number) { if (over || turn !== 1) return; if (!rules.flips(b, p, 1).length) { if (!b[p]) msg.textContent = 'That would not enclose anything. The dots show where you can play.'; return; } past.push(b); lay(p); }
  function fresh() { clearTimeout(t); b = rules.start(); turn = 1; over = false; last = 0; past.length = 0; next(); } const undo = () => { const p = past.pop(); if (!p) return; clearTimeout(t); b = p; turn = 1; over = false; last = 0; next(); };
  grid.addEventListener('keydown', (e) => { const i = cells.indexOf(document.activeElement as HTMLButtonElement), s = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key]; if (i < 0 || !s) return; e.preventDefault(); const n = i + s; if (n < 0 || n > 63 || (Math.abs(s) === 1 && n >> 3 !== i >> 3)) return; cells[i].tabIndex = -1; cells[n].tabIndex = 0; cells[n].focus(); });
  w.el.addEventListener('keydown', (e) => { if (e.key === 'F2') fresh(); else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); } }); w.onclose.push(() => clearTimeout(t));
  w.body.append(menubar(w, { Game: () => [{ t: 'New', key: 'F2', run: fresh }, { t: 'Take Back', key: 'Ctrl+Z', off: !past.length, run: undo }, '-', ...Object.keys(LEVEL).map((k) => ({ t: k, on: level === k, dot: true, run: () => { level = k; store.set('reversi-lv', k); fresh(); } })), '-', { t: 'Show where I can play', on: hints, run: () => { hints = !hints; store.set('reversi-hints', hints ? '1' : '0'); paint(); } }, '-', { t: 'Exit', run: () => void w.close() }], Help: () => [{ t: 'How to play', run: () => void ask(os, { title: 'Reversi', icon: 'reversi', text: 'Put a disc next to a white one, so that a row of white discs lies between it and another disc of yours. The whole row turns black. Whoever has more discs when nobody can move wins. Corners can never be turned over again, so they are worth a lot.' }, w) }] }),
    h('div.rvw', null, h('div.rvs', null, h('span', null, h('i.dk'), 'You ', A), h('span', null, h('i.lt'), 'Computer ', B)), grid), statusbar(msg, sc)); next(); Object.assign(w, { game: { state: () => ({ b, turn, over }), put, think: () => think(b, 1, 'Normal') } });
}
