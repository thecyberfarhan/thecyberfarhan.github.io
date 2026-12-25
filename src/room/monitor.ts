// The picture on the monitor in the room, alive: the same clouds, grass and floating objects as on the desktop itself (os/live.ts), at the same moment of
// the same clock, so when the desktop takes its place nothing jumps. Everything that does not move lies on top as one picture (os/snap.ts).
import * as THREE from 'three';
import type { Picture } from './os/live';

const VS = 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const PLAIN = 'uniform sampler2D t; uniform float a; uniform mat3 m; varying vec2 u; void main(){ vec4 c = texture2D(t, u); if (c.a > 0.0) c.rgb = clamp(m * (c.rgb / c.a), 0.0, 1.0) * c.a; gl_FragColor = c * a; }';
const SHADE = 'uniform float a; varying vec2 u; void main(){ float d = length(u - 0.5) * 2.0, k = d < 0.38 ? mix(0.86, 0.72, d / 0.38) : d < 0.7 ? mix(0.72, 0.30, (d - 0.38) / 0.32) : mix(0.30, 0.0, min(1.0, (d - 0.7) / 0.3)); k *= a; gl_FragColor = vec4(vec3(1.0, 12.0, 0.0) / 255.0 * k, k); }';
// CSS colour filters, as the browser defines them
type M = number[]; const mul = (a: M, b: M): M => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]));
const bright = (k: number): M => [k, 0, 0, 0, k, 0, 0, 0, k], sat = (s: number): M => [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s];
const sepia = (q: number): M => { const s = 1 - q; return [0.393 + 0.607 * s, 0.769 - 0.769 * s, 0.189 - 0.189 * s, 0.349 - 0.349 * s, 0.686 + 0.314 * s, 0.168 - 0.168 * s, 0.272 - 0.272 * s, 0.534 - 0.534 * s, 0.131 + 0.869 * s]; }, hue = (deg: number): M => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]; };
const all = (...L: M[]) => L.reduceRight((a, b) => mul(a, b)), ONE = bright(1), NIGHT = { cloud: all(sepia(0.55), hue(178), sat(1.5), bright(0.36)), lawn: all(bright(0.30), sat(0.75), hue(38)), item: all(bright(0.74), sat(0.88)) };
// ease-in-out of CSS: cubic-bezier(.42, 0, .58, 1)
export const ease = (x: number) => { if (x <= 0) return 0; if (x >= 1) return 1; let t = x; for (let i = 0; i < 6; i++) { const q = 1 - t, f = 3 * q * q * t * 0.42 + 3 * q * t * t * 0.58 + t * t * t - x, d = 3 * q * q * 0.42 + 6 * q * t * 0.16 + 3 * t * t * 0.42; t -= f / d; } return 3 * (1 - t) * t * t + t * t * t; };
// where an "infinite alternate" animation is: 0 to 1, before easing
export const swing = (s: number, d: number) => { const n = s / d, k = Math.floor(n), f = n - k; return k % 2 ? 1 - f : f; };

export function createMonitor(renderer: THREE.WebGLRenderer, grass: string) {
  // the desktop's own grass, which takes its picture as sharp as it is. Drawn small it would only glitter, so then the smaller copies are used
  const FS = grass.replace('texture2D(t, p)', 'texture2D(t, p, lb)').replace('.0005)));', '.0005)), lb);').replace('uniform float T;', 'uniform float T, lb;'), sharp = { value: 0 };
  const rt = new THREE.WebGLRenderTarget(512, 384, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1), box = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  const paint = (frag: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: frag, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  const texs = new Map<object, THREE.Texture>(), tex = (src: HTMLImageElement | HTMLCanvasElement, small = true) => { let t = texs.get(src); if (!t) { t = new THREE.Texture(src); t.flipY = false; t.premultiplyAlpha = true; t.generateMipmaps = small; t.minFilter = small ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.needsUpdate = true; texs.set(src, t); } return t; };
  let n = 0; const add = (frag: string, u: Record<string, THREE.IUniform>) => { const x = new THREE.Mesh(box, paint(frag, u)); x.matrixAutoUpdate = false; x.frustumCulled = false; x.renderOrder = n++; scene.add(x); return x; }, sprite = (t: THREE.Texture, m: M = ONE, a = 1) => add(PLAIN, { t: { value: t }, a: { value: a }, m: { value: new THREE.Matrix3().fromArray(m).transpose() } });
  // the box of size w, h with its corner at x, y, scaled and turned about a point inside it
  const put = (o: THREE.Mesh, x: number, y: number, w: number, h: number, ox = 0, oy = 0, r = 0, kx = 1, ky = 1) => { const c = Math.cos(r), s = Math.sin(r), e = o.matrix.elements; e[0] = c * kx * w; e[1] = s * kx * w; e[4] = -s * ky * h; e[5] = c * ky * h; e[12] = x + ox - c * kx * ox + s * ky * oy; e[13] = y + oy - s * kx * ox - c * ky * oy; o.matrixWorldNeedsUpdate = true; };
  let P: Picture | null = null, move: ((T: number) => void)[] = [], turnN = 0, last = -1e9, fresh = false, old: { o: THREE.Mesh; t0: number } | null = null, front: THREE.Mesh | null = null, shown: Set<object> = new Set();
  const glow = () => { const c = document.createElement('canvas'); c.width = c.height = 80; const g = c.getContext('2d')!; g.scale(2, 2); g.shadowColor = '#c8f04a99'; g.shadowBlur = 18; g.shadowOffsetX = 200; g.beginPath(); g.arc(20 - 100, 20, 5.5, 0, 7); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#eaff8f'; g.beginPath(); g.arc(20, 20, 2.5, 0, 7); g.fill(); return c; }; let spark: HTMLCanvasElement | null = null;
  const clear = () => { for (const x of [...scene.children] as THREE.Mesh[]) { (x.material as THREE.Material).dispose(); scene.remove(x); } move = []; n = 0; };
  // the glass is 4:3. A desktop of another shape (it was filling the window) hangs from its lower edge
  const tall = (p: Picture) => (Math.abs(p.H - p.W * 0.75) < 2.5 ? p.H : p.W * 0.75);
  function build(p: Picture, cover: HTMLCanvasElement, back: HTMLCanvasElement | null) {
    clear(); const { W, H } = p, V = tall(p), top = H - V; cam.left = 0; cam.right = W; cam.top = top; cam.bottom = H; cam.updateProjectionMatrix(); const dark = p.dark;
    if (back) { const b = sprite(tex(back, false)); put(b, 0, Math.min(0, top), W, H - Math.min(0, top)); if (top >= 0) put(b, 0, 0, W, H); }
    if (p.lawn) {
      for (const c of p.clouds) { const o = sprite(tex(c.img), dark ? NIGHT.cloud : ONE, dark ? 0.85 : 1); move.push((T) => { const k = T / 1000 / c.t + c.at; put(o, c.a + (c.b - c.a) * (k - Math.floor(k)), c.y, c.w, c.h); }); }
      const L = p.lawn; if (p.bends) { const u = { t: { value: tex(L.img) }, T: { value: 0 }, crop: { value: new THREE.Vector4(-L.x / L.w, 0, W / L.w, (H - L.y) / L.h) }, lb: sharp, tint: { value: dark ? new THREE.Vector3(0.13, 0.24, 0.40) : new THREE.Vector3(1, 1, 1) } }, o = add(FS, u); put(o, 0, L.y, W, H - L.y); move.push((T) => { u.T.value = (T / 1000) % 4000; }); } else put(sprite(tex(L.img), dark ? NIGHT.lawn : ONE), L.x, L.y, L.w, L.h);
      if (dark) { spark ??= glow(); const t = tex(spark, false), hh = H - L.y; p.flies.forEach((f) => { const o = sprite(t), a = (o.material as THREE.ShaderMaterial).uniforms.a; move.push((T) => { const k = swing(T / 1000 + f.e, f.d), e = ease(k), S = [[0, 0], [0.3, 0.9], [0.55, 0.1], [0.75, 1], [1, 0]]; let i = 0; while (i < 3 && k > S[i + 1][0]) i++; a.value = S[i][1] + (S[i + 1][1] - S[i][1]) * ease((k - S[i][0]) / (S[i + 1][0] - S[i][0])); put(o, (f.left / 100) * W + 2.5 - 20 + f.x * e, L.y + (f.top / 100) * hh + 2.5 - 20 - 46 * e, 40, 40); }); }); }
    }
    for (const it of p.items) {
      const s = add(SHADE, { a: { value: 1 } }), o = sprite(tex(it.img), it.sel ? all(bright(0.92), sat(1.15)) : dark ? NIGHT.item : ONE), a = (s.material as THREE.ShaderMaterial).uniforms.a, sw = it.w * 1.46, sh = it.up * 2, sx = it.x - it.w * 0.52, sy = it.y + it.h + it.up * 0.42 - sh;
      move.push((T) => { const e = ease(swing(T / 1000 + it.n * 1.91, 3.9 + ((it.n * 1.37) % 2.1))), r = ((-0.35 + 0.8 * e) * Math.PI) / 180, dy = 3 + (-0.42 * it.up - 3) * e; put(o, it.x + it.ix, it.y + it.iy + dy, it.iw, it.ih, it.w / 2 - it.ix, it.h / 2 - it.iy, r); const q = p.lawn ? e : 0; a.value = p.lawn ? 1 - 0.26 * e : 0.35; put(s, sx - 0.03 * sw * q, sy, sw, sh, sw * 0.72, sh * 0.5, 0, 1 - 0.1 * q, 1 - 0.16 * q); });
    }
    front = sprite(tex(cover, false)); put(front, 0, 0, W, H); shown = new Set([cover, back, spark, p.lawn?.img, ...p.clouds.map((c) => c.img), ...p.items.map((i) => i.img)].filter(Boolean) as object[]);
    for (const [k, t] of texs) if (!shown.has(k)) { t.dispose(); texs.delete(k); }
  }
  return {
    rt, get on() { return !!P; }, get picture() { return P; }, get last() { return last; }, off() { P = null; clear(); },
    /** a new state of the desktop. The pictures go to the graphics card one by one, so no single frame has to wait for all of them. before: what was on the glass until now, it fades away */
    async set(p: Picture, cover: HTMLCanvasElement, back: HTMLCanvasElement | null, before: HTMLCanvasElement | null, pause: () => Promise<void>) {
      const me = ++turnN; for (const i of [p.lawn?.img, ...p.clouds.map((c) => c.img), ...p.items.map((x) => x.img)]) { if (!i || texs.has(i)) continue; await i.decode().catch(() => null); if (me !== turnN) return false; renderer.initTexture(tex(i)); await pause(); } for (const c of [cover, back]) if (c) renderer.initTexture(tex(c, false)); if (me !== turnN) return false;
      build(p, cover, back); P = p; if (before) { const o = sprite(tex(before, false)); put(o, 0, p.H - tall(p), p.W, tall(p)); shown.add(before); old = { o, t0: -1 }; } fresh = true; return true;
    },
    /** draws it when it is due. wide: how many pixels of the window it takes up; every: always, for the flight towards it */
    step(ts: number, wide: number, full: [number, number], every: boolean) {
      if (!P) return false; const gap = every ? 0 : wide < 260 ? 80 : wide < 520 ? 40 : 28, w = wide < 260 && !every ? 512 : Math.max(512, Math.min(2048, full[0])), hh = w === full[0] ? full[1] : Math.round(w * 0.75), other = rt.width !== w || rt.height !== hh; if (!fresh && !other && (ts - last < gap || (P.still() && !old))) return false; sharp.value = w > 512 ? -8 : 0; if (other) rt.setSize(w, hh);
      last = ts; fresh = false; const T = P.time(ts); for (const f of move) f(T); if (old) { if (old.t0 < 0) old.t0 = ts; const a = 1 - (ts - old.t0) / 900; if (a <= 0) { scene.remove(old.o); (old.o.material as THREE.Material).dispose(); old = null; } else (old.o.material as THREE.ShaderMaterial).uniforms.a.value = a; }
      const keep = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(keep); return true;
    },
    touch() { fresh = true; },
  };
}
export type Monitor = ReturnType<typeof createMonitor>;
