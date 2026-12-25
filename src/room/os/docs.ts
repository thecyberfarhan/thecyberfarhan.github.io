// Pages of this site, read inside the computer. Each is fetched once and kept in memory, and usually before anybody asks:
// when a folder opens, and when the pointer rests on a document.
const got = new Map<string, Promise<Element>>(), ready = new Map<string, Element>();
const lean = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
// a request that has said nothing for this long is given up, so the window can offer to try again
const PATIENCE = 15000;
const slow = new Map<string, AbortController>();
async function load(path: string, low: boolean): Promise<Element> {
  const stop = new AbortController(); if (low) slow.set(path, stop); const t = setTimeout(() => stop.abort(), PATIENCE);
  try { const r = await fetch(`/${path}.html`, { signal: stop.signal, priority: low ? 'low' : 'high' } as RequestInit); if (!r.ok) throw new Error(`${path}: ${r.status}`); const el = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('#prose'); if (!el) throw new Error(`${path}: no text in it`); ready.set(path, el); return el; } finally { clearTimeout(t); slow.delete(path); }
}
// what somebody is waiting for goes first: background requests step aside and start again afterwards
let urgent = 0, queue: string[] = [], busy = 0;
/** the article of a page, as a fresh copy each time */
export function doc(path: string, low = false): Promise<Element> { let p = got.get(path); if (!p) { p = load(path, low); got.set(path, p); p.catch(() => got.delete(path)); } if (!low && !ready.has(path)) { urgent++; for (const [k, c] of slow) if (k !== path) { queue.unshift(k); c.abort(); } p.catch(() => { /* handled by whoever asked */ }).finally(() => { urgent--; next(); }); } return p.then((e) => e.cloneNode(true) as Element); }
export const has = (path: string) => ready.has(path);
export const early = (path: string) => { if (!got.has(path)) doc(path, true).catch(() => { /* asked for again when it is opened */ }); };
// everything else, three at a time. The latest folder somebody opened comes first in the queue
const next = () => { while (!urgent && busy < 3 && queue.length) { const p = queue.shift()!; if (got.has(p)) continue; busy++; doc(p, true).catch(() => { /* later */ }).finally(() => { busy--; next(); }); } };
export function fill(paths: string[]) { if (lean()) return; const L = paths.filter((p) => !got.has(p)); queue = [...L, ...queue.filter((p) => !L.includes(p))]; next(); }
