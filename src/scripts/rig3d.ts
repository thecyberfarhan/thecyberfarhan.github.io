// The /ai/ rig in 3D: five boards, one per layer a request passes through, each carrying what actually lives
// on that layer. Agents are the six harness screens, automation is the n8n WordPress chain with a packet running
// through it, runtimes are the three servers with live activity bars, weights are every model in the folder as a
// cartridge (daily drivers lit), and the machine is the RX 6800 beside 32 GB of RAM. A glass spine on the side
// carries requests down and tokens back up. Loaded only on desktops with WebGL (Rig.astro decides; the SVG stays
// as the fallback) and talks to the HTML tabs through 'rig:layer' (in) and 'rig:pick' (out).
import { gsap } from 'gsap';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { THREE, createStage, mats, rbox, lightPool, gridFloor, arc, label, COL } from './stage3d';
import { RIG, HARNESSES, FLOWS, MODELS } from '../data/ai';

const W = 5.4, D = 3.6, BH = 0.22;       // board size
const GAP = 2.45;                         // space between boards once they come apart
const SPINE = new THREE.Vector3(-W / 2 - 0.55, 0, -D / 2 + 0.3);

// text drawn onto a canvas, for screens and printed labels
const MONO = () => getComputedStyle(document.documentElement).getPropertyValue('--mono').trim() || 'monospace';
function textTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const printed = (text: string, color = '#9fb8d6', size = 46, w = 512, h = 96) =>
  textTex(w, h, (g) => { g.fillStyle = color; g.font = `600 ${size}px ${MONO()}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2); });

export function mount(root: HTMLElement) {
  const art = root.querySelector<HTMLElement>('.rig-art')!;
  art.classList.add('is-3d');
  const st = createStage(art, { fov: 30, bloom: [0.75, 0.5, 0.5], className: 'rig3d' });
  const { scene, camera, frames, renderer } = st;
  const hint = document.createElement('p');
  hint.className = 's3-hint';
  hint.textContent = 'Drag to turn it · click a layer';
  st.el.append(hint);

  camera.position.set(18.5, 12.5, 18.5);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, dampingFactor: 0.08, minPolarAngle: 0.6, maxPolarAngle: 1.25, autoRotate: true, autoRotateSpeed: 0.45 });
  controls.target.set(0, 0.1, 0);

  const floor = gridFloor(60, 1, 16);
  floor.position.y = -2 * GAP - 1.4;
  scene.add(floor);

  const graphite = mats.graphite(), slotMat = mats.slot();
  const n = RIG.length;
  const yOf = (i: number) => ((n - 1) / 2 - i) * GAP;

  // ---------- boards ----------
  type Board = { g: THREE.Group; top: THREE.Group; trim: THREE.LineBasicMaterial; el: HTMLElement; s: { lift: number; on: number; hover: number }; y: number };
  const boards: Board[] = RIG.map((layer, i) => {
    const g = new THREE.Group();
    const slab = rbox(W, BH, D, 0.14, mats.plinth());
    slab.userData.i = i;
    const trim = new THREE.LineBasicMaterial({ color: COL.idle, transparent: true, opacity: 0.55 });
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W - 0.02, 0.001, D - 0.02)), trim);
    edge.position.y = BH / 2 + 0.004;
    const top = new THREE.Group();
    top.position.y = BH / 2;
    g.add(slab, edge, top);
    const l = label(`<span>${String(i + 1).padStart(2, '0')}</span>${layer.name}`, 's3-layer');
    l.obj.position.set(W / 2 + 0.25, 0.1, -D / 2 + 0.1);
    g.add(l.obj);
    const y = yOf(i);
    g.position.y = y * 0.18;
    scene.add(g);
    return { g, top, trim, el: l.el, s: { lift: 0, on: 0, hover: 0 }, y };
  });
  const anim: ((t: number, i: number) => void)[] = [];   // per-board animation, sped up when its board is active
  const boost = (i: number) => 0.35 + boards[i].s.on * 0.65 + boards[i].s.hover * 0.3;

  // ---------- 01 agents: a screen per harness ----------
  {
    const b = boards[0].top;
    const lines: { m: THREE.Mesh; base: number }[] = [];
    HARNESSES.forEach((h, k) => {
      const col = k % 3, row = Math.floor(k / 3);
      const pick = h.name === 'Claude Code', fav = !!h.pick && !pick, off = h.use.startsWith('Not in rotation');
      const g = new THREE.Group();
      g.position.set(-1.72 + col * 1.72, 0, -0.75 + row * 1.45);
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.1), graphite);
      stand.position.y = 0.16;
      const frame = rbox(1.5, 0.95, 0.07, 0.05, graphite);
      frame.position.y = 0.78;
      const tint = pick ? '#ff6159' : fav ? '#f5a23a' : off ? '#5d7186' : '#8fb3d9';
      const tex = textTex(512, 320, (c, w, hh) => {
        c.fillStyle = '#0a1018'; c.fillRect(0, 0, w, hh);
        ['#ff5f57', '#febc2e', '#28c840'].forEach((d, j) => { c.fillStyle = off ? '#2a3542' : d; c.beginPath(); c.arc(30 + j * 26, 28, 8, 0, 7); c.fill(); });
        c.fillStyle = tint; c.font = `700 ${h.name.length > 12 ? 42 : 52}px ${MONO()}`; c.textBaseline = 'middle';
        c.fillText(h.name, 28, 112);
        c.fillStyle = off ? '#3d4b5b' : '#6f87a3'; c.font = `500 26px ${MONO()}`;
        c.fillText(h.role, 28, 168);
      });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.84), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(1, 1, 1).multiplyScalar(off ? 0.55 : 1.15) }));
      screen.position.set(0, 0.78, 0.04);
      g.add(stand, frame, screen);
      // a line of output that keeps typing across the bottom of the screen
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.045), mats.light(new THREE.Color(tint), off ? 0.5 : 1.6));
      bar.position.set(0, 0.5, 0.045);
      g.add(bar);
      lines.push({ m: bar, base: k * 0.7 });
      g.rotation.x = -0.12;
      b.add(g);
      const pool = lightPool(1.6, new THREE.Color(tint));
      pool.position.set(g.position.x, 0.01, g.position.z + 0.35);
      (pool.material as THREE.MeshBasicMaterial).opacity = off ? 0.08 : 0.25;
      b.add(pool);
    });
    anim[0] = (t, i) => lines.forEach(({ m, base }) => {
      const p = ((t * 0.5 * boost(i) + base) % 1.2) / 1.2;
      m.scale.x = Math.max(0.02, p);
      m.position.x = -0.55 + (1.1 * m.scale.x) / 2;
    });
  }

  // ---------- 02 automation: the n8n WordPress chain ----------
  {
    const b = boards[1].top;
    const steps = FLOWS[0].steps;
    const pts = steps.map((_, k) => new THREE.Vector3(-2.0 + k * 1.0, 0.22, k % 2 ? 0.55 : -0.55));
    const caps: THREE.MeshBasicMaterial[] = [];
    steps.forEach((s, k) => {
      const node = rbox(0.82, 0.3, 0.6, 0.1, graphite);
      node.position.copy(pts[k]).setY(0.15);
      const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.15), new THREE.MeshBasicMaterial({ map: printed(s, '#c9d6e3', 52, 512, 96), transparent: true }));
      lbl.rotation.x = -Math.PI / 2;
      lbl.position.copy(pts[k]).setY(0.305);
      lbl.position.z += 0.08;
      const capM = mats.light(COL.idle, 1);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), capM);
      cap.rotation.x = -Math.PI / 2;
      cap.position.copy(pts[k]).setY(0.306);
      cap.position.z -= 0.16;
      caps.push(capM);
      b.add(node, lbl, cap);
    });
    for (let k = 0; k < pts.length - 1; k++) {
      const a = arc(pts[k].clone().setY(0.18), pts[k + 1].clone().setY(0.18), 0.25, 0.022, COL.ice, 1);
      a.s.b = 1; a.sync();
      b.add(a.mesh);
    }
    // the n8n badge on the board's corner
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.26), new THREE.MeshBasicMaterial({ map: printed('n8n · WordPress', '#6f87a3', 40, 512, 96), transparent: true }));
    tag.rotation.x = -Math.PI / 2;
    tag.position.set(-1.7, 0.01, 1.45);
    b.add(tag);
    const path = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().setY(0.42)));
    const pkt = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), mats.light(COL.red, 3));
    b.add(pkt);
    let k0 = -1;
    anim[1] = (t, i) => {
      const p = (t * 0.16 * boost(i)) % 1;
      pkt.position.copy(path.getPoint(p));
      const at = Math.min(steps.length - 1, Math.round(p * (steps.length - 1)));
      if (at !== k0) { k0 = at; caps.forEach((c, j) => c.color.copy(j === at ? COL.red : j < at ? COL.green : COL.idle).multiplyScalar(j === at ? 3 : 1.2)); }
    };
  }

  // ---------- 03 runtimes: three servers with activity bars ----------
  {
    const b = boards[2].top;
    const names = RIG[2].tools;
    const bars: { m: THREE.Mesh; k: number; r: number }[] = [];
    names.forEach((nm, k) => {
      const main = nm === 'llama.cpp';
      const g = new THREE.Group();
      g.position.set(-1.75 + k * 1.75, 0, 0);
      const body = rbox(1.4, 0.55, 1.4, 0.12, graphite);
      body.position.y = 0.275;
      for (let v = 0; v < 3; v++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.02), slotMat); s.position.set(-0.12, 0.14 + v * 0.1, 0.705); g.add(s); }
      const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.2), new THREE.MeshBasicMaterial({ map: printed(nm, main ? '#ff8a84' : '#9fb8d6', 50), transparent: true }));
      face.position.set(0, 0.62, 0.0);
      face.rotation.x = -Math.PI / 2;
      face.position.z = 0.48;
      g.add(body, face);
      const c = main ? COL.red : COL.ice;
      for (let j = 0; j < 7; j++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.5), mats.light(c, main ? 1.25 : 0.75));
        m.position.set(-0.45 + j * 0.15, 0.55, -0.15);
        g.add(m);
        bars.push({ m, k, r: j * 1.7 + k * 3.1 });
      }
      b.add(g);
      const pool = lightPool(2.2, c);
      pool.position.set(g.position.x, 0.01, 0.3);
      (pool.material as THREE.MeshBasicMaterial).opacity = main ? 0.3 : 0.14;
      b.add(pool);
    });
    anim[2] = (t, i) => bars.forEach(({ m, k, r }) => {
      const h = 0.06 + (Math.sin(t * (3 + k) * boost(i) + r) * 0.5 + 0.5) * (Math.sin(t * 1.3 + r * 0.7) * 0.5 + 0.5) * (k === 0 ? 0.55 : 0.32);
      m.scale.y = h;
      m.position.y = 0.55 + h / 2;
    });
  }

  // ---------- 04 weights: every model in the folder, as a cartridge ----------
  {
    const b = boards[3].top;
    const tray = rbox(4.9, 0.12, 2.6, 0.06, mats.plinth());
    tray.position.y = 0.06;
    b.add(tray);
    const per = Math.ceil(MODELS.length / 2);
    const vc: Record<string, THREE.Color> = { driver: COL.red, escalation: COL.amber, pass: COL.green, fail: new THREE.Color('#7a2a26'), rejected: new THREE.Color('#7a5226'), compare: COL.ice, benched: COL.idle };
    const carts: { g: THREE.Group; on: boolean }[] = [];
    MODELS.forEach((m, k) => {
      const row = Math.floor(k / per), col = k % per;
      const on = m.verdict === 'driver' || m.verdict === 'escalation';
      const g = new THREE.Group();
      g.position.set(-2.2 + col * (4.4 / (per - 1)), 0.12, -0.6 + row * 1.2);
      const body = rbox(0.26, 0.62, 0.78, 0.05, graphite);
      body.position.y = 0.31;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.12, 0.5), mats.light(vc[m.verdict], on ? 2.4 : 0.9));
      stripe.position.y = 0.5;
      g.add(body, stripe);
      b.add(g);
      carts.push({ g, on });
    });
    const legend = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.24), new THREE.MeshBasicMaterial({ map: printed(`${MODELS.length} GGUF · 3 drivers lit`, '#6f87a3', 40), transparent: true }));
    legend.rotation.x = -Math.PI / 2;
    legend.position.set(-1.25, 0.01, 1.55);
    b.add(legend);
    // one daily driver at a time rises out of the tray, as if loading
    const lit = carts.filter((c) => c.on);
    anim[3] = (t, i) => {
      const cyc = t * 0.35 * boost(i), w = Math.floor(cyc) % lit.length, f = cyc % 1;
      lit.forEach((c, j) => (c.g.position.y = 0.12 + (j === w ? Math.sin(Math.min(1, f * 1.4) * Math.PI) * 0.45 : 0)));
    };
  }

  // ---------- 05 my machine: the RX 6800 and the system RAM ----------
  {
    const b = boards[4].top;
    const card = new THREE.Group();
    card.position.set(-0.2, 0, -0.45);
    const pcb = rbox(4.3, 0.08, 1.7, 0.03, new THREE.MeshStandardMaterial({ color: '#0f1a14', roughness: 0.6, metalness: 0.2 }));
    pcb.position.y = 0.06;
    const shroud = rbox(4.2, 0.36, 1.6, 0.12, graphite);
    shroud.position.y = 0.3;
    card.add(pcb, shroud);
    const fans: THREE.Group[] = [];
    [-1.35, 0, 1.35].forEach((x) => {
      const f = new THREE.Group();
      f.position.set(x, 0.49, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.035, 8, 48), mats.graphite());
      ring.rotation.x = Math.PI / 2;
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.56, 40), slotMat);
      hole.rotation.x = -Math.PI / 2;
      hole.position.y = -0.005;
      const blades = new THREE.Group();
      for (let k = 0; k < 9; k++) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, 0.13), graphite);
        bl.position.x = 0.27;
        bl.rotation.x = 0.4;
        const arm = new THREE.Group();
        arm.rotation.y = (k / 9) * Math.PI * 2;
        arm.add(bl);
        blades.add(arm);
      }
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 24), mats.light(COL.red, 1.6));
      f.add(hole, ring, blades, hub);
      card.add(f);
      fans.push(blades);
    });
    // the accent strip and the name along the card's edge
    const strip = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.04, 0.02), mats.light(COL.red, 2.4));
    strip.position.set(0, 0.3, 0.81);
    const nameP = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.22), new THREE.MeshBasicMaterial({ map: printed('AMD RADEON RX 6800 · 16 GB', '#c9d6e3', 38, 1024, 96), transparent: true }));
    nameP.position.set(0, 0.2, 0.812);
    card.add(strip, nameP);
    b.add(card);
    const pool = lightPool(5, COL.red);
    pool.position.set(-0.2, 0.01, -0.2);
    (pool.material as THREE.MeshBasicMaterial).opacity = 0.22;
    b.add(pool);
    // system RAM, printed with what it is and not how it is split
    const ram = rbox(3.4, 0.18, 0.5, 0.05, graphite);
    ram.position.set(-0.4, 0.09, 1.25);
    const ramLed = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 0.04), mats.light(COL.ice, 0.9));
    ramLed.position.set(-0.4, 0.2, 1.25);
    const ramP = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.2), new THREE.MeshBasicMaterial({ map: printed('32 GB SYSTEM RAM', '#9fb8d6', 40), transparent: true }));
    ramP.rotation.x = -Math.PI / 2;
    ramP.position.set(-0.4, 0.185, 1.25);
    b.add(ram, ramLed, ramP);
    anim[4] = (t, i) => fans.forEach((f, k) => (f.rotation.y = -t * (5 + k * 0.4) * boost(i)));
  }

  // ---------- the spine: requests go down it, tokens come back up ----------
  const top = yOf(0) + 1.4, bottom = yOf(n - 1) - 0.4;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, top - bottom, 24, 1, true), mats.glass('#8fb3d9', 0.12));
  tube.position.set(SPINE.x, (top + bottom) / 2, SPINE.z);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, top - bottom, 8), mats.light(COL.ice, 1.1));
  core.position.copy(tube.position);
  scene.add(tube, core);
  const tokGeo = new THREE.SphereGeometry(0.06, 12, 12), tokMat = mats.light(COL.red, 2.6);
  const tokens = Array.from({ length: 9 }, (_, k) => { const m = new THREE.Mesh(tokGeo, tokMat); scene.add(m); return { m, off: k / 9 }; });
  const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), mats.light(COL.red, 3.4));
  pulse.visible = false;
  scene.add(pulse);
  const pulseS = { y: top, on: 0 };
  // a trace from the spine into each board, lit when that board is picked
  const traces = boards.map((bd) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.025, 0.05), mats.light(COL.idle, 1));
    m.position.set(SPINE.x + 0.4, BH / 2 + 0.01, SPINE.z);
    bd.g.add(m);
    return m.material as THREE.MeshBasicMaterial;
  });

  // ---------- picking a layer ----------
  let active = 0, hover = -1;
  const paint = () => boards.forEach((bd, i) => {
    gsap.to(bd.s, { on: i === active ? 1 : 0, hover: i === hover ? 1 : 0, duration: 0.4 });
    bd.el.classList.toggle('on', i === active);
  });
  const lay = (i: number, d = 0.55) => boards.forEach((bd, k) => gsap.to(bd.g.position, { y: bd.y + (k === i ? 0.3 : 0), duration: d, ease: 'power3.out' }));
  const show = (i: number) => {
    active = i;
    paint();
    lay(i);
    gsap.killTweensOf(pulseS);
    pulseS.y = top; pulseS.on = 0;
    gsap.timeline()
      .to(pulseS, { on: 1, duration: 0.12 })
      .to(pulseS, { y: boards[i].y + 0.3 + BH, duration: 0.6, ease: 'power2.in' }, 0)
      .to(pulseS, { on: 0, duration: 0.25 });
  };
  root.addEventListener('rig:layer', (e) => show((e as CustomEvent<number>).detail));

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const at = (ev: PointerEvent) => {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = ray.intersectObjects(boards.map((bd) => bd.g), true)[0];
    if (!hit) return -1;
    let o: THREE.Object3D | null = hit.object;
    while (o && !boards.some((bd) => bd.g === o)) o = o.parent;
    return o ? boards.findIndex((bd) => bd.g === o) : -1;
  };
  let downAt = 0;
  renderer.domElement.addEventListener('pointermove', (ev) => {
    const h = at(ev);
    if (h !== hover) { hover = h; paint(); }
    renderer.domElement.style.cursor = h >= 0 ? 'pointer' : 'grab';
  });
  renderer.domElement.addEventListener('pointerdown', () => { downAt = performance.now(); });
  renderer.domElement.addEventListener('pointerup', (ev) => {
    if (performance.now() - downAt > 250) return;    // a longer press was a drag to turn it
    const h = at(ev);
    if (h >= 0) root.dispatchEvent(new CustomEvent('rig:pick', { detail: h }));
  });
  renderer.domElement.addEventListener('pointerleave', () => { hover = -1; paint(); });

  // comes apart the first time it is seen
  let seen = false;
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || seen) return;
    seen = true;
    boards.forEach((bd, i) => gsap.to(bd.g.position, { y: bd.y + (i === active ? 0.3 : 0), duration: 1.5, delay: (n - 1 - i) * 0.1, ease: 'expo.out' }));
  }, { threshold: 0.25 }).observe(art);

  // ---------- every frame ----------
  const c = new THREE.Color();
  frames.push((t) => {
    controls.update();
    boards.forEach((bd, i) => {
      anim[i]?.(t, i);
      const k = bd.s.on, h = bd.s.hover;
      bd.trim.color.copy(c.copy(COL.idle).lerp(COL.red, k)).multiplyScalar(1 + k * 1.6 + h * 0.4);
      bd.trim.opacity = 0.5 + k * 0.5;
      traces[i].color.copy(c.copy(COL.idle).lerp(COL.red, k)).multiplyScalar(1 + k * 2);
    });
    tokens.forEach(({ m, off }) => {
      const p = (t * 0.2 + off) % 1;
      m.position.set(SPINE.x, bottom + p * (top - bottom), SPINE.z);
      m.scale.setScalar(Math.sin(p * Math.PI));
    });
    pulse.visible = pulseS.on > 0.01;
    pulse.position.set(SPINE.x, pulseS.y, SPINE.z);
    pulse.scale.setScalar(pulseS.on);
  });

  addEventListener('fh:theme', () => paint());
  paint();
}
