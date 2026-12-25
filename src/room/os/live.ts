// The living wallpaper: clouds that drift, grass that moves in the wind. The clouds and the floating objects are plain CSS
// animations, which cost next to nothing. Only the grass needs the graphics card: one small shader that bends the lawn's
// picture, at 30 frames a second. It draws fewer pixels on a slow machine, and goes back to a still picture on a very slow one.
import { h, calm } from '../ui';
import scene from './scene.json';

const VS = 'attribute vec2 p; varying vec2 u; void main(){ u = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }';
export const FS = `precision highp float; varying vec2 u; uniform sampler2D t; uniform float T; uniform vec4 crop; uniform vec3 tint;
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec2 p = crop.xy + u * crop.zw; float z = 1. / (p.y + .085); vec2 w = vec2((p.x - .5) * z * 1.5, z);             // where on the lawn this is, seen from above
  float gust = n(vec2(w.x * .62 - T * .62, w.y * .9 + T * .10)) * .65 + n(vec2(w.x * 1.7 - T * 1.05, w.y * 2.1)) * .35, flick = sin(T * 2.6 + w.x * 4.1 + n(w * 3.1) * 6.28);
  vec4 c = texture2D(t, p); float tip = smoothstep(.10, .55, c.g), near = smoothstep(0., 1., p.y);                    // bright tips bend, dark roots stay
  float a = (.0007 + .0056 * near) * (.25 + tip); vec2 d = vec2((gust - .36) * 1.9 + flick * .20, (gust - .36) * -.55) * a; c = texture2D(t, vec2(p.x - d.x, max(p.y + d.y, .0005)));
  c.rgb *= .90 + .26 * gust * smoothstep(.02, .3, p.y) + .03; gl_FragColor = vec4(c.rgb * tint, c.a); }`;

interface Grass { cv: HTMLCanvasElement; load(): void; sees(): boolean; size(w: number, h: number, crop: [number, number, number, number]): void; run(on: boolean): void; night(on: boolean): void; end(): void }
function grass(src: HTMLImageElement, force: boolean, clock: () => number, giveUp: () => void): Grass | null {
  const cv = h('canvas.lgrass'), gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'low-power' }); if (!gl) return null;
  // no graphics card: every pixel would be the processor's work, so the grass keeps still
  const info = gl.getExtension('WEBGL_debug_renderer_info'); if (!force && info && /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return null; }
  const pr = gl.createProgram()!; for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const x = gl.createShader(k)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.info('grass:', gl.getShaderInfoLog(x)); return null; } gl.attachShader(pr, x); } gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); const load = () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); load(); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const U = (n: string) => gl.getUniformLocation(pr, n), uT = U('T'), uC = U('crop'), uN = U('tint'); gl.uniform3f(uN, 1, 1, 1); gl.uniform4f(uC, 0, 0, 1, 1); cv.width = 64; cv.height = 32; gl.viewport(0, 0, 64, 32); const px = new Uint8Array(4 * 16); let raf = 0, nap = 0, due = 60, last = 0, drawn = 0, slow = 0, q = 1, box = [2, 2], on = false, over = false;
  const fit = () => { const d = Math.min(window.devicePixelRatio || 1, 1920 / Math.max(1, box[0])) * q; cv.width = Math.max(2, Math.round(box[0] * d)); cv.height = Math.max(2, Math.round(box[1] * d)); gl.viewport(0, 0, cv.width, cv.height); };
  const draw = () => { gl.uniform1f(uT, (clock() / 1000) % 4000); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // a busy Firefox can call a picture loaded before it is decoded, and then hands over an empty one: black grass. So look before showing it
  const green = () => { gl.readPixels(cv.width >> 1, cv.height >> 2, 16, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px.some((v, i) => i % 4 < 3 && v > 0); }; let seen = 0;
  // asks for a picture only when the next one is due: the browser gets the ones between for nothing, and the clouds move by themselves
  const tick = (t: number) => { nap = window.setTimeout(() => { raf = requestAnimationFrame(tick); }, 20); const gap = t - last; last = t; if (gap < 1000) { slow = gap > 45 ? slow + 1 : Math.max(0, slow - 0.4); if (slow > 30 && !force) { slow = 0; if (q > 0.5) { q *= 0.65; fit(); drawn = 0; } else { api.end(); giveUp(); return; } } } if (t - drawn > 31) { drawn = t; draw(); if (++seen === due) { due *= 2; /* looking makes the page wait for the card, so less and less often */ if (!green()) { api.end(); giveUp(); } } } };
  const api: Grass = { cv, load, sees() { draw(); return green(); }, size(w, hh, c) { box = [w, hh]; gl.uniform4f(uC, ...c); fit(); draw(); }, run(v) { if (v === on) return; on = v; clearTimeout(nap); cancelAnimationFrame(raf); if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } }, night(v) { gl.uniform3f(uN, ...(v ? [0.13, 0.24, 0.40] : [1, 1, 1]) as [number, number, number]); draw(); }, end() { over = true; on = false; clearTimeout(nap); cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); cv.remove(); } };
  cv.addEventListener('webglcontextlost', () => { if (!over) { api.end(); giveUp(); } }); return api;
}

// how long each cloud takes to cross the lawn, in seconds: the ones near the horizon are far away, so they are slower
const PACE = [250, 520, 230, 560, 205, 190, 600, 215, 470], START = [null, null, null, null, null, null, null, 0.02, 0.52];
export interface Item { img: HTMLImageElement; x: number; y: number; w: number; h: number; ix: number; iy: number; iw: number; ih: number; up: number; n: number; sel: boolean }
/** everything on the desktop that moves, for whoever wants to draw it somewhere else */
export interface Picture { W: number; H: number; dark: boolean; bends: boolean; lawn: { img: HTMLImageElement; x: number; y: number; w: number; h: number } | null; clouds: { img: HTMLImageElement; a: number; b: number; y: number; w: number; h: number; t: number; at: number }[]; flies: { left: number; top: number; d: number; e: number; x: number }[]; items: Item[]; time(ts: number): number; still(): boolean }
const FLIES = Array.from({ length: 16 }, (_, i) => ({ left: (i * 61.8) % 100, top: 20 + ((i * 37.7) % 74), d: 6 + (i % 5) * 1.7, e: i * 1.37, x: (i % 2 ? 1 : -1) * (12 + (i % 4) * 9) }));
export function live(wall: HTMLElement, busy: () => boolean, windless: () => boolean) {
  // one clock for the clouds, the grass and the objects, here and on the monitor in the room. It stands still when nothing should move, and goes on from there
  let epoch = 0, frozen: number | null = calm() ? 0 : null; const now = () => (document.timeline?.currentTime as number | null) ?? performance.now(), time = (ts = now()) => frozen ?? Math.max(0, ts - epoch), hold = (on: boolean) => { if (on && frozen === null) frozen = time(); else if (!on && frozen !== null) { epoch = now() - frozen; frozen = null; } };
  // an animation starts over whenever its element was out of sight, so it is told where it should be
  const MINE = /^x-(bob|shade|drift|fly)$/, sync = () => { for (const a of wall.parentElement?.getAnimations?.({ subtree: true }) ?? []) { if (!MINE.test((a as CSSAnimation).animationName ?? '')) continue; if (paused) { if (a.playState !== 'paused' || Math.abs(Number(a.currentTime) - time()) > 1) { a.pause(); a.currentTime = time(); } } else if (a.playState !== 'running' || Math.abs(Number(a.startTime ?? -1e9) - epoch) > 1) { a.play(); a.startTime = epoch; } } };
  const S = scene, sky = h('div.lsky'), stars = h('div.lstars'), lawn = h('img.llawn', { alt: '', draggable: 'false', decoding: 'async' }), flies = h('div.lflies', null, FLIES.map((f) => h('i', { style: `left:${f.left}%;top:${f.top}%;--d:${f.d}s;--e:${-f.e}s;--x:${f.x}px` })));
  const clouds = S.clouds.map((_, i) => h('img.lcloud', { alt: '', draggable: 'false', decoding: 'async' })), force = new URLSearchParams(location.search).has('motion'); let G: Grass | null = null, tried = false, stiff = false, asked = false, dim = [0, 0, 1], paused = true;
  wall.append(sky, stars, ...clouds, lawn, flies);
  const on = () => wall.parentElement?.dataset.wall === 'meadow' || wall.parentElement?.dataset.wall === 'night', night = () => wall.parentElement?.dataset.wall === 'night';
  lawn.addEventListener('load', () => { wall.classList.add('ready'); start(); });
  // the pictures are only fetched when this wallpaper is the one on screen, and not while the room itself is still loading: see soon()
  let mayFetch = false; const ask = () => { if (asked || !on() || (!mayFetch && wall.closest('[hidden]'))) return; asked = true; lawn.src = '/room/lawn.webp'; clouds.forEach((c, i) => { c.src = `/room/cloud-${i + 1}.webp`; }); };
  function start() { if (tried || calm() || !on() || !lawn.naturalWidth) return; tried = true;
    void lawn.decode().catch(() => {}).then(() => {
      const g = grass(lawn, force, time, () => { G = null; stiff = true; lawn.style.visibility = ''; }); if (!g) { stiff = true; return; }
      const show = (n: number) => { if (g.sees()) { G = g; lawn.after(g.cv); g.night(night()); place(); check(); return; } if (n > 8) { stiff = true; g.end(); return; } setTimeout(() => { g.load(); show(n + 1); }, 150 * n); }; show(1);
    });
  }
  let shape: Picture['clouds'] = []; function place() {
    const [W, H, s] = dim; if (!W) return; const X0 = (W - S.w * s) / 2, Y0 = H - S.h * s, y = Y0 + S.lawn.y * s, hh = S.lawn.h * s;
    shape = []; sky.style.cssText = `background:linear-gradient(180deg,${S.sky.map((c, i) => `${c} ${Math.round(Y0 + (i / 12) * 0.58 * S.h * s)}px`).join(',')})`; lawn.style.cssText = `left:${X0}px;top:${y}px;width:${S.w * s}px;height:${hh}px;${G ? 'visibility:hidden' : ''}`; flies.style.top = y + 'px';
    clouds.forEach((el, i) => { const c = S.clouds[i], w = c.w * s, a = -w - 20, b = W + 20, x = X0 + c.x * s, at = START[i] ?? Math.max(0, Math.min(0.999, (x - a) / (b - a))); /* on a wide window the top of the scene is cut off: a cloud hangs lower rather than losing its head */ const top = Math.max(Y0 + c.y * s, H * (0.012 + (i % 3) * 0.012)); shape.push({ img: el, a, b, y: top, w, h: c.h * s, t: PACE[i], at: Number((at * PACE[i]).toFixed(1)) / PACE[i] }); el.style.cssText = `top:${top}px;width:${w}px;height:${c.h * s}px;--a:${a}px;--b:${b}px;--t:${PACE[i]}s;--at:${(-at * PACE[i]).toFixed(1)}s`; });
    if (G) { G.cv.style.cssText = `left:0;top:${y}px;width:${W}px;height:${H - y}px`; G.size(W, H - y, [-X0 / (S.w * s), 0, W / (S.w * s), (H - y) / hh]); }
  }
  // nothing moves while nobody can see it: another wallpaper, a hidden tab, a window over the whole desktop, a log-on screen
  const check = () => { ask(); hold(!on() || windless() || calm()); const stop = frozen !== null || document.hidden || busy(); if (stop !== paused) { paused = stop; wall.parentElement?.classList.toggle('rest', stop); } if (!stop) start(); G?.run(!stop); sync(); }; setInterval(check, 600); document.addEventListener('visibilitychange', check);
  // the same scene as it is at this moment, drawn into a picture: the monitor in the room takes over from here. Clouds stand where they are now
  function paint(g: CanvasRenderingContext2D, W: number, H: number) {
    const [w, hh, s] = dim; if (!w || !on() || !lawn.naturalWidth) return false; const k = W / w, dark = night(), Y0 = hh - S.h * s, filter = (c: string) => { try { g.filter = c; } catch { /* a browser without it shows the day's colours */ } }; g.save(); g.setTransform(k, 0, 0, k, 0, H - hh * k); const top = -(H - hh * k) / k;
    const q = g.createLinearGradient(0, dark ? 0 : Y0, 0, dark ? hh : Y0 + 0.58 * S.h * s); if (dark) for (const [p, c] of [[0, '#02040f'], [0.3, '#071034'], [0.52, '#142458'], [0.62, '#2c3f78']] as const) q.addColorStop(p, c); else S.sky.forEach((c, i) => q.addColorStop(i / 12, c)); g.fillStyle = q; g.fillRect(0, top, w, hh - top);
    if (dark) { filter('sepia(0.55) hue-rotate(178deg) saturate(1.5) brightness(0.36)'); g.globalAlpha = 0.85; } for (const el of clouds) { const t = getComputedStyle(el).transform; if (!el.naturalWidth || t === 'none') continue; g.drawImage(el, new DOMMatrix(t).m41, el.offsetTop, el.offsetWidth, el.offsetHeight); }
    g.globalAlpha = 1; filter(dark ? 'brightness(0.30) saturate(0.75) hue-rotate(38deg)' : 'none'); g.drawImage(lawn, (w - S.w * s) / 2, Y0 + S.lawn.y * s, S.w * s, S.lawn.h * s); filter('none'); g.restore(); return true;
  }
  return { soon() { mayFetch = true; ask(); }, paint, size(W: number, H: number, s: number) { dim = [W, H, s]; ask(); place(); }, look() { G?.night(night()); check(); }, /** gets the grass ready before anybody looks at it */ warm() { mayFetch = true; ask(); start(); }, wake() { check(); }, picture(items: Item[]): Picture | null { const [W, H, s] = dim; if (!W || (on() && !lawn.naturalWidth)) return null; const X0 = (W - S.w * s) / 2, Y0 = H - S.h * s; hold(!on() || windless() || calm()); return { W, H, dark: night(), bends: on() && !stiff && !calm(), lawn: on() ? { img: lawn, x: X0, y: Y0 + S.lawn.y * s, w: S.w * s, h: S.lawn.h * s } : null, clouds: on() ? shape : [], flies: FLIES, items, time, still: () => frozen !== null }; }, get ready() { return !on() || (lawn.complete && lawn.naturalWidth > 0); }, get moving() { return !paused; }, get grass() { return !!G; } };
}
