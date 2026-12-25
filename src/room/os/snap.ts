// A picture of the desktop as it is right now: labels, windows, taskbar. The monitor in the room lays it over its own sky, clouds, grass and objects,
// which are drawn live (monitor.ts). The browser draws it itself, from a copy of the page put into an SVG, so letters and windows are the real ones.
const files = new Map<string, Promise<string>>();
const inline = (url: string) => { let p = files.get(url); if (!p) { p = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.blob(); }).then((b) => new Promise<string>((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result as string); f.onerror = no; f.readAsDataURL(b); })); p.catch(() => files.delete(url)); files.set(url, p); } return p; };
// a picture inside an SVG may not fetch anything, so everything a style or an image points at travels along
async function carry(css: string, base: string) { const L = [...new Set([...css.matchAll(/url\((["']?)(?!data:|#)([^"')]+)\1\)/g)].map((m) => m[2]))], D = await Promise.all(L.map((u) => inline(new URL(u, base).href).catch(() => ''))); return css.replace(/url\((["']?)(?!data:|#)([^"')]+)\1\)/g, (_, _q, u: string) => `url("${D[L.indexOf(u)]}")`); }
let styles: Promise<string> | null = null;
function rules(L: CSSRuleList): string {
  let s = ''; for (const r of L) {
    if (r instanceof CSSMediaRule) { if (matchMedia(r.conditionText).matches) s += rules(r.cssRules); } // asked here, where the real screen is
    else if (r instanceof CSSKeyframesRule || /cursors?\//.test(r.cssText)) continue; else if (r instanceof CSSStyleRule && !/#screen|^(\*|html|body|button|input|img|h\d|p|ul|ol|a|:root)/.test(r.selectorText)) continue; else if (r instanceof CSSFontFaceRule && !/Meadow|Caveat/.test(r.cssText)) continue; else s += r.cssText + '\n';
  } return s;
}
const sheet = () => (styles ??= Promise.all([...document.styleSheets].map((x) => { try { return carry(rules(x.cssRules), x.href ?? location.href); } catch { return ''; } })).then((L) => L.join('\n').replace(/\]\]>/g, '')));
export function forgetStyles() { styles = null; }

export interface Snap { front: HTMLCanvasElement; back: HTMLCanvasElement | null }
/** the copy is taken at once, the drawing takes a moment. back: also what lies behind the clouds or, on other wallpapers, the wallpaper */
export function snap(root: HTMLElement, W: number, H: number, k: number, back: boolean): Promise<Snap> {
  const copy = root.cloneNode(true) as HTMLElement, from = root.querySelectorAll<HTMLElement>('*'), to = copy.querySelectorAll<HTMLElement>('*');
  from.forEach((a, i) => {
    const b = to[i]; if (a instanceof HTMLCanvasElement) { if (a.closest('.wall')) return; const m = new Image(); m.className = a.className; m.style.cssText = a.style.cssText + `;width:${a.clientWidth}px;height:${a.clientHeight}px`; try { m.src = a.toDataURL(); } catch { return; } b.replaceWith(m); return; }
    if (a instanceof HTMLInputElement) { b.setAttribute('value', a.value); if (a.checked) b.setAttribute('checked', ''); else b.removeAttribute('checked'); } else if (a instanceof HTMLTextAreaElement) b.textContent = a.value; else if (a instanceof HTMLOptionElement) { if (a.selected) b.setAttribute('selected', ''); else b.removeAttribute('selected'); }
    if (a.scrollTop > 0 && b.firstElementChild) (b.firstElementChild as HTMLElement).style.marginTop = `${parseFloat(getComputedStyle(a.firstElementChild!).marginTop) - a.scrollTop}px`;
  });
  copy.querySelectorAll('iframe, audio, video, script').forEach((x) => x.remove()); copy.querySelectorAll('.veil').forEach((x) => x.classList.remove('veil')); copy.hidden = false; copy.removeAttribute('id'); copy.id = 'screen'; copy.classList.remove('busy', 'dragging', 'sizing'); copy.classList.add('on');
  copy.style.cssText = `position:absolute;left:0;top:0;right:auto;bottom:auto;width:${W}px;height:${H}px;background:none;clip-path:none;opacity:1;visibility:visible`;
  const wall = copy.querySelector<HTMLElement>('.wall')!, own = wall.cloneNode(true) as HTMLElement; wall.remove(); copy.querySelectorAll('.thing > :is(.shade, .lift)').forEach((x) => x.remove()); copy.querySelectorAll('[hidden]').forEach((x) => x.remove());
  const draw = async (el: HTMLElement) => {
    await Promise.all([...el.querySelectorAll('img')].map(async (m) => { const s = m.getAttribute('src') ?? ''; m.removeAttribute('loading'); if (s && !s.startsWith('data:')) m.setAttribute('src', await inline(new URL(s, location.href).href).catch(() => '')); }));
    const own1 = el.querySelector<HTMLElement>('[style*="url("]'); if (own1) own1.setAttribute('style', await carry(own1.getAttribute('style')!, location.href)); const css = await sheet(), xml = new XMLSerializer().serializeToString(el), w = Math.round(W * k), h = Math.round(H * k);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${W} ${H}"><foreignObject x="0" y="0" width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:${W}px;height:${H}px;overflow:hidden"><style><![CDATA[${css}\n*, *::before, *::after { animation: none !important; transition: none !important; }]]></style>${xml}</div></foreignObject></svg>`;
    const m = new Image(); m.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await m.decode(); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d')!; g.drawImage(m, 0, 0, w, h); g.getImageData(0, 0, 1, 1); /* a browser that does not allow this says so here */ return cv;
  };
  return (async () => {
    let behind: HTMLCanvasElement | null = null; if (back) { const el = copy.cloneNode(false) as HTMLElement; own.querySelectorAll('.lcloud, .llawn, .lgrass, .lflies').forEach((x) => x.remove()); el.append(own); behind = await draw(el); }
    return { front: await draw(copy), back: behind };
  })();
}
