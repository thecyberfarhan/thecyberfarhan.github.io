// The /ai/ rig in real 3D: five slabs, one per layer, that come apart when they scroll in, turn slowly on their
// own and can be dragged around. Tokens rise up the spine; a pulse drops to whichever layer is picked. Loaded
// only on desktops with WebGL (the SVG rig stays as the fallback, and Rig.astro decides), and it talks to the
// HTML tab list through two events on the rig element: 'rig:layer' in (show this layer), 'rig:pick' out.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { gsap } from 'gsap';

const GAP = 1.2;          // space between slabs once they come apart
const W = 4.2, D = 2.8, H = 0.26;

export function mount(root: HTMLElement) {
  const art = root.querySelector<HTMLElement>('.rig-art')!;
  const names = [...root.querySelectorAll<HTMLElement>('.layers b')].map((b) => b.textContent ?? '');
  const n = names.length;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const labels = new CSS2DRenderer();
  const stage = document.createElement('div');
  stage.className = 'rig3d';
  stage.append(renderer.domElement, labels.domElement);
  art.append(stage);
  art.classList.add('is-3d');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  // far enough back that the whole exploded stack, labels included, sits inside the frame
  camera.position.set(13.5, 10.2, 13.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minPolarAngle = 0.55;
  controls.maxPolarAngle = 1.2;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.55;
  controls.target.set(0, -0.25, 0);

  scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(6, 12, 8);
  scene.add(sun);

  // colours come from the page's theme tokens, so light and dark both look like the rest of the site
  const tok = (name: string) => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888');
  const read = () => ({ card: tok('--card'), edge: tok('--rule-strong'), accent: tok('--accent') });
  let C = read();

  type Slab = { group: THREE.Group; mat: THREE.MeshStandardMaterial; edges: THREE.LineBasicMaterial; die: THREE.LineDashedMaterial; label: HTMLDivElement; y: number };
  const slabs: Slab[] = [];
  const top = ((n - 1) / 2) * GAP;
  for (let i = 0; i < n; i++) {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(W, H, D);
    const mat = new THREE.MeshStandardMaterial({ color: C.card, roughness: 0.62, metalness: 0.08, emissive: C.accent, emissiveIntensity: 0 });
    const box = new THREE.Mesh(geo, mat);
    box.userData.i = i;
    const edges = new THREE.LineBasicMaterial({ color: C.edge, transparent: true, opacity: 0.9 });
    group.add(box, new THREE.LineSegments(new THREE.EdgesGeometry(geo), edges));
    // a dashed "die" on the top face, like the SVG version
    const die = new THREE.LineDashedMaterial({ color: C.edge, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0.8 });
    const dieLines = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(W * 0.62, D * 0.6)), die);
    dieLines.computeLineDistances();
    dieLines.rotation.x = -Math.PI / 2;
    dieLines.position.y = H / 2 + 0.002;
    group.add(dieLines);
    // the layer's name floats at the slab's front corner
    const label = document.createElement('div');
    label.className = 'rig3d-label';
    label.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span>${names[i]}`;
    const obj = new CSS2DObject(label);
    obj.position.set(W / 2 + 0.25, 0, D / 2 + 0.1);
    group.add(obj);
    const y = top - i * GAP;
    group.position.y = y * 0.22;   // start stacked close; comes apart on first view
    scene.add(group);
    slabs.push({ group, mat, edges, die, label, y });
  }

  // the spine, the rising tokens and the request pulse
  const spineMat = new THREE.LineDashedMaterial({ color: C.edge, dashSize: 0.08, gapSize: 0.14 });
  const spine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, top + 1.2, 0), new THREE.Vector3(0, -top - 0.4, 0)]), spineMat);
  spine.computeLineDistances();
  scene.add(spine);
  const tokMat = new THREE.MeshBasicMaterial({ color: C.accent });
  const tokens = Array.from({ length: 7 }, (_, k) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), tokMat);
    m.userData.off = k / 7;
    scene.add(m);
    return m;
  });
  const pulseMat = new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, opacity: 0 });
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 16), pulseMat);
  scene.add(pulse);

  let active = 0, hover = -1;
  const paint = () => {
    slabs.forEach((s, i) => {
      const on = i === active;
      s.mat.color.copy(C.card);
      s.mat.emissive.copy(C.accent);
      s.edges.color.copy(on ? C.accent : C.edge);
      s.die.color.copy(on ? C.accent : C.edge);
      gsap.to(s.mat, { emissiveIntensity: on ? 0.32 : i === hover ? 0.12 : 0, duration: 0.35 });
      s.label.classList.toggle('on', on);
    });
  };
  const show = (i: number) => {
    active = i;
    paint();
    slabs.forEach((s, k) => gsap.to(s.group.position, { y: s.y + (k === i ? 0.18 : 0), duration: 0.5, ease: 'power2.out' }));
    // a request drops down the spine to the picked layer
    gsap.killTweensOf([pulse.position, pulseMat]);
    pulse.position.set(0, top + 1.2, 0);
    gsap.timeline()
      .to(pulseMat, { opacity: 1, duration: 0.12 })
      .to(pulse.position, { y: slabs[i].y + H, duration: 0.6, ease: 'power2.in' }, 0)
      .to(pulseMat, { opacity: 0, duration: 0.2 });
  };
  root.addEventListener('rig:layer', (e) => show((e as CustomEvent<number>).detail));

  // pointing at a slab lights it; a click picks it, and the HTML tabs follow
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const boxes = slabs.map((s) => s.group.children[0]);
  const at = (ev: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(boxes)[0];
    return hit ? (hit.object.userData.i as number) : -1;
  };
  let downAt = 0;
  renderer.domElement.addEventListener('pointermove', (ev) => {
    const h = at(ev);
    if (h !== hover) { hover = h; paint(); }
    renderer.domElement.style.cursor = h >= 0 ? 'pointer' : 'grab';
  });
  renderer.domElement.addEventListener('pointerdown', () => { downAt = performance.now(); });
  renderer.domElement.addEventListener('pointerup', (ev) => {
    // a short press is a click; a longer one was a drag to turn the rig
    if (performance.now() - downAt > 250) return;
    const h = at(ev);
    if (h >= 0) root.dispatchEvent(new CustomEvent('rig:pick', { detail: h }));
  });
  renderer.domElement.addEventListener('pointerleave', () => { hover = -1; paint(); });

  // size to the box the SVG used to fill
  const size = () => {
    const w = art.clientWidth, h = art.clientHeight;
    renderer.setSize(w, h, false);
    labels.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(art);
  size();

  // only draw while on screen
  let raf = 0, seen = false;
  const clock = new THREE.Clock();
  const frame = () => {
    raf = requestAnimationFrame(frame);
    const t = clock.getElapsedTime();
    tokens.forEach((m) => {
      const p = (t * 0.22 + m.userData.off) % 1;
      m.position.set(0, -top - 0.4 + p * (2 * top + 1.6), 0);
      m.visible = p > 0.03 && p < 0.97;
    });
    controls.update();
    renderer.render(scene, camera);
    labels.render(scene, camera);
  };
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (!e.isIntersecting) return;
    clock.start();
    frame();
    if (!seen) {
      seen = true;
      slabs.forEach((s, i) => gsap.to(s.group.position, { y: s.y + (i === active ? 0.18 : 0), duration: 1.3, delay: (n - 1 - i) * 0.09, ease: 'expo.out' }));
    }
  }, { threshold: 0.2 }).observe(art);

  // theme switch: re-read the tokens and repaint
  addEventListener('fh:theme', () => {
    C = read();
    spineMat.color.copy(C.edge);
    tokMat.color.copy(C.accent);
    pulseMat.color.copy(C.accent);
    paint();
  });
  paint();
}
