// Small helpers shared by the room and the desktop.
type Kid = Node | string | number | null | undefined | false | Kid[];
type Attrs = Record<string, unknown>;
// h('button.big', { onclick: fn }, 'Text'): text always goes in as text, never as markup
export function h<K extends keyof HTMLElementTagNameMap>(tag: K | `${K}.${string}`, attrs?: Attrs | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const [name, ...cls] = (tag as string).split('.'); const el = document.createElement(name) as HTMLElementTagNameMap[K]; if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs ?? {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v as EventListener); else if (k === 'html') el.innerHTML = v as string; else if (k === 'value') (el as HTMLInputElement).value = String(v); else if (k === 'style') el.style.cssText = String(v); else el.setAttribute(k, v === true ? '' : String(v)); }
  const add = (x: Kid) => { if (x === null || x === undefined || x === false) return; if (Array.isArray(x)) x.forEach(add); else el.append(x instanceof Node ? x : String(x)); }; kids.forEach(add); return el;
}
export const link = (label: string, href: string, cls = '') => h('a', { href, class: cls || undefined, target: /^https?:/.test(href) ? '_blank' : undefined, rel: /^https?:/.test(href) ? 'noopener' : undefined }, label);
const mem = new Map<string, string>(), PRE = 'fh-room-'; let over = false;
export const store = {
  // what did not fit into the browser's storage (or is not allowed there) is kept for this visit, and is the newer copy
  get(k: string) { if (mem.has(k)) return mem.get(k)!; try { return localStorage.getItem(PRE + k); } catch { return null; } },
  set(k: string, v: string) { if (over) return; try { localStorage.setItem(PRE + k, v); mem.delete(k); } catch { mem.set(k, v); } },
};
// Back to the first visit. Everything the room remembers starts with fh-room-, so whatever is added later is covered too; the rest of the
// site keeps its own memory. Nothing is written after this until the page has started again
const SETTINGS = ['look', 'sky', 'tint', 'lamp', 'strip', 'quiet', 'rain', 'sound', 'vol', 'tape', 'wide', 'crt', 'calm', 'places', 'pins', 'used', 'docs', 'run', 'dbl', 'nowelcome'];
export function wipe(kind: 'settings' | 'all') { over = true; const mine = (k: string) => k.startsWith(PRE) && (kind === 'all' || SETTINGS.includes(k.slice(PRE.length)) || k.startsWith(PRE + 'set-')); mem.clear(); try { for (const k of Object.keys(localStorage)) if (mine(k)) localStorage.removeItem(k); } catch { /* nothing was stored */ } }
/** everything the room keeps in this browser */
export const stored = { all(): [string, string][] { const L = new Map<string, string>(); try { for (const k of Object.keys(localStorage)) if (k.startsWith(PRE)) L.set(k.slice(PRE.length), localStorage.getItem(k) ?? ''); } catch { /* not allowed here */ } mem.forEach((v, k) => L.set(k, v)); return [...L].sort((a, b) => a[0].localeCompare(b[0])); }, drop(k: string) { mem.delete(k); try { localStorage.removeItem(PRE + k); } catch { /* was not there */ } } };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || store.get('calm') === '1';
export const touch = () => !matchMedia('(hover: hover) and (pointer: fine)').matches;
export async function copy(text: string) { try { await navigator.clipboard.writeText(text); return true; } catch { const t = h('textarea', { style: 'position:fixed;opacity:0' }, text); document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed */ } t.remove(); return ok; } }
