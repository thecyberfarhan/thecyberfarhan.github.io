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
const mem = new Map<string, string>();
export const store = {
  get(k: string) { try { return localStorage.getItem('fh-room-' + k); } catch { return mem.get(k) ?? null; } },
  set(k: string, v: string) { try { localStorage.setItem('fh-room-' + k, v); } catch { mem.set(k, v); } },
};
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || store.get('calm') === '1';
export const touch = () => !matchMedia('(hover: hover) and (pointer: fine)').matches;
export async function copy(text: string) { try { await navigator.clipboard.writeText(text); return true; } catch { const t = h('textarea', { style: 'position:fixed;opacity:0' }, text); document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* not allowed */ } t.remove(); return ok; } }
