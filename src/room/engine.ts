// Puts the room on screen: builds the meshes, loads the baked light, moves the camera, finds what the pointer is on.
import * as THREE from 'three';
import { buildRoom } from './scene';
import { MAT, type P3 } from './geo';
import { BALL, floorAt, nearRug, paperAt } from './ball';
import { ROOM, WIN, DESK, MON, SHELF as S, SUN_DIR, TUBE, LIP, CHAIR, BULBS, ATLAS, ATLAS_H } from './layout';
import { detailTexture, roomMaterial, skyMaterial, skyUniforms, crtMaterial, lights, squeeze, OPEN } from './materials';
import { loadFonts, paintArt, paintSpine, paintCover } from './art';
import { paintTown } from './town';
import { createZoom } from './zoom';
import { deskView, roomView, before, upright, chairAt, bulbTimes, ease, FLIGHT, type Seat } from './seat';
import { createRays } from './rays';
import { bookShape } from './book';
import { fine, fineTexture } from './fine';
import { createMonitor } from './monitor';
import { createSteady } from './steady';
import { FS as GRASS, type Picture } from './os/live';
import { createPaper, outermost, inBin, overBin, BIN, PAPER, type Solid, type V3, type Q4 } from './paper';
import bake from './bake.json';
import type { RoomData } from './types';

export interface Pose { p: P3; l: P3; fov: number }
export type Sky = 'dusk' | 'night' | 'day';
export type SkyChoice = Sky | 'auto';
// what the sky over Pakistan is doing right now, from the height of the sun over the middle of the country
export function skyNow(d = new Date()): Sky { const day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5, tilt = (-23.44 * Math.PI / 180) * Math.cos((2 * Math.PI * (day + 10)) / 365.24), hour = ((d.getUTCHours() + d.getUTCMinutes() / 60 + 69.3 / 15 + 24) % 24 - 12) * 15 * Math.PI / 180, lat = (30.4 * Math.PI) / 180, h = Math.asin(Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(tilt) * Math.cos(hour)) * 180 / Math.PI; return h > 8 ? 'day' : h > -7 ? 'dusk' : 'night'; }
export interface Pick { id: string; book: number }
type Look = { sun: string; sunK: number; sky: string; skyK: number; low: string; mid: string; high: string; far: string; near: string; tone: string; glow: string; lit: number; stars: number; expo: number; door: number };
const SKIES: Record<Sky, Look> = {
  dusk: { sun: '#ff7a38', sunK: 1.5, sky: '#c08a9c', skyK: 2.3, low: '#ffb066', mid: '#e07f6a', high: '#5a4a86', far: '#5a3550', near: '#1d1424', tone: '#8f6a78', glow: '#ff8a3c', lit: 0.75, stars: 0.12, expo: 1.45, door: 7.5 },
  night: { sun: '#8fa8e8', sunK: 0.16, sky: '#5c78c8', skyK: 1.3, low: '#3a4d86', mid: '#1b2752', high: '#080d22', far: '#0d1532', near: '#04060d', tone: '#20294a', glow: '#8fa8e8', lit: 1, stars: 1, expo: 1.45, door: 5 },
  day: { sun: '#fff0d6', sunK: 3.2, sky: '#d6e4f8', skyK: 7, low: '#e9f1f4', mid: '#a9cdea', high: '#5c98d4', far: '#b9c8d2', near: '#9a978c', tone: '#c4bcac', glow: '#fff0d0', lit: 0, stars: 0, expo: 1.1, door: 6 },
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface EngineOpts { gl: WebGL2RenderingContext; calm: boolean; phone: boolean; force?: boolean; file(name: string): Promise<Response>; onProgress(p: number): void; screen: HTMLCanvasElement; clock: HTMLCanvasElement }

// the few plain materials (lamps, the clock, the kite) go through the same squeeze as the rest, and say how far away they are (steady.ts)
THREE.ShaderChunk.colorspace_fragment = 'gl_FragColor.rgb /= 1.0 + max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));\n#ifdef OPAQUE\ngl_FragColor.a = 1.0 / gl_FragCoord.w;\n#endif';
// things one can see through leave the distance of what is behind them as it is
const THROUGH = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor } as const, SHINE = { ...THROUGH, blendDst: THREE.OneFactor } as const;

export async function createEngine(canvas: HTMLCanvasElement, D: RoomData, o: EngineOpts) {
  const renderer = new THREE.WebGLRenderer({ canvas, context: o.gl }); renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking for errors makes the page wait for the graphics card
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;
  const gl = o.gl;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float render targets');
  // drawn by the processor instead of a graphics card: keep the picture, drop the constant movement
  const card = gl.getExtension('WEBGL_debug_renderer_info'); const soft = !!card && !o.force && /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(card.UNMASKED_RENDERER_WEBGL))); if (soft) o.calm = true;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.03, 40);

  // ---- load the light and the lightmap layout
  // The files are on their way while the page builds the room and the graphics card gets its programs ready, each without waiting for the others
  let got = 0; const did = (w: number) => { got += w; o.onProgress(got); }, step = <T,>(p: Promise<T>, w: number) => p.then((v) => { did(w); return v; });
  const lightTex = async (name: string) => {
    const r = await o.file(`light-${name}.webp`); if (!r.ok) throw new Error(`light-${name}: ${r.status}`);
    const bmp = await createImageBitmap(await r.blob(), { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = new THREE.Texture(bmp as unknown as HTMLImageElement); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.unpackAlignment = 1;
    if (name !== 'lamp') { t.format = THREE.RedFormat; }
    t.onUpdate = () => bmp.close(); t.needsUpdate = true; return t;
  };
  const files = Promise.all([
    ...['sun', 'sky', 'strip', 'crt', 'door', 'lamp'].map((n) => step(lightTex(n), 0.1)), step(o.file('charts.bin').then((r) => r.arrayBuffer()), 0.05),
  ]) as unknown as Promise<[THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture, ArrayBuffer]>, fonts = step(loadFonts(), 0.05); files.catch(() => { /* seen where it is awaited */ });
  // lets the page breathe between two pieces of work. Not with a timer: browsers make those wait 4 ms each once there are a few in a row
  const line = new MessageChannel(), waiting: (() => void)[] = []; line.port1.onmessage = () => waiting.shift()?.(); const pause = () => new Promise<void>((r) => { waiting.push(r); line.port2.postMessage(0); });
  // the six light pictures travel as six files and are looked up as two: four of them in the colours of one picture, the other two in the next.
  // Copied dot for dot, so nothing changes but the work: two look-ups for every point of the room instead of six
  const packed = () => new THREE.WebGLRenderTarget(bake.size, bake.size, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }), lightA = packed(), lightB = packed();
  const mats: THREE.ShaderMaterial[] = [], maps = { a: lightA.texture, b: lightB.texture }, base = roomMaterial(maps), bookMat = share(roomMaterial(maps));
  function share(m: THREE.ShaderMaterial) { for (const k of Object.keys(base.uniforms)) if (!['uHover', 'uPick', 'uArt', 'uGone', 'uBoost'].includes(k)) m.uniforms[k] = base.uniforms[k]; Object.assign(m.defines, base.defines); mats.push(m); return m; }
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  // ---- the last steps: glow, film-style tone, edges and grain
  const vs = `varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const pass = (fs: string, un: Record<string, unknown>, extra = {}) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, ...extra });
  const down = pass(`${OPEN} uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 u; vec3 s(vec2 o){ vec3 c = texture2D(t, u + o * px).rgb; if (first < 0.5) return c; c = min(op(c), vec3(24.0)); return c * smoothstep(0.55, 2.2, max(c.r, max(c.g, c.b))); } void main(){ gl_FragColor = vec4(s(vec2(0.0)) * 0.5 + (s(vec2(1.0)) + s(vec2(-1.0)) + s(vec2(1.0, -1.0)) + s(vec2(-1.0, 1.0))) * 0.125, 1.0); }`, { t: null, px: new THREE.Vector2(), first: 0 });
  const upm = pass(`uniform sampler2D t; uniform vec2 px; varying vec2 u; void main(){ vec3 c = vec3(0.0); c += (texture2D(t, u + px * vec2(-2, 0)).rgb + texture2D(t, u + px * vec2(2, 0)).rgb + texture2D(t, u + px * vec2(0, 2)).rgb + texture2D(t, u + px * vec2(0, -2)).rgb); c += 2.0 * (texture2D(t, u + px * vec2(-1, 1)).rgb + texture2D(t, u + px * vec2(1, 1)).rgb + texture2D(t, u + px * vec2(1, -1)).rgb + texture2D(t, u + px * vec2(-1, -1)).rgb); gl_FragColor = vec4(c / 12.0, 1.0); }`, { t: null, px: new THREE.Vector2() }, { blending: THREE.AdditiveBlending, transparent: true });
  const fin = pass(`#include <common>
    #include <tonemapping_pars_fragment>
    ${OPEN} uniform sampler2D t, g; uniform float expo, glow, asp; varying vec2 u;
    void main(){ vec3 c = op(texture2D(t, u).rgb) + texture2D(g, u).rgb * glow; vec2 q = (u - 0.5) * vec2(min(asp, 1.6) * 0.75, 1.0); c *= expo * (1.0 - 0.62 * smoothstep(0.12, 0.95, dot(q, q) * 1.7)); c = ACESFilmicToneMapping(c); float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, 1.06); c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); gl_FragColor = vec4(c, dot(c, vec3(0.299, 0.587, 0.114))); }`, { t: null, g: null, expo: 1, glow: 0.085, asp: 1, toneMappingExposure: 1 });
  // the last step works on the finished picture: find what is left of a staircase (brightness is in the alpha channel), follow the edge both ways to
  // see how long the step is, and blend across it by that much. Flat areas and lettering inside a surface are left alone. Then a little film grain
  const edge = pass(`uniform sampler2D t; uniform vec2 px; uniform float time, on; varying vec2 u; uniform sampler2D pic; uniform float pw; uniform vec3 pE, pA, pB, pC; uniform vec4 pR; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float L(vec2 o){ return texture2D(t, u + o * px).a; }
    vec2 smoothed(){
      float m = L(vec2(0.0)), n = L(vec2(0, 1)), s = L(vec2(0, -1)), e = L(vec2(1, 0)), w = L(vec2(-1, 0)), hi = max(m, max(max(n, s), max(e, w))), lo = min(m, min(min(n, s), min(e, w))), range = hi - lo;
      if (on < 0.5 || range < max(0.045, hi * 0.11)) return u;
      float ne = L(vec2(1, 1)), nw = L(vec2(-1, 1)), se = L(vec2(1, -1)), sw = L(vec2(-1, -1));
      float across = abs(nw + sw - 2.0 * w) + 2.0 * abs(n + s - 2.0 * m) + abs(ne + se - 2.0 * e), along = abs(nw + ne - 2.0 * n) + 2.0 * abs(w + e - 2.0 * m) + abs(sw + se - 2.0 * s); bool flatEdge = across >= along;
      float a = flatEdge ? s : w, b = flatEdge ? n : e, ga = abs(a - m), gb = abs(b - m); vec2 out1 = flatEdge ? vec2(0, 1) : vec2(1, 0), dir = flatEdge ? vec2(1, 0) : vec2(0, 1); float side = gb >= ga ? 1.0 : -1.0, mid = 0.5 * (m + (gb >= ga ? b : a)), limit = 0.25 * max(ga, gb);
      vec2 base = out1 * side * 0.5; float d1 = 0.0, d2 = 0.0, v1 = 0.0, v2 = 0.0; bool f1 = false, f2 = false;
      for (int i = 0; i < 9; i++) { float st = i < 3 ? 1.0 : i < 6 ? 2.0 : 4.0; if (!f1) { d1 += st; v1 = L(base - dir * d1) - mid; f1 = abs(v1) >= limit; } if (!f2) { d2 += st; v2 = L(base + dir * d2) - mid; f2 = abs(v2) >= limit; } if (f1 && f2) break; }
      bool near1 = d1 < d2; if (((near1 ? v1 : v2) < 0.0) == (m - mid < 0.0)) return u; return u + out1 * side * (0.5 - min(d1, d2) / (d1 + d2)) * px;
    }
    void main(){ vec3 c = texture2D(t, smoothed()).rgb; c += (h(gl_FragCoord.xy + fract(time) * 71.0) - 0.5) * 0.022;
      // right in front of the monitor its picture is shown as it is, dot for dot and in its own colours. Nothing changes then when the real desktop takes over
      if (pw > 0.0) { vec2 q = u * 2.0 - 1.0; vec3 d = pA + pB * q.x + pC * q.y; vec2 s = pE.xy - d.xy * pE.z / d.z, hs = vec2(${TUBE.hw}, ${TUBE.hh}), n = s / hs, k = abs(s) - hs * (1.0 - ${TUBE.bow} * n.yx * n.yx) + ${TUBE.r}; float e = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - ${TUBE.r}, aa = max(fwidth(e), 1e-6); c = mix(c, texture2D(pic, clamp((n * 0.5 + 0.5) * pR.zw + pR.xy, 0.0, 1.0)).rgb, pw * (1.0 - smoothstep(-0.5 * aa, 0.5 * aa, e))); }
      gl_FragColor = vec4(c, 1.0); }`, { t: null, px: new THREE.Vector2(), time: 0, on: 1, pic: null, pw: 0, pE: new THREE.Vector3(), pA: new THREE.Vector3(), pB: new THREE.Vector3(), pC: new THREE.Vector3(), pR: new THREE.Vector4(0, 0, 1, 1) });
  // the big programs first: they take the graphics card longest
  const outMat = skyMaterial(), ready: Promise<unknown>[] = [], prepare = (...m: THREE.Material[]) => { const g = new THREE.Group(); for (const x of m) g.add(new THREE.Mesh(quad.geometry, x)); ready.push(renderer.compileAsync(g, qc)); }; renderer.capabilities.getMaxAnisotropy(); prepare(base, outMat, fin, edge, down, upm);

  // ---- build the room
  await pause(); const b = buildRoom(); did(0.08); await pause();
  const detail = detailTexture(); await pause(); const town = paintTown(o.phone); await fonts; await pause();
  // a drawing is only needed until the graphics card has it
  const drawing = (c: HTMLCanvasElement) => { const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; x.onUpdate = () => { c.width = c.height = 1; }; return x; };
  let artTex = drawing(paintArt(D, o.phone ? 2048 : Math.min(4096, Math.floor((renderer.capabilities.maxTextureSize * ATLAS) / ATLAS_H)))); did(0.07); await pause(); renderer.initTexture(artTex); await pause();
  const cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cubeCam = new THREE.CubeCamera(0.05, 30, cube); cubeCam.position.set(0.05, 1.28, -0.1); scene.add(cubeCam);
  base.uniforms.uDetail.value = detail; base.uniforms.uArt.value = artTex; base.uniforms.uEnv.value = cube.texture; base.uniforms.uEnvOn.value = 1;
  // nearly everything in the room is one material. Only a thing that is pointed at, or lit up a little, gets its own for as long as that lasts
  const tuned = new Map<string, THREE.ShaderMaterial>(), tune = (id: string, k: 'uHover' | 'uBoost', v: number) => {
    if (id === 'books') { if (k === 'uBoost') bookMat.uniforms.uBoost.value = v; return; }
    let x = tuned.get(id); if (!x) { x = share(roomMaterial(maps)); x.uniforms.uArt.value = artTex; x.wireframe = base.wireframe; tuned.set(id, x); } x.uniforms[k].value = v; meshes.get(id)!.material = x.uniforms.uHover.value || x.uniforms.uBoost.value ? x : base;
  };
  const [sun, sky, strip, crt, door, lamp, charts] = await files; { // the light goes onto the card, and into its two textures
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { a: { value: sun }, b: { value: sky }, c: { value: strip }, d: { value: crt }, two: { value: 0 } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform sampler2D a, b, c, d; uniform float two; out vec4 o; void main(){ ivec2 p = ivec2(gl_FragCoord.xy); o = two > 0.5 ? vec4(texelFetch(a, p, 0).r, texelFetch(b, p, 0).rgb) : vec4(texelFetch(a, p, 0).r, texelFetch(b, p, 0).r, texelFetch(c, p, 0).r, texelFetch(d, p, 0).r); }' });
    const six = [sun, sky, strip, crt, door, lamp]; for (const t of six) { renderer.initTexture(t); await pause(); }
    quad.material = m; renderer.setRenderTarget(lightA); renderer.render(qs, qc); m.uniforms.a.value = door; m.uniforms.b.value = lamp; m.uniforms.two.value = 1; renderer.setRenderTarget(lightB); renderer.render(qs, qc); renderer.setRenderTarget(null); for (const t of six) t.dispose(); m.dispose();
  }
  const rects = new Uint16Array(charts); if (rects.length !== b.charts.length * 4) throw new Error('charts.bin does not match scene.ts: run npm run room:bake');
  await pause(); did(0.08);
  const meshes = new Map<string, THREE.Mesh>(), pivots = new Map<string, THREE.Vector3>(), rest = new Map<string, THREE.Vector3>(); const size = bake.size;
  const lmUv = (ci: number, u: number, v: number): [number, number] => { const k = ci * 4; return [(rects[k] + 0.5 + u * (rects[k + 2] - 1)) / size, (rects[k + 1] + 0.5 + v * (rects[k + 3] - 1)) / size]; };
  // what is near is drawn first, so what it hides costs nothing. The walls come after everything that stands in front of them, the street last of all
  const LATE: Record<string, number> = { desk: 1, shelf: 1, bed: 1, stand: 1, curtain: 1, window: 2, shell: 3 };
  const FIXED = new Set(['shell', 'desk', 'window', 'bed', 'cables', 'shelf', 'curtain', 'stand']);
  for (const p of b.parts) {
    if (p.hidden || p.ghost) continue;
    const g = new THREE.BufferGeometry(), n = p.pos.length / 3, lm = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { const k = p.chart[i] * 4; lm[i * 2] = (rects[k] + 0.5 + p.lm[i * 2] * (rects[k + 2] - 1)) / size; lm[i * 2 + 1] = (rects[k + 1] + 0.5 + p.lm[i * 2 + 1] * (rects[k + 3] - 1)) / size; } // the same as lmUv, without making a pair for each of a hundred thousand points
    g.setAttribute('position', new THREE.Float32BufferAttribute(p.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.uv, 2));
    g.setAttribute('lm', new THREE.BufferAttribute(lm, 2)); g.setAttribute('tint', new THREE.Float32BufferAttribute(p.col, 3)); g.setAttribute('mat', new THREE.BufferAttribute(new Uint8Array(p.mat), 4, true)); g.setIndex(p.idx);
    g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()); c.y = g.boundingBox!.min.y;
    if (p.id === 'chair' || p.id === 'bag') c.set(...CHAIR.p); if (p.id === 'ball' || /^cone/.test(p.id)) g.boundingBox!.getCenter(c); if (p.id === 'paper') c.set(...PAPER.home); if (/^game/.test(p.id) || p.id === 'poster' || p.id === 'cert' || p.id === 'stitch' || p.id === 'board') c.y = g.boundingBox!.max.y;
    if (FIXED.has(p.id)) c.set(0, 0, 0);
    g.translate(-c.x, -c.y, -c.z); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, base); mesh.name = p.id; mesh.renderOrder = LATE[p.id] ?? 0; mesh.position.copy(c); pivots.set(p.id, c.clone()); rest.set(p.id, c.clone()); meshes.set(p.id, mesh); scene.add(mesh);
  }
  for (const p of b.parts) p.pos = p.nor = p.uv = p.lm = p.chart = p.col = p.mat = p.idx = []; // the graphics card has them now
  await pause();

  // ---- one book per writeup
  const books = buildBooks(); bookMat.uniforms.uArt.value = books.tex; renderer.initTexture(books.tex); did(0.07); await pause();
  const bookMesh = new THREE.Mesh(books.geo, bookMat); bookMesh.name = 'books'; meshes.set('books', bookMesh); scene.add(bookMesh);
  function buildBooks() {
    const W = D.writeups, n = W.length, per = Math.ceil(n / 2), room = S.bx1 - S.bx0, Q = o.phone ? 1 : 2, cw = Math.floor((2048 * Q) / per), chh = 512 * Q, info: { x: number; y: number; z: number; t: number; h: number; dp: number; color: string }[] = [];
    const cv = document.createElement('canvas'); cv.width = 2048 * Q; cv.height = 1024 * Q; const c = cv.getContext('2d')!;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], lm: number[] = [], col: number[] = [], mat: number[] = [], bk: number[] = [], idx: number[] = []; let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const face = (q: number[][], nn: number[][], uvs: number[][], lms: number[][], cc: number[][], m: number[], id: number) => { const k = pos.length / 3; for (let i = 0; i < 4; i++) { const p = q[i], a = nn[i], c = cc[i]; pos.push(p[0], p[1], p[2]); nor.push(a[0], a[1], a[2]); uv.push(uvs[i][0], uvs[i][1]); lm.push(lms[i][0], lms[i][1]); col.push(c[0], c[1], c[2]); mat.push(m[0], m[1], m[2], m[3]); bk.push(id); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const ghost = [0, 1].map((i) => b.charts.findIndex((q) => b.parts[q.part].id === `books-light${i}`));
    for (const row of [0, 1]) {
      const list = W.slice(row * per, row * per + per), ws = list.map(() => 0.8 + rnd() * 0.5), used = Math.min(room, list.length * 0.036), sum = ws.reduce((a, x) => a + x, 0); let x = S.bx0 + 0.01;
      const y0 = S.y[1 - row], zb = ROOM.z0 + 0.02;
      list.forEach((w, i) => {
        const id = row * per + i, t = (ws[i] / sum) * (used - 0.02), h = 0.205 + rnd() * 0.055, dp = 0.135 + rnd() * 0.02, x0 = x + 0.0006, x1 = x + t - 0.0006, z = zb + dp; x += t;
        // spine: cloth in the colour of the difficulty, with the title, where the box is from, and one mark per step of difficulty
        const px = i * cw, py = row * chh, dark = new THREE.Color(w.tone).lerp(new THREE.Color(['#8a8172', '#3b3f45', '#b9a88a'][Math.floor(rnd() * 3)]), rnd() * 0.3).multiplyScalar(0.62 + rnd() * 0.36); paintSpine(c, w, px, py, cw, chh, `#${dark.getHexString()}`, Math.floor(rnd() * 3)); info[id] = { x: (x0 + x1) / 2, y: y0, z, t: x1 - x0, h, dp, color: `#${dark.getHexString()}` };
        const TW = 2048 * Q, TH = 1024 * Q, U0 = px / TW, U1 = (px + cw) / TW, V1 = 1 - py / TH, V0 = 1 - (py + chh) / TH;
        const L = (X: number, Y: number) => lmUv(ghost[1 - row], (X - S.bx0) / room, Math.min(1, Math.max(0, (Y - y0) / 0.28))), tone = [dark.r, dark.g, dark.b], old = (Math.sin(id * 12.9898) * 43758.5453) % 1 * 0.5 + 0.5, leaf = [0.52 - 0.05 * old, 0.475 - 0.1 * old, 0.375 - 0.16 * old], strip = dark.r > dark.g ? [0.56, 0.5, 0.38] : [0.42, 0.07, 0.05];
        const cx = (x0 + x1) / 2, end = i === 0 ? -1 : i === list.length - 1 ? 1 : 0; for (const f of bookShape(x1 - x0, h, dp, { steps: 6, squeezed: !end })) {
          const spine = f.side === 'spine', side = f.side === 'front' ? 1 : f.side === 'cloth' ? -1 : 0, c = f.side === 'page' ? leaf : f.side === 'band' ? (f.uv[0][0] % 2 ? strip : [0.6, 0.54, 0.42]) : f.side === 'inside' ? [0.36, 0.32, 0.25] : f.side === 'edge' ? tone.map((q) => q * 1.12 + 0.012) : tone, m = spine ? [MAT.cloth, 60, 0, 0] : f.side === 'page' ? [MAT.page, 14, 0, 0] : [MAT.fabric, 30, 0, 0];
          // two boards that touch keep the light out between them. Only the last one in the row can be seen from the side
          face(f.p.map(([X, Y, Z]) => [cx + X, y0 + Y, z + Z]), f.n, f.uv.map(([u, v]) => (spine ? [U0 + (U1 - U0) * u, V0 + (V1 - V0) * v] : f.side === 'page' ? [u + id * 0.37, v] : [u * 0.15, v * (side ? h : 1)])), f.p.map(([X, Y]) => L(cx + X, y0 + Math.min(Y, h - 0.004))), f.shade.map((q, k) => { const deep = side ? (end === side ? 1 - 0.45 * Math.min(1, -f.p[k][2] / dp) : 0.42) : 1; return c.map((v) => v * q * deep); }), m, id);
        }
      });
    }
    const g = new THREE.BufferGeometry(); const F = (a: number[], k: number) => new THREE.Float32BufferAttribute(a, k);
    g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('uv', F(uv, 2)); g.setAttribute('lm', F(lm, 2)); g.setAttribute('tint', F(col, 3)); g.setAttribute('mat', new THREE.BufferAttribute(new Uint8Array(mat), 4, true)); g.setAttribute('book', F(bk, 1)); g.setIndex(idx); g.computeBoundingSphere();
    return { geo: g, tex: drawing(cv), ids: bk, info };
  }

  // ---- live things: monitor glass, clock, town outside, dust, steam, small lamps, kite
  const frame = (p: P3, yaw: number) => new THREE.Matrix4().makeRotationY(yaw).setPosition(...p);
  const monM = frame(MON.pos, MON.yaw), [sw, sh] = MON.scr;
  // a little bigger than the opening, so its edge disappears behind the lip everywhere
  const glassGeo = new THREE.PlaneGeometry(sw + 0.014, sh + 0.014, 32, 24); { const p = glassGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, TUBE.bulge(p.getX(i), p.getY(i)) - MON.cz); glassGeo.computeVertexNormals(); }
  const scrTex = new THREE.CanvasTexture(o.screen); scrTex.colorSpace = THREE.SRGBColorSpace; scrTex.anisotropy = 4; const crtMat = crtMaterial(scrTex); crtMat.uniforms.uEnv.value = cube.texture; crtMat.uniforms.uCalm.value = o.calm ? 1 : 0;
  const mon = createMonitor(renderer, GRASS); let monFull: [number, number] = [1024, 768]; const inv = new THREE.Matrix4(); const frust = new THREE.Frustum(), pv = new THREE.Matrix4(), ballS = new THREE.Sphere();
  const glass = new THREE.Mesh(glassGeo, crtMat); glass.name = 'computer'; glass.applyMatrix4(monM.clone().multiply(new THREE.Matrix4().makeTranslation(0, MON.cy, MON.cz))); scene.add(glass);
  const lcdTex = new THREE.CanvasTexture(o.clock); lcdTex.colorSpace = THREE.SRGBColorSpace; const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.142, 0.0533), new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false, color: new THREE.Color(1.5, 1.5, 1.5) })); lcd.name = 'clock'; lcd.applyMatrix4(frame([-0.52, DESK.y, -1.1], 0.22).multiply(new THREE.Matrix4().makeTranslation(0, 0.04, 0.0312))); scene.add(lcd);
  { const t = town, up = (c: HTMLCanvasElement, srgb: boolean) => { const x = new THREE.CanvasTexture(c); x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.premultiplyAlpha = srgb; x.wrapS = THREE.MirroredRepeatWrapping; x.anisotropy = 4; x.onUpdate = () => { c.width = c.height = 1; }; return x; }; skyUniforms.uTown.value = up(t.colour, true); skyUniforms.uLamps.value = up(t.lamps, false); }
  const outside = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.4), outMat); outside.rotation.y = Math.PI / 2; outside.position.set(WIN.x - 0.26, 1.6, (WIN.z0 + WIN.z1) / 2); outside.renderOrder = 4; outside.name = 'window'; scene.add(outside);
  const kite = new THREE.Group(); { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.2, 0, 0.17, 0, 0, 0, -0.2, 0, -0.17, 0, 0], 3)); g.setIndex([0, 3, 1, 1, 3, 2]); const km = new THREE.MeshBasicMaterial({ color: 0xc02030, side: THREE.DoubleSide }); const kq = new THREE.Mesh(g, km); kq.renderOrder = 5; kite.add(kq); const l = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 24 }, (_, i) => new THREE.Vector3(i * 0.09, -0.02 * i - 0.0022 * i * i, 0))); kite.add(new THREE.Line(l, new THREE.LineBasicMaterial({ color: 0x888888, opacity: 0.35, ...THROUGH, blendDst: THREE.OneMinusSrcAlphaFactor }))); kite.rotation.y = Math.PI / 2; kite.scale.setScalar(0.62); scene.add(kite); }
  let dustPts: THREE.Points | null = null; const dustU = { uTime: { value: 0 }, uC: { value: new THREE.Color() }, uPx: { value: 1 } };
  { const pos: number[] = [], sd: number[] = [], d = new THREE.Vector3(...SUN_DIR).normalize(); for (let i = 0; i < (o.phone ? 140 : 320); i++) { const t = 0.15 + Math.random() * 2.3; pos.push(WIN.x + d.x * t, lerp(WIN.y0 + 0.06, WIN.y1 - 0.06, Math.random()) + d.y * t, lerp(WIN.z0 + 0.05, WIN.z1 - 0.05, Math.random()) + d.z * t); sd.push(Math.random() * 100); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(sd, 1));
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: dustU, ...SHINE, vertexShader: `attribute float sd; uniform float uTime, uPx; varying float a; void main(){ vec3 p = position + 0.05 * vec3(sin(uTime * 0.11 + sd), sin(uTime * 0.07 + sd * 1.9), cos(uTime * 0.09 + sd * 0.6)); vec4 m = viewMatrix * vec4(p, 1.0); a = 0.4 + 0.6 * sin(uTime * (0.3 + fract(sd)) + sd * 4.0); gl_PointSize = min(5.0, uPx * (1.0 + 1.6 * fract(sd * 7.3)) * 2.2 / -m.z); gl_Position = projectionMatrix * m; }`, fragmentShader: `uniform vec3 uC; varying float a; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uC * max(a, 0.0) * smoothstep(0.5, 0.0, d) * 0.5, 1.0); }` })); pts.frustumCulled = false; scene.add(pts); dustPts = pts; }
  const steamU = { uTime: { value: Math.random() * 400 }, uS: { value: 0.8 }, uLean: { value: 0 }, uC: { value: new THREE.Color(0.5, 0.45, 0.42) } };
  // the steam has moods: thicker, nearly gone, leaning, faster. New ones are drawn by chance every few seconds and it glides towards them
  const breath = { s: 0.8, l: 0, v: 1, vNow: 1, next: 0 }, breathe = (dt: number, t: number) => { if (t > breath.next || breath.next - t > 60) { breath.next = t + 1.2 + Math.random() * 4.5; breath.s = Math.random() < 0.16 ? 0.12 : 0.45 + Math.random() * 0.75; breath.l = (Math.random() - 0.5) * 1.1; breath.v = 0.55 + Math.random() * 0.95; } const k = 1 - Math.exp(-dt * 0.9); steamU.uS.value = lerp(steamU.uS.value, breath.s, k); steamU.uLean.value = lerp(steamU.uLean.value, breath.l, k * 0.7); breath.vNow = lerp(breath.vNow, breath.v, k); steamU.uTime.value += dt * breath.vNow; if (steamU.uTime.value > 6000) steamU.uTime.value = 0; };
  // the shadow under the football travels with it: how much of the sky a ball of this size hides from each point of the floor
  const shadow = (R0: number, wide: number) => { const shadeU = { uH: { value: 0 } }, shade = new THREE.Mesh(new THREE.PlaneGeometry(wide * 2, wide * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: shadeU, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'varying vec2 u; void main(){ u = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uH; varying vec2 u; void main(){ float r = ${R0}, h = r + uH, d = length(u); gl_FragColor = vec4(0.0, 0.0, 0.0, 0.9 * r * r * h / pow(d * d + h * h, 1.5) * smoothstep(${wide}, ${wide * 0.55}, d)); }` })); shade.renderOrder = 1; scene.add(shade); return { shade, shadeU }; };
  const { shade, shadeU } = shadow(0.108, 0.36);
  const follow = () => { const p = meshes.get('ball')!.position, g = floorAt(p.x, p.z); shade.position.set(p.x, nearRug(p.x, p.z) ? 0.0092 : 0.0008, p.z); shadeU.uH.value = Math.max(0, p.y - BALL.r - g); }; follow();
  const steam = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.2), new THREE.ShaderMaterial({ uniforms: steamU, ...SHINE, vertexShader: `varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `uniform float uTime, uS, uLean; uniform vec3 uC; varying vec2 u; float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    // two thin wisps that wander by themselves and curl more the higher they get
    float wisp(float k, float w0){ float w = (n(vec2(u.y * 2.6 - uTime * 0.42, k)) - 0.5) * 0.9 + (n(vec2(u.y * 6.0 - uTime * 0.9, k + 9.0)) - 0.5) * 0.35; float mid = (n(vec2(uTime * 0.13, k + 20.0)) - 0.5) * 0.5; float x = (u.x - 0.5 - mid * 0.4 + (w + uLean * u.y) * 0.5 * u.y) * 2.0; float a = n(vec2(x * 2.2 + k, u.y * 3.6 - uTime * 0.62)) * (0.35 + n(vec2(x * 4.4 + 7.0, u.y * 6.5 - uTime * 0.97 + k))); return a * smoothstep(w0 + u.y * 0.42, 0.0, abs(x)) * (0.45 + 0.75 * n(vec2(k, uTime * 0.21))); }
    void main(){ float a = wisp(2.0, 0.34) + 0.8 * wisp(41.0, 0.26); a *= smoothstep(0.0, 0.1, u.y) * smoothstep(1.0, 0.3, u.y + 0.25 * n(vec2(uTime * 0.3, 77.0))) * smoothstep(0.0, 0.14, u.x) * smoothstep(1.0, 0.86, u.x); gl_FragColor = vec4(uC * a * uS * 0.6, 1.0); }` }));
  steam.position.set(0.46, DESK.y + 0.17, -0.74); steam.name = ''; scene.add(steam);
  // a light that shows traffic: spells of flicker and spells of rest, every length drawn by chance, so it never repeats. Power lights just stay on
  const some = (mean: number) => -Math.log(1 - Math.random() * 0.98) * mean, chatter = (on: number, off: number, busy: number, rest: number) => { let lit = false, next = 0, working = false, turn = 0; return (t: number) => { if (t > turn || turn - t > 60) { working = !working; turn = t + 0.15 + some(working ? busy : rest); } if (t > next || next - t > 60) { lit = !lit; next = t + 0.02 + some(lit ? on : off); } return working && lit ? 2.3 : 0.12; }; };
  const leds: { m: THREE.Mesh; c: THREE.Color; f: (t: number) => number }[] = [];
  const led = (mx: THREE.Matrix4, at: P3, w: number, h: number, c: string, f: (t: number) => number) => { const col = new THREE.Color(c), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col.clone() })); m.applyMatrix4(mx.clone().multiply(new THREE.Matrix4().makeTranslation(...at))); scene.add(m); leds.push({ m, c: col, f }); };
  led(monM, [0.186, MON.cy - 0.178, 0.2142], 0.0075, 0.004, '#7dff9a', () => (level.crt ? 2.4 : 0.05));
  const rigM = frame([1.44, 0.581, -1.06], -0.3), rt = frame([1.72, S.y[2], ROOM.z0 + 0.12], -0.3);
  led(rigM, [0.074, 0.392, 0.2068], 0.007, 0.007, '#ffb0a0', () => 2.2); led(rigM, [0.056, 0.392, 0.2068], 0.007, 0.007, '#ffcf70', chatter(0.045, 0.07, 1.6, 2.6));
  for (let i = 0; i < 4; i++) led(rt, [-0.075 + i * 0.02, 0.02, 0.0708], 0.006, 0.0035, i ? '#7dff9a' : '#ffb0a0', i === 0 ? () => 2 : chatter(0.05 + i * 0.03, 0.04 + i * 0.025, 2.4, 1.1 * i));
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.0256), new THREE.MeshBasicMaterial({ color: 0x000000, ...SHINE })); dial.applyMatrix4(frame([-0.94, DESK.y, -0.87], 0.62).multiply(new THREE.Matrix4().makeTranslation(0, 0.1157, 0.0438))); scene.add(dial);

  // ---- the picture: scene, then glow, then film-style tone and grain
  const RTo = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const;
  const main = new THREE.WebGLRenderTarget(4, 4, { ...RTo, depthBuffer: true, resolveDepthBuffer: false, samples: o.phone ? 2 : 4 }), chain = Array.from({ length: o.phone ? 4 : 5 }, () => new THREE.WebGLRenderTarget(4, 4, RTo));
  const flat = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  edge.uniforms.t.value = flat.texture;
  const blit = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null, clear = true) => { quad.material = m; renderer.autoClear = clear; renderer.setRenderTarget(to); renderer.render(qs, qc); renderer.autoClear = true; };
  // the average of the last pictures: what makes edges clean (steady.ts). Not where the processor draws, every picture is too dear there
  const steady = soft ? null : createSteady(renderer, blit, vs); let settle = 0; if (steady) { prepare(steady.mat); edge.uniforms.on.value = 0; } // (the search for staircases in the finished picture is only for those who go without: it makes small lettering softer)
  // How much work each frame may cost. The canvas itself always has the screen's own resolution; k is how finely the room is drawn before it goes
  // there. On an ordinary screen with a card that can take it, more finely than needed (that is what makes lettering and thin edges clean). On a
  // slow card that goes first, then the extras (dust, the wide glow, half the frames while nothing happens). The
  // picture gets a little softer only after all that, and never much below its natural size.
  // Four edge samples stay in every step on a computer (a phone has two, on a much finer screen): staircases are the first thing people notice
  const TIERS = [{ dust: 1, bloom: 9, idle: 0, aa: 4, k: 1.5 }, { dust: 1, bloom: 9, idle: 0, aa: 4, k: 1 }, { dust: 0, bloom: 3, idle: 30, aa: 4, k: 1 }, { dust: 0, bloom: 2, idle: 30, aa: 4, k: 0.9 }, { dust: 0, bloom: 2, idle: 24, aa: 4, k: 0.8 }, { dust: 0, bloom: 2, idle: 24, aa: 4, k: 0.68 }] as const;
  let W = 1, H = 1, dpr = 1, tier = o.phone || o.calm || devicePixelRatio > 1.4 ? 1 : 0, dust = dustPts as THREE.Points | null; const maxAA = o.phone ? 2 : 4;
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; const cap = o.phone ? 1.5e6 : 3.7e6; const T = TIERS[tier], full = Math.min(devicePixelRatio || 1, 2, Math.sqrt(cap / (W * H))); dpr = T.k > 1 ? Math.max(full, Math.min(full * T.k, Math.sqrt(4.6e6 / (W * H)))) : Math.min(full, Math.max(full * T.k, Math.min(1, full) * (tier > 4 ? 0.85 : 1)));
    const cw = Math.floor(W * full), ch = Math.floor(H * full); if (canvas.width !== cw || canvas.height !== ch) { renderer.setPixelRatio(full); renderer.setSize(W, H, false); } const w = Math.max(2, Math.floor(W * dpr)), h = Math.max(2, Math.floor(H * dpr)); const aa = Math.min(maxAA, T.aa); if (main.samples !== aa) { main.dispose(); main.samples = aa; } main.setSize(w, h); steady?.resize(cw, ch); const ow = steady ? cw : w, oh = steady ? ch : h; flat.setSize(ow, oh); edge.uniforms.px.value.set(1 / ow, 1 / oh); if (dust) dust.visible = !!T.dust; chain.forEach((c, i) => c.setSize(Math.max(2, ow >> (i + 1)), Math.max(2, oh >> (i + 1)))); dustU.uPx.value = dpr; fin.uniforms.asp.value = W / H; camera.aspect = W / H; crtMat.uniforms.uEye.value = reach(); crtMat.uniforms.uLow.value = low(); dirty = 2;
  }

  // ---- light switches. Each light glides to its new level; reflections are refreshed when it settles
  let stripC: [number, number, number] = [1, 0.56, 0.22]; const level = { sky: 'dusk' as Sky, lamp: 1, strip: 1, crt: 1, expo: 1, flicker: 1, quiet: 0, rain: 0 }, now = { lamp: 0, strip: 1, crt: 1, t: 1, quiet: 0, rain: 0 }; let envAge = 0;
  const cur: Look = { ...SKIES.dusk }; const cA = new THREE.Color(), cB = new THREE.Color();
  const U = skyUniforms, skyCols = [['low', U.uLow], ['mid', U.uMid], ['high', U.uHigh], ['far', U.uFar], ['near', U.uNear], ['tone', U.uTone], ['glow', U.uSun]] as const; for (const [k, u] of skyCols) u.value.set(cur[k]);
  const sunC = new THREE.Color(cur.sun), skyC = new THREE.Color(cur.sky);
  function relight(dt: number) {
    const T = SKIES[level.sky], k = o.calm ? 1 : 1 - Math.exp(-dt * 2.6), k2 = o.calm ? 1 : 1 - Math.exp(-dt * 11); let moved = 0;
    const go = (a: number, b: number, q: number) => { const v = Math.abs(a - b) < 0.0015 ? b : lerp(a, b, q); moved += Math.abs(v - a); return v; };
    for (const [key, u] of skyCols) { cA.set(T[key]); u.value.lerp(cA, k); } sunC.lerp(cA.set(T.sun), k); skyC.lerp(cB.set(T.sky), k);
    cur.sunK = go(cur.sunK, T.sunK, k); cur.skyK = go(cur.skyK, T.skyK, k); cur.lit = go(cur.lit, T.lit, k); cur.stars = go(cur.stars, T.stars, k); cur.door = go(cur.door, T.door, k); cur.expo = go(cur.expo, T.expo, k);
    now.quiet = go(now.quiet, level.quiet, k); now.rain = go(now.rain, level.rain, k); const hush = 1 - now.quiet, wet = 1 - 0.5 * now.rain; now.lamp = go(now.lamp, level.lamp, k2); now.strip = go(now.strip, level.strip, k2); now.crt = go(now.crt, level.crt, k2);
    lights.sun.copy(sunC).multiplyScalar(cur.sunK * wet * wet); lights.sky.copy(skyC).multiplyScalar(cur.skyK * (0.4 + 0.6 * wet)); U.uRain.value = now.rain; lights.lamp.setRGB(1, 0.66, 0.34).multiplyScalar(now.lamp * 0.3 * (0.28 + 0.72 * hush)); lights.strip.setRGB(stripC[0], stripC[1], stripC[2]).multiplyScalar(now.strip * 62 * (0.22 + 0.78 * hush)); lights.door.setRGB(1, 0.74, 0.5).multiplyScalar(cur.door * (0.15 + 0.85 * hush)); lights.crt.setRGB(0.42, 0.72, 1).multiplyScalar(now.crt * 6 * (0.45 + 0.55 * hush));
    U.uLit.value = cur.lit; U.uStars.value = cur.stars; dustU.uC.value.copy(lights.sun).multiplyScalar(0.5); fin.uniforms.expo.value = cur.expo * level.expo * (0.82 + 0.18 * hush); crtMat.uniforms.uOn.value = now.crt * (0.5 + 0.5 * hush);
    if (moved > 1e-4) { dirty = 2; envAge = 0; } else if (envAge === 0) envAge = 1;
  }
  function reflections() {
    squeeze.value = 0; base.uniforms.uEnvOn.value = 0; const keep = base.uniforms.uEnv.value; base.uniforms.uEnv.value = null; crtMat.uniforms.uEnv.value = null; steam.visible = false;
    cubeCam.update(renderer, scene); base.uniforms.uEnv.value = keep; crtMat.uniforms.uEnv.value = keep; base.uniforms.uEnvOn.value = 1; steam.visible = true; squeeze.value = 1;
  }

  // ---- camera
  const portrait = () => upright(W / H);
  // the starting view: at the desk, or standing in the room (seat.ts)
  let seat: Seat = 'desk'; const home = (): Pose => (seat === 'desk' ? deskView(W / H) : roomView(W / H));
  const pose = { p: new THREE.Vector3(), l: new THREE.Vector3(), fov: 43 }; const set = (q: Pose) => { pose.p.set(...q.p); pose.l.set(...q.l); pose.fov = q.fov; };
  // how close the visitor has come (zoom.ts). stand() is the view he has chosen: the starting view, or closer. Everything that flies away comes back there
  const look0 = () => { const q = home(); return [q.l[0] - q.p[0], q.l[1] - q.p[1], q.l[2] - q.p[2]] as P3; }, eyeA = new THREE.Vector3(), eyeD = new THREE.Vector3(), box3 = new THREE.Box3();
  const zoom = createZoom((a, d, far) => rays.first(a, d, far, false), () => home().p, () => [...meshes].flatMap(([id, m]) => { if (id === 'books' || !m.visible) return []; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); box3.copy(g.boundingBox!).applyMatrix4(m.matrixWorld); const s = box3.getSize(eyeD); return Math.max(s.x, s.y, s.z) < 0.62 ? [[box3.min.toArray(), box3.max.toArray()] as [P3, P3]] : []; }));
  const stand = (): Pose & { base: true } => { const q = home(), p = zoom.eye(), d = look0(); return { p, l: [p[0] + d[0], p[1] + d[1], p[2] + d[2]], fov: q.fov, base: true }; }; let atBase = true;
  let tween: { a: Pose; b: Pose; t: number; d: number; sway: number; done: () => void } | null = null; const snap = (): Pose => ({ p: pose.p.toArray() as P3, l: pose.l.toArray() as P3, fov: pose.fov });
  const fly = (b2: Pose, d = 1.4) => new Promise<void>((done) => { tween?.done(); atBase = 'base' in b2; if (!atBase && !swing.still) grow(); if (o.calm) { set(b2); dirty = 2; done(); return; } tween = { a: snap(), b: b2, t: 0, d, sway: swing.amp, done }; });
  // straight in front of the glass, as close as the window's shape allows
  const FOV = 34, tan = Math.tan((FOV * Math.PI) / 360), reach = () => Math.max(TUBE.hh / (tan * (portrait() ? 1 : 0.8)), TUBE.hw / (tan * (W / H) * (portrait() ? 1 : 0.94)));
  // a little lower than the middle of the picture, so the buttons under it can be seen
  const low = () => (portrait() ? 0 : -0.018);
  const parked = (): Pose => { const c = new THREE.Vector3(0, MON.cy + low(), MON.cz).applyMatrix4(monM), n = new THREE.Vector3(0, 0, 1).transformDirection(monM), e = c.clone().addScaledVector(n, reach()); return { p: e.toArray() as P3, l: c.toArray() as P3, fov: FOV }; };
  // where the picture will be on the page once the camera is parked in front of it, and the outline of the glass that shows inside the lip
  const screenRect = () => {
    const D0 = reach(), k = H / (2 * tan * D0), X = (x: number, z = 0) => W / 2 + (x * k * D0) / (D0 - z), dy = low(), Y = (y: number, z = 0) => H / 2 - ((y - dy) * k * D0) / (D0 - z), line: [number, number][] = [];
    for (let q = 0; q < 4; q++) for (let i = 0; i <= 18; i++) { // corner by corner: where the lip meets the glass
      const a = (q + i / 18) * (Math.PI / 2), cx = q === 0 || q === 3 ? 1 : -1, cy = q < 2 ? 1 : -1, at = (t: number) => { const L = LIP(t); return [cx * (L.w / 2 - L.r) + L.r * Math.cos(a), cy * (L.h / 2 - L.r) + L.r * Math.sin(a), L.z]; };
      let lo = 0, hi = 1; for (let n = 0; n < 14; n++) { const m = (lo + hi) / 2, [x, y, z] = at(m); if (TUBE.bulge(x, y) > z) lo = m; else hi = m; } const [x, y, z] = at(lo); line.push([X(x, z - MON.cz), Y(y, z - MON.cz)]);
    }
    return { x: X(-TUBE.hw), y: Y(TUBE.hh), w: 2 * TUBE.hw * k, h: 2 * TUBE.hh * k, r: TUBE.r * k, line };
  };
  const drift = { x: 0, y: 0, tx: 0, ty: 0, pan: 0, tpan: 0, tilt: 0, ttilt: 0 }; 
  // how much the view follows the pointer: not at all in front of the monitor, less the closer somebody is. It is never switched, it goes over with the
  // flight, or in its own time when nobody flies: a view that starts to follow in one frame jumps by the whole way
  const swing = { still: false, k: 1, amp: 1 }; const swingTo = () => (swing.still ? 0 : 1) * (1 - 0.9 * (atBase ? zoom.near : 0));
  function moveCamera(dt: number, t: number, real: number) {
    const flew = !!tween; if (tween) { swing.k = swing.still ? 0 : 1; swing.amp = lerp(tween.sway, swingTo(), ease(Math.min(1, tween.t + real / tween.d))); tween.t = Math.min(1, tween.t + real / tween.d); const k = ease(tween.t), { a, b: c } = tween; pose.p.set(lerp(a.p[0], c.p[0], k), lerp(a.p[1], c.p[1], k), lerp(a.p[2], c.p[2], k)); pose.l.set(lerp(a.l[0], c.l[0], k), lerp(a.l[1], c.l[1], k), lerp(a.l[2], c.l[2], k)); pose.fov = lerp(a.fov, c.fov, k); dirty = 2; if (tween.t >= 1) { const d = tween.done; tween = null; d(); } }
    if (!tween && atBase && zoom.step(Math.min(0.1, Math.max(0, real)), o.calm)) { set(stand()); dirty = 2; if (!zoom.to && !zoom.s) drift.tpan = drift.ttilt = 0; api.onzoom?.(); }
    const f = 1 - Math.exp(-dt * 3.2); drift.x += (drift.tx - drift.x) * f; drift.y += (drift.ty - drift.y) * f; { const q = 1 - Math.exp(-dt * 8); drift.pan += (drift.tpan - drift.pan) * q; drift.tilt += (drift.ttilt - drift.tilt) * q; }
    if (Math.abs(drift.tpan - drift.pan) + Math.abs(drift.ttilt - drift.tilt) > 5e-4) dirty = 2;
    if (o.calm) swing.amp = 0; else if (!flew) { const goal = swing.still ? 0 : 1; if (swing.k !== goal) { swing.k = goal ? Math.min(1, swing.k + real / 1.2) : Math.max(0, swing.k - real / 1.2); dirty = 2; busy = performance.now(); } swing.amp = ease(swing.k) * (1 - 0.9 * (atBase ? zoom.near : 0)); }
    const amp = swing.amp, far = Math.min(1, pose.p.distanceTo(pose.l) / 3); camera.position.copy(pose.p); camera.position.x += amp * far * (drift.x * 0.16 + Math.sin(t * 0.23) * 0.012); camera.position.y += amp * far * (-drift.y * 0.07 + Math.sin(t * 0.31) * 0.008);
    const L = pose.l.clone(); L.x += drift.pan * far; L.y += drift.tilt * far; camera.lookAt(L); if (camera.fov !== pose.fov) { camera.fov = pose.fov; } camera.updateProjectionMatrix();
    { const u = crtMat.uniforms, d = camera.position.distanceTo(glass.position), r0 = reach() * 1.12; u.uNear.value = level.crt ? 1 - THREE.MathUtils.smoothstep(d, r0, Math.max(r0 + 0.5, 1.7)) : 0; u.uExpo.value = fin.uniforms.expo.value; fin.uniforms.glow.value = 0.085 * (1 - u.uNear.value * 0.96); u.uRes.value.set(main.width, main.height);
      const g = edge.uniforms, off = mon.on && now.crt > 0.99 ? camera.position.distanceTo(eyeA.set(...parked().p)) : 9; g.pw.value = 1 - THREE.MathUtils.smoothstep(off, 0.012, 0.25);
      if (g.pw.value > 0) { camera.updateMatrixWorld(); inv.copy(glass.matrixWorld).invert(); const t = Math.tan((camera.fov * Math.PI) / 360), r = screenRect(), X = Math.round(r.x), Y = Math.round(r.y), w = Math.round(r.x + r.w) - X, hh = Math.round(r.y + r.h) - Y; g.pE.value.copy(camera.position).applyMatrix4(inv); inv.multiply(camera.matrixWorld); const e = inv.elements; g.pA.value.set(-e[8], -e[9], -e[10]); g.pB.value.set(e[0], e[1], e[2]).multiplyScalar(t * camera.aspect); g.pC.value.set(e[4], e[5], e[6]).multiplyScalar(t); g.pR.value.set((r.x - X) / w, 1 - (r.y + r.h - Y) / hh, r.w / w, r.h / hh); } }
  }

  // ---- what is under the pointer
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), rays = createRays([...meshes.values(), glass, lcd].map((m) => ({ id: m.name, pos: m.geometry.getAttribute('position').array, idx: m.geometry.index?.array ?? null, two: (m.material as THREE.Material).side === THREE.DoubleSide, m: () => m.matrixWorld.elements })));
  const sight = (x: number, y: number) => { v2.set((x / W) * 2 - 1, 1 - (y / H) * 2); ray.setFromCamera(v2, camera); return rays.first(ray.ray.origin.toArray() as P3, ray.ray.direction.toArray() as P3); };
  function pick(x: number, y: number): Pick | null {
    const h = sight(x, y); return h ? { id: h.id, book: h.id === 'books' ? books.ids[h.corner] : -1 } : { id: 'window', book: -1 };
  }
  // a phone starts with drawings of half the size, which is plenty from across the room. Once somebody comes close they are drawn again, finer
  let sharp = false, finer = 0; const sharpen = (now = false) => { if (sharp || (!now && zoom.to < 0.9)) return; sharp = true; const old = artTex; artTex = drawing(paintArt(D, 3072)); renderer.initTexture(artTex); base.uniforms.uArt.value = artTex; for (const m of tuned.values()) m.uniforms.uArt.value = artTex; old.dispose(); dirty = 2; };
  // closer to what is under this place of the window, or back out. The panes of the window are as far as anybody can go in that direction
  let grown = false; const grow = () => { if (grown) return; grown = true; void fineTexture(o.phone ? 512 : 1024).then(async (t) => {
    if (!t) return; if (o.phone && !sharp) await new Promise((r) => setTimeout(r, 900)); // a phone draws its pictures finer first
    renderer.initTexture(t); const m = share(roomMaterial(maps)), one = new THREE.Mesh(bookMesh.geometry, m); mats.pop(); m.defines.CLOSE = 1; renderer.setRenderTarget(main); const done = renderer.compileAsync(one, camera, scene); renderer.setRenderTarget(null); await done; // made beside the picture, then everything takes it over at once
    for (const x of [base, ...mats]) { x.defines.CLOSE = 1; x.needsUpdate = true; } fine.map.value = t; if (o.calm) fine.on.value = 1; dirty = 2; }); }; // the finest detail, made when somebody comes close for the first time (fine.ts)
  function closer(x: number, y: number, amount: number) {
    if (!atBase || seat === 'desk') return false; if (amount > 0) grow(); const h = amount > 0 ? sight(x, y) : null, d = ray.ray.direction, a = ray.ray.origin, pane = amount > 0 && !h && d.x < -0.05 ? (WIN.x - a.x) / d.x : 0;
    const to = h ? h.at : pane > 0 ? (a.clone().addScaledVector(d, pane).toArray() as P3) : null, fine = Math.min(1.7, Math.max(1, (H * Math.min(2, devicePixelRatio || 1)) / 1000)); if (o.phone && !sharp && renderer.capabilities.maxTextureSize >= 4096) { clearTimeout(finer); finer = window.setTimeout(() => sharpen(), 450); } const went = zoom.by(amount, to, o.phone ? 0.6 : 0.36 * Math.sqrt(fine)); if (went) dirty = 2; return went;
  }
  // where a thing is on the page, for somebody who comes closer without a pointer
  const where = (id: string) => { const m = meshes.get(id); if (!m) return null; m.geometry.boundingBox ?? m.geometry.computeBoundingBox(); const c = m.geometry.boundingBox!.getCenter(new THREE.Vector3()).applyMatrix4(m.matrixWorld).project(camera); return Math.abs(c.x) < 0.98 && Math.abs(c.y) < 0.98 && c.z < 1 ? [((c.x + 1) / 2) * W, ((1 - c.y) / 2) * H] as const : null; };
  // a drawer that is open gets a little more light than it really would, so there is something to see
  const boost = new Map<string, number>(), boosted = new Map<string, number>();
  let lit: string[] = []; const glowNow = new Map<string, number>();
  const hover = (ids: string[], book = -1) => { lit = ids; bookMat.uniforms.uPick.value = book; dirty = 2; };

  // ---- one book, taken off the shelf and turned to show its cover
  const hero = (() => {
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 1024; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = share(roomMaterial(maps)); m.uniforms.uArt.value = tx; m.uniforms.uBoost.value = 0.45; let mesh: THREE.Mesh | null = null, i = -1, next = -1, k = 0, want = 0; const from = new THREE.Vector3(), to = new THREE.Vector3(1.2, 1.5, -0.62);
    const build = (n: number) => {
      const B = books.info[n], w = D.writeups[n]; paintCover(cv.getContext('2d')!, w, B.color); tx.needsUpdate = true; mesh?.geometry.dispose(); if (mesh) scene.remove(mesh); const { t, h: hh, dp } = B, pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], mat: number[] = [], idx: number[] = [], lm: number[] = [], C = new THREE.Color(B.color), L = lmUv(b.charts.findIndex((q) => b.parts[q.part].id === 'books-light1'), 0.45, 0.35);
      const cc = [C.r, C.g, C.b]; for (const f of bookShape(t, hh, dp, { foot: true, steps: 10 })) { // stands as it does on the shelf: spine to the front (+z), cover to the right (+x)
        const a = pos.length / 3, art = f.side === 'front', c = f.side === 'page' ? [0.5, 0.44, 0.33] : f.side === 'band' ? (f.uv[0][0] % 2 ? [0.42, 0.07, 0.05] : [0.6, 0.54, 0.42]) : f.side === 'inside' ? [0.36, 0.32, 0.25] : cc, m1 = art ? [MAT.cloth, 60, 0, 0] : f.side === 'page' ? [MAT.page, 14, 0, 0] : [MAT.fabric, 26, 0, 0]; f.p.forEach((v, k) => { pos.push(...v); nor.push(...f.n[k]); uv.push(...(art || f.side === 'page' ? f.uv[k] : [f.uv[k][0] * 0.15, f.uv[k][1] * 0.2])); col.push(...c.map((x) => x * f.shade[k])); mat.push(...m1); lm.push(...L); }); idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
      }
      const g = new THREE.BufferGeometry(), F = (a: number[], n1: number) => new THREE.Float32BufferAttribute(a, n1); g.setAttribute('position', F(pos, 3)); g.setAttribute('normal', F(nor, 3)); g.setAttribute('uv', F(uv, 2)); g.setAttribute('lm', F(lm, 2)); g.setAttribute('tint', F(col, 3)); g.setAttribute('mat', new THREE.BufferAttribute(new Uint8Array(mat), 4, true)); g.setIndex(idx); mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); from.set(B.x, B.y, B.z); i = n; bookMat.uniforms.uGone.value = n;
    };
    const place = () => { if (!mesh) return; const e = ease(k), out = Math.min(1, e * 2.4), rest1 = Math.max(0, (e - 0.3) / 0.7), a = ease(rest1); mesh.position.set(lerp(from.x, to.x - books.info[i].dp / 2 + 0.0, a), lerp(from.y, to.y - 0, a), lerp(from.z + 0.17 * out, to.z, a)); mesh.rotation.set(-0.1 * a, -Math.PI / 2 * a + 0.16 * a, 0); };
    return { show(n: number) { want = 1; if (i < 0) { build(n); k = 0; } else if (i !== n) { next = n; want = 0; } }, hide() { want = 0; next = -1; }, get at() { return i; }, get busy() { return i >= 0 && k !== want; },
      step(dt: number) { if (i < 0) return false; if (k === want) { if (!want) { if (next >= 0) { const n = next; next = -1; build(n); want = 1; } else { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; } i = -1; bookMat.uniforms.uGone.value = -1; return true; } } else return false; } const d = o.calm ? 1 : dt / (want ? 0.95 : next >= 0 ? 0.38 : 0.7); k = want > k ? Math.min(1, k + d) : Math.max(0, k - d); place(); return true; } };
  })();

  // ---- small movements: wiggle, hop, squash, spin, slide
  let ballWas = false;
  const moves = new Map<string, { t: number; d: number; f: (m: THREE.Mesh, k: number, r: THREE.Vector3) => void }>();
  const act = (ids: string | string[], d: number, f: (m: THREE.Mesh, k: number, r: THREE.Vector3) => void) => { if (o.calm) d = 0.001; for (const id of [ids].flat()) if (meshes.has(id)) moves.set(id, { t: 0, d, f }); };

  // ---- getting up and sitting down. The chair is under the visitor while he sits. If something lies in its way it only turns, and does not roll
  let sat = 1; const clearRug = () => ['ball', 'paper'].every((id) => { const m = meshes.get(id)!; return !m.visible || Math.hypot(m.position.x - CHAIR.p[0], m.position.z - CHAIR.p[2]) > 0.6; });
  const chair = (up: boolean, d: number) => { const from = sat, eye = deskView(W / H).p[2], roll = clearRug() ? 0.16 : 0; act(['chair', 'bag'], d, (m, k, r) => { sat = up ? from * (1 - k) : from + (1 - from) * k; const c = chairAt(1 - sat, eye, roll); m.position.set(r.x, r.y, r.z + c.z); m.rotation.set(0, c.turn, 0); }); };
  // the small bulbs, one by one. They all share the light of the string (materials.ts), a bulb that is still off is only dark glass
  const bulbs = (() => {
    const tint = meshes.get('string')!.geometry.getAttribute('tint') as THREE.BufferAttribute, mat = meshes.get('string')!.geometry.getAttribute('mat'), all: number[] = []; for (let i = 0; i < tint.count; i++) if (mat.getX(i) * 255 > MAT.glow - 0.5 && tint.getY(i) > 0.9) all.push(i); const each = all.length / BULBS.length;
    const put = (n: number, on: boolean) => { for (let i = n * each; i < (n + 1) * each; i++) tint.setXYZ(all[i], on ? 1 : 0.06, on ? 1 : 0.05, on ? 1 : 0.035); tint.needsUpdate = true; }; let when: number[] = [], t = 0, lit = BULBS.length;
    const stop = () => { if (lit < BULBS.length) for (let n = 0; n < BULBS.length; n++) put(n, true); lit = BULBS.length; when = []; };
    return { stop, start(at: number[]) { stop(); when = at; t = 0; lit = 0; for (let n = 0; n < BULBS.length; n++) put(n, false); }, step(dt: number) { if (!when.length) return; t += dt; let on = lit; when.forEach((w, n) => { if (w <= t) { put(n, true); when[n] = Infinity; on++; } }); if (on === lit) return; lit = on; level.strip = Math.sqrt(on / BULBS.length); envAge = 0; dirty = 2; if (on === BULBS.length) when = []; } };
  })();
  // lights: whether the string comes on as it comes into the picture
  const go = (to: Seat, lights: boolean) => {
    const a = snap(); seat = to; zoom.out(); drift.tpan = drift.ttilt = 0; const b = stand(), d = to === 'room' ? FLIGHT : 2; chair(to === 'room', d * 0.94); if (lights && to === 'room' && !level.strip) { if (o.calm) { level.strip = 1; envAge = 0; } else bulbs.start(bulbTimes(a, b, W / H)); } return fly(b, d);
  };

  // ---- the crumpled paper: it follows the hand, falls, tumbles and stays where it stops (the sums are in paper.ts)
  const sheet = (() => {
    const m = meshes.get('paper')!, P = m.geometry.getAttribute('position').array, corners: V3[] = []; for (let i = 0; i < P.length; i += 3) corners.push([P[i], P[i + 1], P[i + 2]]);
    const things = [...meshes].filter(([id]) => id !== 'paper').map(([, x]) => x).concat(glass as unknown as THREE.Mesh), all: (Solid & { m: THREE.Mesh })[] = things.map((x) => { const pos = x.geometry.getAttribute('position').array, idx = x.geometry.index?.array ?? Uint32Array.from({ length: pos.length / 3 }, (_, i) => i); return { id: x.name, m: x, pos, idx, p: x.position.toArray() as V3, q: x.quaternion.toArray() as Q4, v: [0, 0, 0] as V3 }; });
    const seen = () => all.filter((x) => x.m.visible), body = createPaper(outermost(corners), seen), under = shadow(0.04, 0.13), aim3 = new THREE.Raycaster(), solid = all.map((x) => x.m), down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0), a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), q3 = new THREE.Quaternion();
    let held: { x: number; y: number; auto: boolean; d: THREE.Vector3; far: number; way: { t: number; c: V3 }[]; t: number } | null = null, bin: { p: THREE.Vector3; q: THREE.Quaternion } | null = null, over = false; const basket = meshes.get('bin')!;
    const show = () => { m.position.set(...body.s.c); m.quaternion.set(...body.s.q); aim3.set(m.position, down); aim3.far = 3; const h = aim3.intersectObjects(solid.filter((x) => x.visible), false)[0]; under.shade.visible = !!h && !bin; if (h) { b3.copy(h.face!.normal).transformDirection(h.object.matrixWorld); if (b3.y < 0) b3.negate(); under.shade.quaternion.setFromUnitVectors(up, b3); under.shade.position.copy(h.point).addScaledVector(b3, 0.0012); under.shadeU.uH.value = Math.max(0, h.distance - 0.036); } dirty = 2; };
    const keep = () => { bin = { p: m.position.clone().sub(basket.position).applyQuaternion(basket.quaternion.clone().invert()), q: basket.quaternion.clone().invert().multiply(m.quaternion) }; under.shade.visible = false; };
    const eye = () => (held!.auto ? a3.set(...home().p) : a3.copy(camera.position));
    // in the hand: on the line from the eye through the pointer, in front of whatever that line meets first. Nothing can be between it and the eye, so it never goes through anything
    function carry(dt: number) {
      const g = held!, from = eye().clone(); g.t += dt; let want = Infinity; if (g.auto) b3.set(...overBin); else { v2.set((g.x / W) * 2 - 1, 1 - (g.y / H) * 2); aim3.setFromCamera(v2, camera); aim3.far = 9; const h = aim3.intersectObjects(solid.filter((x) => x.visible), false)[0]; over = !!h && (h.object === basket || Math.hypot(h.point.x - BIN.x, h.point.z - BIN.z) < 0.15 && h.point.y < 0.4); b3.copy(from).add(aim3.ray.direction); if (over) b3.set(...overBin); }
      if (g.auto || over) want = b3.distanceTo(from); b3.sub(from).normalize(); g.d.lerp(b3, o.calm ? 1 : 1 - Math.exp(-dt * (g.auto ? 5 : 26))).normalize();
      aim3.set(from, g.d); aim3.far = 9; const h = aim3.intersectObjects(solid.filter((x) => x.visible), false)[0], end = Math.min(h ? h.distance : 2.6, 4.2); let far = Math.min(end - PAPER.r, want === Infinity ? end - PAPER.r : g.auto ? want : lerp(g.far, want, 1 - Math.exp(-dt * 16)), g.far + dt * 9); const c = (f: number): V3 => [from.x + g.d.x * f, from.y + g.d.y * f, from.z + g.d.z * f];
      for (let i = 0; i < 80 && far > 0.3 && !body.clear(c(far)); i++) far -= 0.012; g.far = far = Math.max(0.3, far); const n = c(far), was = body.s.c, v: V3 = [(n[0] - was[0]) / Math.max(dt, 1e-3), 0, (n[2] - was[2]) / Math.max(dt, 1e-3)], cap = (x: number) => Math.max(-14, Math.min(14, x * 7)); body.put(n); body.turn([cap(v[2]), 0, cap(-v[0])], dt); g.way.push({ t: g.t, c: n }); while (g.way.length > 2 && g.t - g.way[0].t > 0.09) g.way.shift();
      if (g.auto && (Math.hypot(n[0] - overBin[0], n[1] - overBin[1], n[2] - overBin[2]) < 0.012 || g.t > 2.5)) { if (g.t > 2.5) body.put([...overBin]); held = null; body.throw([0, 0, 0], [2, 1, -2]); }
    }
    const take = (x: number, y: number, auto: boolean) => { if (bin || held) return false; const from = auto ? a3.set(...home().p) : a3.copy(camera.position), d = b3.set(...body.s.c).sub(from), far = d.length(); held = { x, y, auto, d: d.normalize().clone(), far, way: [], t: 0 }; body.put(body.s.c); return true; };
    const fall = () => { if (!bin && inBin(body.s.c) && !body.s.awake) { keep(); api.onpaper?.('bin', 0); } else if (!body.s.awake) { const b0 = meshes.get('ball')!.position; paperAt(body.s.c[0], body.s.c[1], body.s.c[2], [b0.x, b0.z]); } };
    return {
      show, get held() { return !!held; }, get inBin() { return !!bin; }, get where() { return body.s; }, take: (x: number, y: number) => take(x, y, false), move(x: number, y: number) { if (held && !held.auto) { held.x = x; held.y = y; dirty = 2; } },
      let() { const g = held; if (!g || g.auto) return; held = null; const A = g.way[0], B = g.way[g.way.length - 1], t = B ? B.t - A.t : 0; let v: V3 = t > 0.02 && !over ? [(B.c[0] - A.c[0]) / t, (B.c[1] - A.c[1]) / t, (B.c[2] - A.c[2]) / t] : [0, 0, 0]; const l = Math.hypot(...v); if (l > 4.2) v = v.map((x) => x * 4.2 / l) as V3; body.throw(v, [v[2] * 12 + 1, 1.5, -v[0] * 12 - 1]); dirty = 2; },
      toBin() { if (!take(0, 0, true)) return false; if (o.calm) { held = null; body.put([...overBin]); body.throw([0, 0, 0], [1, 0, 1]); } return true; }, hop() { if (!held && !bin) body.throw([(Math.random() - 0.5) * 0.3, 1.25, (Math.random() - 0.5) * 0.3], [Math.random() * 12 - 6, 2, Math.random() * 12 - 6]); },
      saved(): number[] { return bin ? [...bin.p.toArray(), ...bin.q.toArray()] : []; }, restore(a: number[]) { if (a.length !== 7 || a.some((x) => !Number.isFinite(x)) || Math.hypot(a[0], a[2]) > 0.2 || Math.abs(a[1]) > 0.5) return; bin = { p: new THREE.Vector3(a[0], a[1], a[2]), q: new THREE.Quaternion(a[3], a[4], a[5], a[6]).normalize() }; paperAt(0, 1, 0, [0, 0]); this.follow(); },
      follow() { if (!bin) return; m.position.copy(bin.p).applyQuaternion(basket.quaternion).add(basket.position); m.quaternion.copy(q3.copy(basket.quaternion).multiply(bin.q)); under.shade.visible = false; dirty = 2; },
      step(dt: number) {
        for (const x of all) { const p = x.m.position, v = x.v!; if (p.x !== x.p[0] || p.y !== x.p[1] || p.z !== x.p[2] || x.m.quaternion.x !== x.q[0] || x.m.quaternion.y !== x.q[1] || x.m.quaternion.z !== x.q[2] || x.m.quaternion.w !== x.q[3]) { const k = dt > 1e-3 ? 1 / dt : 0, lim = (d: number) => Math.max(-3, Math.min(3, d * k)); v[0] = lim(p.x - x.p[0]); v[1] = lim(p.y - x.p[1]); v[2] = lim(p.z - x.p[2]); const lies = !bin && !held && !body.s.awake, near = lies && body.touched(x.id); x.p = p.toArray() as V3; x.q = x.m.quaternion.toArray() as Q4; if (near || (lies && body.touched(x.id))) body.wake(); if (x.m === basket) this.follow(); } else if (v[0] || v[1] || v[2]) v[0] = v[1] = v[2] = 0; }
        if (held) { carry(dt); show(); return; } if (!body.s.awake) return; let hard = 0; if (o.calm) { for (let i = 0; i < 1500 && body.s.awake; i++) body.step(1 / 60); body.s.awake = false; } else hard = body.step(dt); show(); if (hard > 0.5) api.onpaper?.('hit', hard); if (!body.s.awake) fall();
      },
    };
  })();

  // ---- the player: the needle jumps up fast and falls back slowly, the speakers push out with the beat. At rest both lie still
  const RAD = 0.62, out = [Math.sin(RAD), Math.cos(RAD)], side = [Math.cos(RAD), -Math.sin(RAD)]; let needle = 0, push = 0, wasLoud = false;
  function listen(lv: number, dt: number) {
    if (o.calm || (!lv && needle < 0.002 && push < 0.002 && !wasLoud)) return; needle += (lv - needle) * (1 - Math.exp(-dt * (lv > needle ? 22 : 6))); push += (Math.max(0, lv - 0.3) * 1.5 - push) * (1 - Math.exp(-dt * 34)); wasLoud = lv > 0 || needle > 0.002; if (!wasLoud) needle = push = 0;
    const n = meshes.get('needle'), r = rest.get('needle'); if (n && r && !moves.has('needle')) { const d = Math.min(1, needle) * 0.07; n.position.set(r.x + side[0] * d, r.y, r.z + side[1] * d); }
    for (const id of ['cone0', 'cone1']) { const m = meshes.get(id), q = rest.get(id); if (m && q && !moves.has(id)) { m.position.set(q.x + out[0] * push * 0.0028, q.y, q.z + out[1] * push * 0.0028); m.scale.setScalar(1 + push * 0.045); } }
    dirty = 2;
  }

  // ---- the torch: a light in the visitor's hand that points where the mouse (or finger) points
  const beam = { on: 0, k: 0, x: 0, y: 0, tx: 0, ty: 0, weak: false }, beamV = new THREE.Vector3();
  function shine(dt: number, t: number) {
    const u = base.uniforms; if (!beam.on && !beam.k) return; beam.k = o.calm ? beam.on : lerp(beam.k, beam.on, 1 - Math.exp(-dt * 16)); if (!beam.on && beam.k < 0.01) beam.k = 0; const f = o.calm ? 1 : 1 - Math.exp(-dt * 11); beam.x = lerp(beam.x, beam.tx, f); beam.y = lerp(beam.y, beam.ty, f);
    camera.updateMatrixWorld(); u.uTp.value.set(0.16, -0.14, 0.05).applyMatrix4(camera.matrixWorld); beamV.set(beam.x, -beam.y, 0.5).unproject(camera).sub(camera.position).normalize().multiplyScalar(2.6).add(camera.position); u.uTd.value.copy(beamV.sub(u.uTp.value).normalize());
    const flick = beam.weak && !o.calm ? (Math.sin(t * 31) * Math.sin(t * 7.1) * Math.sin(t * 2.3) > 0.42 ? 0.25 : 0.92 + 0.08 * Math.sin(t * 19)) : 1; u.uTk.value = beam.k * (beam.weak ? 13 : 46) * flick; dirty = 2;
  }

  // ---- loop
  let dirty = 2, running = true, last = performance.now(), boot = 0, drawn = 0, busy = 0; let level01 = () => 0; const stats = { ms: 0, calls: 0, tris: 0 };
  function render() {
    dirty = Math.max(0, dirty - 1); renderer.setRenderTarget(main); renderer.info.reset(); steady?.lean(camera, main.width, main.height); renderer.render(scene, camera); stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles;
    const steps = chain.slice(0, TIERS[tier].bloom); const pic = steady ? steady.done(camera, main.texture, moves.size > 0 || sheet.held || sheet.where.awake || hero.busy) : main.texture; let src = pic, sw2 = flat.width, sh2 = flat.height; steps.forEach((c, i) => { down.uniforms.t.value = src; down.uniforms.px.value.set(1 / sw2, 1 / sh2); down.uniforms.first.value = i ? 0 : 1; blit(down, c); src = c.texture; sw2 = c.width; sh2 = c.height; });
    for (let i = steps.length - 1; i > 0; i--) { upm.uniforms.t.value = chain[i].texture; upm.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height); blit(upm, chain[i - 1], false); }
    fin.uniforms.t.value = pic; fin.uniforms.g.value = chain[0].texture; blit(fin, flat); blit(edge, null);
  }
  renderer.info.autoReset = false;

  // ---- keeping it smooth. Only the usual frame counts: hitches, loading and coming back to the tab are left out, two slow spells in a row are
  // needed to give anything up, and it is taken back when things calm down. A step that was too much is not tried again for a while, so nothing flips
  const gov = { from: 0, times: [] as number[], bad: 0, good: 0, wait: 4, up: -1e9, before: 0, first: 0, lock: 0 };
  const top = tier; const calmSpell = (ms: number) => { gov.from = performance.now() + ms; gov.times.length = 0; };
  function govern(ts: number, raw: number) {
    if (o.calm || document.hidden || tween || ts < gov.from) { if (document.hidden) calmSpell(1500); return; } if (raw > 1) { calmSpell(1200); return; } gov.times.push(raw * 1000); let sum = 0; for (const t of gov.times) sum += t; if (sum < 2000 || gov.times.length < 7) return;
    const usual = gov.times.sort((a, b) => a - b)[gov.times.length >> 1]; gov.times.length = 0; const go = (n: number) => { tier = n; gov.bad = gov.good = 0; resize(); calmSpell(500); };
    if (usual > 150 && !o.force) { o.calm = true; go(1); return; } // drawn by the processor: a sharp picture that only moves when something happens
    if (usual > 27) { gov.good = 0; if (ts < gov.lock) return; if (++gov.bad < 2 && usual < 90) return;
      if (ts - gov.up < 12000) gov.wait = Math.min(45, gov.wait * 3); if (tier <= top) gov.first = usual;
      if (tier < TIERS.length - 1) go(usual > 60 ? Math.min(TIERS.length - 1, tier + 2) : tier + 1);
      else if (usual > gov.first * 0.85 && usual < 60) { gov.lock = ts + 600000; go(1); } // giving things up did not help: the screen itself is slow (battery saver, a 30 Hz display), so keep the good picture
      else if (usual > 70 && !o.force) { o.calm = true; go(1); }
    } else { gov.bad = 0; gov.good += usual < 22 ? 1 : 0.34; if (tier > top && gov.good >= gov.wait) { gov.up = ts; go(tier - 1); } }
  }
  // What cannot be seen from the desk is drawn along all the same during the first pictures, a few things in each. So it is on the graphics card before
  // anybody flies into the room, and the loading screen does not have to wait for it
  const unseen: THREE.Object3D[] = []; let along: THREE.Object3D[] = []; const prepareRest = () => { for (const x of along) x.frustumCulled = true; along = unseen.splice(0, 3); for (const x of along) x.frustumCulled = false; if (along.length) dirty = 2; };
  function tick(ts: number) {
    if (!running) return; requestAnimationFrame(tick); const raw = (ts - last) / 1000; last = ts; const dt = Math.min(0.05, Math.max(0, raw)), t = ts / 1000; govern(ts, raw);
    relight(dt); moveCamera(dt, t, Math.min(0.4, Math.max(0, raw))); shine(dt, t);
    // the picture on the monitor: rarely when it is small, every frame on the way to it, not at all when it cannot be seen
    if (mon.on && now.crt > 0.02 && tier < TIERS.length - 1 + (mon.last < 0 ? 1 : 0)) { camera.updateMatrixWorld(); frust.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); ballS.center.copy(glass.position); ballS.radius = TUBE.hw * 1.3; if (tween || frust.intersectsSphere(ballS)) { const wide = (H * Math.min(2, devicePixelRatio || 1) * TUBE.hw) / (Math.tan((camera.fov * Math.PI) / 360) * camera.position.distanceTo(glass.position)); if (mon.step(ts, wide, monFull, !!tween)) dirty = 2; } }
    for (const id of meshes.keys()) { const want = lit.includes(id) ? 1 : 0, g = glowNow.get(id) ?? 0; if (g !== want) { const n = Math.abs(g - want) < 0.02 ? want : lerp(g, want, 1 - Math.exp(-dt * 14)); glowNow.set(id, n); tune(id, 'uHover', n); dirty = 2; } }
    for (const [id, want] of boost) { const v = boosted.get(id) ?? 0; if (v === want) continue; const n = Math.abs(v - want) < 0.01 || o.calm ? want : lerp(v, want, 1 - Math.exp(-dt * 5)); boosted.set(id, n); tune(id, 'uBoost', n); dirty = 2; }
    if (hero.step(dt)) dirty = 2; bulbs.step(dt); if (fine.map.value && fine.on.value < 1) { fine.on.value = Math.min(1, fine.on.value + dt * 2.5); dirty = 2; }
    for (const [id, a] of moves) { a.t = Math.min(1, a.t + dt / a.d); a.f(meshes.get(id)!, a.t, rest.get(id)!); dirty = 2; if (a.t >= 1) moves.delete(id); } if (moves.has('ball') || ballWas) { follow(); ballWas = moves.has('ball'); } sheet.step(dt);
    if (!o.calm) { dirty = 2; skyUniforms.uTime.value = dustU.uTime.value = crtMat.uniforms.uTime.value = edge.uniforms.time.value = t % 1000; breathe(dt, t); const kt = t * 0.35; kite.position.set(-7.6, 2.55 + Math.sin(kt) * 0.16 + Math.sin(kt * 2.7) * 0.05, -5.7 + Math.sin(kt * 0.7) * 0.5); kite.rotation.z = Math.sin(kt * 2.1) * 0.35; } else kite.position.set(-7.6, 2.55, -5.7);
    steam.rotation.y = Math.atan2(camera.position.x - steam.position.x, camera.position.z - steam.position.z); kite.visible = level.sky !== 'night' && !level.rain && base.uniforms.uMode.value < 2;
    for (const l of leds) (l.m.material as THREE.MeshBasicMaterial).color.copy(l.c).multiplyScalar(o.calm ? 1.5 : l.f(t)); const lv = level01(); listen(lv, dt); (dial.material as THREE.MeshBasicMaterial).color.setRGB(1, 0.5, 0.2).multiplyScalar(lv > 0 ? 0.35 + lv * 0.8 : 0);
    if (envAge === 1) { reflections(); envAge = 2; dirty = 2; }
    // on a slow card, half the frames are enough while the visitor is only looking
    if (tween || moves.size || sheet.held || sheet.where.awake || Math.abs(drift.tx - drift.x) + Math.abs(drift.ty - drift.y) > 0.02 || Math.abs(drift.tpan - drift.pan) + Math.abs(drift.ttilt - drift.tilt) > 1e-3) busy = ts; const idle = ts - busy > 700 ? TIERS[tier].idle || 60 : 0; // (a screen with 120 or more pictures a second gets about 60 of them)
    // (when nothing moves any more, a few more pictures until the edges are done)
    if ((dirty > 0 || settle > 0) && !document.hidden && !(idle && ts - drawn < 1000 / idle - 4)) { drawn = ts; settle = !steady ? 0 : dirty > 0 ? 16 : settle - 1; if (unseen.length || along.length) prepareRest(); render(); stats.ms = lerp(stats.ms || raw * 1000, raw * 1000, 0.1); }
    boot = 1;
  }
  ready.push(renderer.compileAsync(scene, camera)); await Promise.all(ready); did(0.05); await pause();
  sheet.show(); resize();
  // where the visitor starts. Called again before begin() for somebody who starts in the room
  const place = (at: Seat) => { seat = at; zoom.out(); sat = at === 'desk' ? 1 : 0; for (const id of ['chair', 'bag']) { const m = meshes.get(id)!, r = rest.get(id)!, c = chairAt(1 - sat, home().p[2]); m.position.set(r.x, r.y, r.z + c.z); m.rotation.set(0, c.turn, 0); } bulbs.stop(); level.strip = at === 'room' ? 1 : 0; set(o.calm ? home() : before(at, home())); relight(10); now.lamp = 0; steady?.cut(); dirty = 2; };
  place('desk');
  addEventListener('resize', () => { resize(); zoom.again(); if (seat === 'desk' && sat === 1 && !moves.has('chair')) chair(false, 0.001); api.onresize?.(); });
  const api = {
    begin() { last = performance.now(); calmSpell(2500); requestAnimationFrame(tick); const more = () => { if (rays.more()) later(more); }, later = (f: () => void) => { if (typeof requestIdleCallback === 'function') requestIdleCallback(f); else setTimeout(f, 50); }; later(more); return fly(stand(), 2.6); },
    get tier() { return tier; }, get size() { return `${main.width}x${main.height}`; }, get fx() { return { steady, edge, squeeze, fin, resize, main, set(n: number) { tier = n; resize(); } }; }, get calm() { return o.calm; }, fly, home, stand, place, go, get seat() { return seat; }, closer, where, finer() { if (o.phone && renderer.capabilities.maxTextureSize >= 4096) sharpen(true); }, get near() { return atBase ? zoom.near : 0; }, get atBase() { return atBase; }, parked, screenRect, portrait, pick, hover, act, resize, meshes, stats, screenDirty() { scrTex.needsUpdate = true; dirty = 2; }, clockDirty() { lcdTex.needsUpdate = true; dirty = 2; },
    showBook: hero.show, hideBook: hero.hide, get bookShown() { return hero.at; }, light(ids: string[], v: number) { for (const id of ids) if (meshes.has(id)) boost.set(id, v); dirty = 2; },
    setRain(on: boolean) { level.rain = on ? 1 : 0; envAge = 0; }, get rain() { return level.rain > 0; }, setQuiet(on: boolean) { level.quiet = on ? 1 : 0; envAge = 0; }, get quiet() { return level.quiet > 0; },
    // the 3D glasses: 0 the room, 1 only its light, 2 only its lines
    see(m: 0 | 1 | 2) { base.uniforms.uMode.value = m; for (const x of mats) x.wireframe = m === 2; base.wireframe = m === 2; outside.visible = kite.visible = m !== 2; envAge = 0; dirty = 2; }, get seeing() { return base.uniforms.uMode.value as number; },
    setSky(s: Sky) { level.sky = s; envAge = 0; }, get sky() { return level.sky; }, setLamp(on: boolean) { level.lamp = on ? 1 : 0; envAge = 0; }, get lamp() { return level.lamp > 0; }, setStrip(on: boolean) { bulbs.stop(); level.strip = on ? 1 : 0; envAge = 0; }, get strip() { return level.strip > 0; }, stripTint(c: [number, number, number]) { stripC = c; relight(0); envAge = 0; dirty = 2; }, setCrt(k: number) { level.crt = k; },
    point(x: number, y: number) { drift.tx = x; drift.ty = y; beam.tx = x; beam.ty = y; if (beam.on) dirty = 2; }, aimTorch(x: number, y: number) { beam.tx = x; beam.ty = y; dirty = 2; }, torch(on: boolean, weak = false) { beam.on = on ? 1 : 0; beam.weak = weak; dirty = 2; }, get torchOn() { return beam.on > 0; }, pan(dx: number, dy = 0) { drift.tpan = Math.max(-0.95, Math.min(2.3, drift.tpan + dx)); drift.ttilt = Math.max(-1.7, Math.min(0.5, drift.ttilt + dy)); }, get panned(): [number, number] { return [drift.tpan, drift.ttilt]; }, panTo(p: [number, number]) { [drift.tpan, drift.ttilt] = p; }, monitor: { get on() { return mon.on; }, get last() { return mon.last; }, async set(p: Picture, front: HTMLCanvasElement, back: HTMLCanvasElement | null) { const first = !mon.on; if (!(await mon.set(p, front, back, first ? o.screen : null, async () => { await pause(); }))) return; monFull = [front.width, Math.abs(p.H - p.W * 0.75) < 2.5 ? front.height : Math.round(front.width * 0.75)]; edge.uniforms.pic.value = mon.rt.texture; crtMat.uniforms.uMap.value = mon.rt.texture; crtMat.uniforms.uRaw.value = 1; mon.touch(); mon.step(performance.now(), 9999, monFull, true); dirty = 2; }, off() { mon.off(); edge.uniforms.pw.value = 0; crtMat.uniforms.uMap.value = scrTex; crtMat.uniforms.uRaw.value = 0; dirty = 2; } }, paper: sheet, onpaper: null as null | ((what: 'bin' | 'hit', v: number) => void), unpan() { drift.tpan = drift.ttilt = 0; }, still(on: boolean, atOnce = false) { swing.still = on; if (atOnce) swing.k = on ? 0 : 1; dirty = 2; },
    pause() { running = false; }, resume() { if (running) return; running = true; last = performance.now(); dirty = 2; calmSpell(800); requestAnimationFrame(tick); }, set level01(f: () => number) { level01 = f; }, onresize: null as null | (() => void), onzoom: null as null | (() => void), snapTo(q: Pose) { tween = null; atBase = 'base' in q; set(q); dirty = 2; },
  };
  // the first pictures cost the most. They are drawn while the loading screen is still up, so it opens onto a room that already moves
  moveCamera(0, 0, 0); relight(0); reflections(); envAge = 2; await pause(); render(); dirty = 2; scene.traverse((x) => { if (x.frustumCulled && (x as THREE.Mesh).isMesh) unseen.push(x); }); await pause(); o.onProgress(1);
  void boot; return api;
}
export type Engine = Awaited<ReturnType<typeof createEngine>>;
