// The shared look for the site's 3D scenes: lit hardware on a dark stage. A dark stage in both themes so light
// can actually read (bloom only picks up what glows: LEDs, paths, packets), rounded graphite parts with real
// detail on them, a grid floor that fades out, and labels as plain HTML. Only drawn while it is on screen.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import '../styles/stage3d.css';

export { THREE, CSS2DObject };

export const BG = '#0b0f15';
// signal colours, a touch brighter than the page's own so they hold up under bloom
export const COL = {
  red: new THREE.Color('#ff4b42'),
  amber: new THREE.Color('#f5a23a'),
  green: new THREE.Color('#36d98a'),
  ice: new THREE.Color('#8fb3d9'),
  idle: new THREE.Color('#5d7186'),
};

// a colour pushed past 1 so bloom catches it
export const glow = (c: THREE.Color, k = 2.4) => c.clone().multiplyScalar(k);

export type Frame = (t: number, dt: number) => void;

export function createStage(host: HTMLElement, o: { fov?: number; bloom?: [number, number, number]; className?: string } = {}) {
  const el = document.createElement('div');
  el.className = `stage3d ${o.className ?? ''}`;
  host.append(el);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(BG, 1);
  // neutral tone mapping keeps reds red; ACES washes bright signal colours out to peach
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  const labels = new CSS2DRenderer();
  labels.domElement.className = 'stage3d-labels';
  el.append(renderer.domElement, labels.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(BG, 30, 70);
  // soft studio reflections, so the graphite reads as a material and not a flat fill
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight('#9fb8d6', '#0b0f15', 0.5));
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(8, 14, 10);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7aa2d6', 0.9);
  rim.position.set(-10, 6, -8);
  scene.add(rim);

  const camera = new THREE.PerspectiveCamera(o.fov ?? 30, 1, 0.1, 200);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const [strength, radius, threshold] = o.bloom ?? [0.85, 0.55, 0.82];
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), strength, radius, threshold);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.resolution.set(w / 2, h / 2);
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(host);
  size();

  const frames: Frame[] = [];
  const clock = new THREE.Clock(false);
  let raf = 0, last = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const t = clock.getElapsedTime();
    const dt = Math.min(0.05, t - last);
    last = t;
    for (const f of frames) f(t, dt);
    composer.render();
    labels.render(scene, camera);
  };
  // only draw while on screen. An IntersectionObserver plus a direct check on scroll, since an observer alone
  // can miss its first change if the scene mounts mid-scroll
  let onScreen = false;
  const setOn = (v: boolean) => {
    if (v === onScreen) return;
    onScreen = v;
    cancelAnimationFrame(raf);
    if (v) { clock.start(); last = 0; loop(); } else clock.stop();
  };
  const check = () => { const r = host.getBoundingClientRect(); setOn(r.bottom > 0 && r.top < innerHeight && r.width > 0); };
  // the observer only says something may have changed; the measurement decides
  new IntersectionObserver(() => check(), { threshold: [0, 0.01] }).observe(host);
  let queued = false;
  addEventListener('scroll', () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; check(); }); }, { passive: true });
  check();

  // the pointer, -1..1 across the stage, eased; scenes use it for a little parallax
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  host.addEventListener('pointermove', (e) => {
    const r = host.getBoundingClientRect();
    ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  host.addEventListener('pointerleave', () => { ptr.tx = 0; ptr.ty = 0; });
  frames.push((_, dt) => { ptr.x += (ptr.tx - ptr.x) * Math.min(1, dt * 3); ptr.y += (ptr.ty - ptr.y) * Math.min(1, dt * 3); });

  return { el, renderer, scene, camera, labels, frames, ptr, isOnScreen: () => onScreen };
}

// ---------- materials ----------
export const mats = {
  graphite: () => new THREE.MeshPhysicalMaterial({ color: '#1b232e', metalness: 0.55, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.28 }),
  plinth: () => new THREE.MeshPhysicalMaterial({ color: '#121821', metalness: 0.35, roughness: 0.55, clearcoat: 0.4, clearcoatRoughness: 0.4 }),
  slot: () => new THREE.MeshStandardMaterial({ color: '#06090d', roughness: 0.9 }),
  light: (c: THREE.Color, k = 2.4) => new THREE.MeshBasicMaterial({ color: glow(c, k), toneMapped: true }),
  edge: (c: THREE.Color, opacity = 0.5) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity }),
  glass: (c = '#8fb3d9', opacity = 0.07) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.08, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1 }),
};

export const rbox = (w: number, h: number, d: number, r: number, m: THREE.Material) =>
  new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)), m);

// a soft round pool of light on the floor, for under anything that glows
let poolTex: THREE.Texture | undefined;
export function lightPool(size: number, c: THREE.Color) {
  if (!poolTex) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const g = cv.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    poolTex = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.MeshBasicMaterial({ map: poolTex, color: c, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// a grid floor drawn in the shader: fine cells, a bolder line every five, fading out from the middle
export function gridFloor(size = 80, cell = 1, fade = 22) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uColor: { value: new THREE.Color('#6f87a3') }, uCell: { value: cell }, uFade: { value: fade } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform vec3 uColor; uniform float uCell; uniform float uFade; varying vec3 vW;
      float grid(vec2 p, float s) { vec2 q = p / s; vec2 c = abs(fract(q - 0.5) - 0.5) / fwidth(q); return 1.0 - min(min(c.x, c.y), 1.0); }
      void main() {
        // fine lines fade out where cells get smaller than a few pixels, so the far floor never turns to mush
        vec2 q = vW.xz / uCell; float lod = clamp(1.0 - max(fwidth(q).x, fwidth(q).y) * 3.0, 0.0, 1.0);
        float l = grid(vW.xz, uCell) * 0.16 * lod + grid(vW.xz, uCell * 5.0) * 0.4;
        float f = 1.0 - smoothstep(uFade * 0.3, uFade, length(vW.xz));
        gl_FragColor = vec4(uColor, l * f * 0.38);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

// an arc between two points, lifted in the middle, as a tube that can be drawn in and out
export type Arc = { mesh: THREE.Mesh; curve: THREE.QuadraticBezierCurve3; mat: THREE.MeshBasicMaterial; s: { a: number; b: number }; total: number; per: number; sync: () => void };
export function arc(from: THREE.Vector3, to: THREE.Vector3, lift: number, radius: number, c: THREE.Color, k = 2.6): Arc {
  const mid = from.clone().lerp(to, 0.5);
  mid.y += lift;
  const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
  const SEG = 80, RAD = 8;
  const geo = new THREE.TubeGeometry(curve, SEG, radius, RAD, false);
  const mat = new THREE.MeshBasicMaterial({ color: glow(c, k), transparent: true, opacity: 1 });
  const mesh = new THREE.Mesh(geo, mat);
  const per = RAD * 6, total = geo.index!.count;
  const s = { a: 0, b: 0 };
  const sync = () => {
    const a = Math.floor(s.a * SEG) * per, b = Math.floor(s.b * SEG) * per;
    geo.setDrawRange(a, Math.max(0, b - a));
    mesh.visible = b > a;
  };
  sync();
  return { mesh, curve, mat, s, total, per, sync };
}

export function label(html: string, cls: string) {
  const d = document.createElement('div');
  d.className = `s3-label ${cls}`;
  d.innerHTML = html;
  return { el: d, obj: new CSS2DObject(d) };
}
