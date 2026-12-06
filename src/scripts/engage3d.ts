// How I work, in 3D: the same made-up engagement as the 2D map, built as lit hardware on a dark stage. Three
// zones sit on their own platforms (the internet, Acme's edge, and the inside behind a glass firewall); every
// host is a small server with LEDs, vents and a glowing cap that turns red when it falls and green when it is
// fixed. The way in is one bright red line through a quiet network. Returns a timeline with the same step
// labels (p0..p6) as the 2D map, so Engagement.astro drives either one the same way.
import { gsap } from 'gsap';
import { THREE, createStage, mats, rbox, lightPool, gridFloor, arc, label, COL, glow, type Arc } from './stage3d';
import { N, EDGE, LINKS, PATH, FIND, HELD } from '../data/engage';

type V3 = THREE.Vector3;
const S = 42;                                     // map units per scene unit
const TOP = { net: 0.22, oos: 0.22, edge: 0.3, int: 0.7 } as const;
const HEIGHT: Record<string, number> = { www: 1.25, app: 1.0, api: 1.45, mail: 0.9, vpn: 1.1, stg: 0.8, jen: 1.3, db: 1.7, bak: 1.0, dc: 1.55, cdn: 0.9, pay: 0.9 };
const at = (k: string) => new THREE.Vector3((N[k].x - 450) / S, TOP[N[k].zone], (N[k].y - 450) / S);
const topOf = (k: string) => at(k).add(new THREE.Vector3(0, k === 'me' ? 0.6 : HEIGHT[k], 0));

export function mount(host: HTMLElement) {
  const st = createStage(host, { fov: 30, bloom: [0.8, 0.5, 0.5], className: 'eg3d' });
  const { scene, camera, frames } = st;
  const graphite = mats.graphite(), slotMat = mats.slot();

  scene.add(gridFloor(90, 1, 26));

  // ---------- the three zones ----------
  const zones: { g: THREE.Group; s: { on: number } }[] = [];
  const platform = (cx: number, cz: number, w: number, d: number, h: number, name: string, sub: string, lx: number, lz: number) => {
    const g = new THREE.Group();
    const slab = rbox(w, h, d, 0.18, mats.plinth());
    slab.position.y = h / 2;
    const rim = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w, 0.001, d)), mats.edge(COL.ice, 0.35));
    rim.position.y = h + 0.01;
    g.add(slab, rim);
    const l = label(`${name}${sub ? ` <em>· ${sub}</em>` : ''}`, 's3-zone');
    l.obj.position.set(lx - cx, h + 0.05, lz - cz);
    g.add(l.obj);
    g.position.set(cx, 0, cz);
    scene.add(g);
    const z = { g, s: { on: 0 }, l: l.el };
    zones.push(z);
    return z;
  };
  const net = platform(-8.1, 1.55, 2.9, 13.6, TOP.net, 'INTERNET', '', -8.1, 9.1);
  const edgeZ = platform(-0.95, -0.7, 6.9, 15.8, TOP.edge, 'EDGE', 'acme.example', -0.6, 7.75);
  const intZ = platform(7.1, 0.7, 6.0, 13.8, TOP.int, 'INTERNAL', '10.0.0.0/16', 7.1, 8.25);

  // the firewall between the edge and the inside: a pane of glass with a scan line running up and down it
  const fw = new THREE.Group();
  const fwMat = new THREE.MeshBasicMaterial({ color: glow(COL.ice, 0.6), transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 2.6), fwMat);
  pane.rotation.y = Math.PI / 2;
  pane.position.y = 1.3;
  const fwEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(15.4, 2.6)), mats.edge(COL.ice, 0.4));
  fwEdge.rotation.y = Math.PI / 2;
  fwEdge.position.y = 1.3;
  const bandMat = new THREE.MeshBasicMaterial({ color: glow(COL.ice, 1.6), transparent: true, opacity: 0.8 });
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 15.4), bandMat);
  fw.add(pane, fwEdge, band);
  fw.position.set(3.35, 0, -0.3);
  scene.add(fw);
  const fwS = { on: 0, breach: 0 };

  // the scope line: a rounded box around the edge and the inside, drawn in during step 01
  const scopePts: V3[] = [];
  const [x0, x1, z0, z1, r] = [-4.95, 10.6, -9.3, 8.2, 0.9];
  const corner = (cx: number, cz: number, a0: number) => { for (let i = 0; i <= 8; i++) { const a = a0 + (i / 8) * (Math.PI / 2); scopePts.push(new THREE.Vector3(cx + Math.cos(a) * r, 0.04, cz + Math.sin(a) * r)); } };
  corner(x0 + r, z0 + r, Math.PI); corner(x1 - r, z0 + r, -Math.PI / 2); corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2);
  scopePts.push(scopePts[0].clone());
  const scopeGeo = new THREE.BufferGeometry().setFromPoints(scopePts);
  const scopeLine = new THREE.Line(scopeGeo, new THREE.LineDashedMaterial({ color: glow(COL.red, 1.5), dashSize: 0.35, gapSize: 0.22 }));
  scopeLine.computeLineDistances();
  scene.add(scopeLine);
  const scopeS = { p: 0 };
  const scopeLbl = label('IN SCOPE · ACME (MADE UP)', 's3-zone');
  scopeLbl.obj.position.set(x0 + 2.4, 0.05, z1 + 1.5);
  scene.add(scopeLbl.obj);

  // ---------- hosts ----------
  type Host = { k: string; inner: THREE.Group; cap: THREE.MeshBasicMaterial; led: THREE.MeshBasicMaterial; pool: THREE.Mesh; s: { on: number; hit: number; fix: number }; el: HTMLElement };
  const hosts: Record<string, Host> = {};
  const blink = [COL.green, COL.ice, COL.amber].map((c) => mats.light(c, 1.8));
  const makeHost = (k: string) => {
    const n = N[k], h = HEIGHT[k];
    const g = new THREE.Group();
    g.position.copy(at(k));
    const inner = new THREE.Group();
    g.add(inner);
    const body = rbox(1.15, h, 1.15, 0.14, graphite);
    body.position.y = h / 2;
    inner.add(body);
    // vents down the two faces the camera sees
    const rows = Math.max(2, Math.round(h / 0.32));
    for (let i = 0; i < rows; i++) {
      const y = 0.2 + i * ((h - 0.45) / Math.max(1, rows - 1));
      const sz = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.035, 0.02), slotMat);
      sz.position.set(-0.14, y, 0.578);
      const sx = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.75), slotMat);
      sx.position.set(0.578, y, -0.05);
      inner.add(sz, sx);
    }
    // a status strip and two little blinking lights on the front
    const led = mats.light(COL.idle, 1);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.02), led);
    strip.position.set(0.3, h - 0.17, 0.58);
    inner.add(strip);
    for (let i = 0; i < 2; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), blink[(k.length + i) % 3]);
      b.position.set(0.3 + i * 0.1, 0.2, 0.58);
      inner.add(b);
    }
    // the glowing cap on top: this is what changes colour
    const cap = mats.light(COL.idle, 1);
    const capM = rbox(0.78, 0.04, 0.78, 0.02, cap);
    capM.position.y = h + 0.012;
    inner.add(capM);
    const pool = lightPool(3.4, COL.idle);
    pool.position.y = 0.012;
    g.add(pool);
    const l = label(`<b>${n.label}</b>${n.note ? `<i>${n.note}</i>` : ''}`, `s3-host${n.zone === 'oos' ? ' oos' : ''}`);
    l.obj.position.y = h + 0.75;
    g.add(l.obj);
    scene.add(g);
    hosts[k] = { k, inner, cap, led, pool, s: { on: 0, hit: 0, fix: 0 }, el: l.el };
    return hosts[k];
  };
  [...EDGE, 'jen', 'db', 'bak', 'dc'].forEach(makeHost);

  // out of scope: a ghost of a server, struck through in red
  const ghosts = ['cdn', 'pay'].map((k) => {
    const g = new THREE.Group();
    g.position.copy(at(k));
    const box = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.15, HEIGHT[k], 1.15)), mats.edge(COL.idle, 0.6));
    box.position.y = HEIGHT[k] / 2;
    const xMat = new THREE.MeshBasicMaterial({ color: glow(COL.red, 1.3), transparent: true, opacity: 0 });
    const x = new THREE.Group();
    [1, -1].forEach((sgn) => { const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.08), xMat); bar.rotation.y = sgn * Math.PI / 4; x.add(bar); });
    x.position.y = HEIGHT[k] + 0.06;
    const l = label(`<b>${N[k].label}</b><i>${N[k].note}</i>`, 's3-host oos');
    l.obj.position.y = HEIGHT[k] + 0.75;
    g.add(box, x, l.obj);
    scene.add(g);
    return { g, xMat, s: { on: 0, x: 0 }, el: l.el, box };
  });

  // me: the operator's console, a hex block with a beacon and a ring turning round it
  const me = new THREE.Group();
  me.position.copy(at('me'));
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.5, 6), graphite);
  hex.position.y = 0.25;
  const ringMat = mats.light(COL.red, 2.6);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 48), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.53;
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.012, 6, 96), mats.light(COL.red, 1.6));
  orbit.rotation.x = Math.PI / 2;
  orbit.position.y = 0.3;
  const beamMat = new THREE.MeshBasicMaterial({ color: glow(COL.red, 2), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 8, 1, true), beamMat);
  beam.position.y = 2.1;
  const mePool = lightPool(4, COL.red);
  mePool.position.y = 0.012;
  const meL = label('<b>ME</b><i>operator</i>', 's3-host');
  meL.obj.position.y = 1.4;
  me.add(hex, ring, orbit, beam, mePool, meL.obj);
  scene.add(me);

  // ---------- connections ----------
  const arcs: Arc[] = [];
  const add = (a: Arc) => { arcs.push(a); scene.add(a.mesh); return a; };
  const links = LINKS.map(([a, b]) => add(arc(topOf(a).setY(at(a).y + 0.05), topOf(b).setY(at(b).y + 0.05), 0.35, 0.018, COL.idle, 1)));
  const scans = EDGE.map((k) => add(arc(topOf('me'), topOf(k), 0.7, 0.02, COL.red, 1.3)));
  const lift = (a: V3, b: V3) => 0.9 + a.distanceTo(b) * 0.22;
  const deadEnds = HELD.map((h) => { const a = topOf('me'), b = topOf(h.at); return add(arc(a, b, lift(a, b) + 0.6, 0.05, COL.amber, 1.6)); });
  const path = PATH.map(([a, b]) => { const p = topOf(a), q = topOf(b); return add(arc(p, q, lift(p, q), 0.06, COL.red, 1.7)); });
  const pathS = { o: 1, c: 0 };

  // a bright head rides the front of each attack line while it draws
  const headGeo = new THREE.SphereGeometry(0.13, 16, 16);
  const heads = [...path, ...deadEnds].map((a) => { const m = new THREE.Mesh(headGeo, mats.light(path.includes(a) ? COL.red : COL.amber, 4)); scene.add(m); return { a, m }; });
  // and packets keep flowing along the parts of the path that are open
  const pktGeo = new THREE.SphereGeometry(0.06, 10, 10);
  const pktMat = mats.light(COL.red, 2.6);
  const packets = path.flatMap((a) => [0, 1, 2].map((i) => { const m = new THREE.Mesh(pktGeo, pktMat); scene.add(m); return { a, m, off: i / 3 }; }));

  // shields where the test stopped: the lockout, the MFA, and later the retest
  const hexShape = new THREE.CircleGeometry(0.62, 6);
  const shield = (pos: V3, toward: V3, c: THREE.Color) => {
    const m = new THREE.MeshBasicMaterial({ color: glow(c, 1.8), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const g = new THREE.Group();
    const face = new THREE.Mesh(hexShape, m);
    const rimM = new THREE.LineBasicMaterial({ color: glow(c, 2.6), transparent: true, opacity: 0 });
    const rimL = new THREE.LineLoop(new THREE.EdgesGeometry(hexShape), rimM);
    g.add(face, rimL);
    g.position.copy(pos);
    g.lookAt(toward);
    g.scale.setScalar(0.01);
    scene.add(g);
    return { g, m, rimM };
  };
  const helds = HELD.map((h, i) => {
    const a = deadEnds[i];
    const p = a.curve.getPoint(0.86), q = a.curve.getPoint(0.8);
    const sh = shield(p, q, COL.green);
    const l = label(h.text, 's3-pill s3-held');
    l.obj.position.copy(p).add(new THREE.Vector3(0, 0.95, 0));
    scene.add(l.obj);
    return { sh, el: l.el };
  });

  // rings that burst out of a host as it falls
  const burst = (k: string, c: THREE.Color) => {
    const m = new THREE.MeshBasicMaterial({ color: glow(c, 2.4), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const r = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 48), m);
    r.rotation.x = -Math.PI / 2;
    r.position.copy(at(k)).setY(at(k).y + 0.03);
    scene.add(r);
    return { r, m };
  };
  const bursts: Record<string, ReturnType<typeof burst>> = {};
  ['stg', 'api', 'jen', 'bak', 'dc'].forEach((k) => (bursts[k] = burst(k, COL.red)));

  // recon: two radar rings sweep out from me across the floor
  const radars = [0, 1].map(() => {
    const m = new THREE.MeshBasicMaterial({ color: glow(COL.red, 1.8), transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), m);
    r.rotation.x = -Math.PI / 2;
    r.position.copy(at('me')).setY(0.05);
    scene.add(r);
    return { r, m };
  });

  // the key staging gives up, carried back along the line
  const key = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), mats.light(COL.amber, 3));
  key.visible = false;
  scene.add(key);
  const keyS = { p: 0, on: 0 };

  // domain admin: a column of red light over dc01
  const beamTex = (() => {
    const cv = document.createElement('canvas'); cv.width = 4; cv.height = 128;
    const g = cv.getContext('2d')!; const grd = g.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = grd; g.fillRect(0, 0, 4, 128);
    return new THREE.CanvasTexture(cv);
  })();
  const daMat = new THREE.MeshBasicMaterial({ color: glow(COL.red, 2.2), map: beamTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const da = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 7, 32, 1, true), daMat);
  da.position.copy(topOf('dc')).add(new THREE.Vector3(0, 3.5, 0));
  da.scale.y = 0.01;
  scene.add(da);
  const daS = { o: 0 };
  const daL = label('DOMAIN ADMIN', 's3-pill s3-da');
  daL.obj.position.copy(topOf('dc')).add(new THREE.Vector3(0, 2.7, 0));
  scene.add(daL.obj);

  // findings, one card over each weak spot
  const finds = FIND.map((f) => {
    const l = label(`<span class="id">${f.id}</span><span class="sw"><span class="sev${f.sev === 'HIGH' ? ' high' : ''}">${f.sev}</span><span class="ok">FIXED</span></span>`, 's3-find');
    l.obj.position.copy(topOf(f.at)).add(new THREE.Vector3(0, 2.05, 0));
    scene.add(l.obj);
    return l.el;
  });

  // the retest: the old way in replays and dies on a new shield in front of staging
  const replay = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), mats.light(COL.green, 3.5));
  replay.visible = false;
  scene.add(replay);
  const replayS = { p: 0, on: 0 };
  const retest = shield(path[0].curve.getPoint(0.82), path[0].curve.getPoint(0.7), COL.green);

  // ---------- everything starts hidden; me and the internet are already there ----------
  const hideEl = (el: HTMLElement) => (el.style.opacity = '0');
  [edgeZ.l, intZ.l, scopeLbl.el, daL.el, ...finds, ...helds.map((h) => h.el), ...ghosts.map((g) => g.el), ...Object.values(hosts).map((h) => h.el)].forEach(hideEl);
  finds.forEach((el) => gsap.set(el.querySelector('.ok'), { opacity: 0 }));
  net.s.on = 1;

  // ---------- camera: one framing per step ----------
  const cam = { tx: 0.4, ty: 0.3, tz: 0.6, r: 45, th: 0.14, ph: 0.82 };
  const SHOTS = [
    { tx: 0.4, ty: 0.3, tz: 0.6, r: 45, th: 0.14, ph: 0.82 },
    { tx: 0.6, ty: 0.3, tz: 0.4, r: 44, th: 0.18, ph: 0.8 },
    { tx: -3.6, ty: 0.4, tz: -0.2, r: 32, th: 0.14, ph: 0.86 },
    { tx: -3.8, ty: 0.5, tz: 0.6, r: 30, th: 0.06, ph: 0.84 },
    { tx: 3.0, ty: 0.6, tz: 0.2, r: 32, th: 0.34, ph: 0.84 },
    { tx: 0.5, ty: 0.3, tz: 0.6, r: 45, th: 0.12, ph: 0.72 },
    { tx: 0.4, ty: 0.3, tz: 0.6, r: 44, th: 0.12, ph: 0.78 },
  ];

  // ---------- the timeline, step for step with the 2D one ----------
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
  const shot = (i: number, pos: string, d = 1.6) => tl.to(cam, { ...SHOTS[i], duration: d, ease: 'power2.inOut' }, pos);
  const fadeEl = (el: Element | Element[], o: number, pos: string, d = 0.4) => tl.to(el, { opacity: o, duration: d }, pos);
  const drawArc = (a: Arc, pos: string | number, d: number, to = 1) => tl.to(a.s, { b: to, duration: d, ease: 'power1.inOut' }, pos);
  const fall = (k: string, pos: string) => {
    tl.to(hosts[k].s, { hit: 1, duration: 0.3 }, pos)
      .fromTo(bursts[k].r.scale, { x: 1, y: 1, z: 1 }, { x: 3.4, y: 3.4, z: 3.4, duration: 0.8, ease: 'power2.out', immediateRender: false }, '<')
      .fromTo(bursts[k].m, { opacity: 0.9 }, { opacity: 0, duration: 0.8, immediateRender: false }, '<');
  };
  tl.addLabel('p0');

  // 01 scope: the edge and the inside rise, the firewall goes up, the scope line draws round them
  shot(1, 'p0', 1.4);
  tl.to(edgeZ.s, { on: 1, duration: 0.9, ease: 'back.out(1.4)' }, 'p0')
    .to(intZ.s, { on: 1, duration: 0.9, ease: 'back.out(1.4)' }, 'p0+=0.15')
    .to(fwS, { on: 1, duration: 0.8 }, 'p0+=0.5')
    .to(scopeS, { p: 1, duration: 1.3, ease: 'power1.inOut' }, 'p0+=0.4');
  fadeEl([edgeZ.l, intZ.l, scopeLbl.el], 1, 'p0+=0.8');
  ghosts.forEach((g, i) => { tl.to(g.s, { on: 1, duration: 0.4 }, `p0+=${1.2 + i * 0.15}`); fadeEl(g.el, 1, `p0+=${1.2 + i * 0.15}`); });
  ghosts.forEach((g, i) => tl.to(g.s, { x: 1, duration: 0.35 }, `p0+=${1.7 + i * 0.15}`));
  tl.addLabel('p1', 'p0+=2.3');

  // 02 recon: radar rings sweep out, the scan reaches each host and it rises; staging pulses as the odd one
  shot(2, 'p1');
  radars.forEach((rd, i) => {
    tl.fromTo(rd.r.scale, { x: 0.5, y: 0.5, z: 0.5 }, { x: 11, y: 11, z: 11, duration: 1.5, ease: 'power1.out', immediateRender: false }, `p1+=${i * 0.45}`)
      .fromTo(rd.m, { opacity: 0.85 }, { opacity: 0, duration: 1.5, immediateRender: false }, '<');
  });
  EDGE.forEach((k, i) => {
    const t0 = 0.5 + i * 0.32;
    drawArc(scans[i], `p1+=${t0}`, 0.35);
    tl.to(hosts[k].s, { on: 1, duration: 0.45, ease: 'back.out(1.6)' }, `p1+=${t0 + 0.3}`);
    fadeEl(hosts[k].el, 1, `p1+=${t0 + 0.45}`, 0.3);
  });
  tl.fromTo(bursts.stg.m, { opacity: 0 }, { opacity: 0.8, duration: 0.3, yoyo: true, repeat: 3, immediateRender: false }, 'p1+=2.6');
  links.slice(0, 4).forEach((a, i) => drawArc(a, `p1+=${2.4 + i * 0.06}`, 0.6));
  tl.to(scans.map((a) => a.mat), { opacity: 0.22, duration: 0.5 }, 'p1+=3.2')
    .addLabel('p2', 'p1+=3.7');

  // 03 exploit: the login and the VPN both hold; staging gives up a key and the key opens the API
  shot(3, 'p2');
  HELD.forEach((_, i) => {
    const t0 = `p2+=${0.1 + i * 1.0}`;
    const a = deadEnds[i], h = helds[i];
    tl.to(a.s, { b: 0.86, duration: 0.6, ease: 'power2.in' }, t0)
      .to(h.sh.g.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: 'back.out(2.5)' }, '>')
      .to(h.sh.rimM, { opacity: 1, duration: 0.2 }, '<')
      .to(a.s, { a: 0.86, duration: 0.4, ease: 'power2.in' }, '<');
    fadeEl(h.el, 1, '<', 0.3);
  });
  drawArc(path[0], 'p2+=2.1', 0.7);
  fall('stg', 'p2+=2.8');
  tl.to(keyS, { on: 1, duration: 0.15 }, 'p2+=2.95')
    .to(keyS, { p: 1, duration: 0.8, ease: 'power1.inOut' }, '>')
    .to(keyS, { on: 0, duration: 0.15 }, '>');
  drawArc(path[1], 'p2+=3.75', 0.6);
  fall('api', 'p2+=4.35');
  tl.addLabel('p3', 'p2+=4.9');

  // 04 escalate: the inside comes up, the line goes through the firewall and walks to the domain controller
  shot(4, 'p3');
  ['jen', 'db', 'bak', 'dc'].forEach((k, i) => {
    tl.to(hosts[k].s, { on: 1, duration: 0.45, ease: 'back.out(1.6)' }, `p3+=${i * 0.1}`);
    fadeEl(hosts[k].el, 1, `p3+=${0.2 + i * 0.1}`, 0.3);
  });
  links.slice(4).forEach((a, i) => drawArc(a, `p3+=${0.3 + i * 0.06}`, 0.5));
  [['jen', 2], ['bak', 3], ['dc', 4]].forEach(([k, s], i) => {
    const t0 = `p3+=${0.6 + i * 0.85}`;
    drawArc(path[s as number], t0, 0.55);
    if (i === 0) tl.to(fwS, { breach: 1, duration: 0.25, yoyo: true, repeat: 1 }, `${t0}+=0.25`);
    fall(k as string, `${t0}+=0.55`);
  });
  tl.to(daS, { o: 1, duration: 0.7, ease: 'power2.out' }, 'p3+=3.3');
  fadeEl(daL.el, 1, 'p3+=3.4');
  tl.addLabel('p4', 'p3+=4');

  // 05 report: pull back over the whole map; each weak spot gets its finding
  shot(5, 'p4', 1.4);
  finds.forEach((el, i) => tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.45, immediateRender: false }, `p4+=${0.3 + i * 0.3}`));
  tl.addLabel('p5', 'p4+=2');

  // 06 retest: the old way in replays and dies at the first hop; every host it touched turns green
  shot(6, 'p5');
  tl.to(replayS, { on: 1, duration: 0.15 }, 'p5+=0.2')
    .to(replayS, { p: 0.8, duration: 0.8, ease: 'power1.in' }, '>')
    .to(retest.g.scale, { x: 1.3, y: 1.3, z: 1.3, duration: 0.35, ease: 'back.out(2.5)' }, '>-0.15')
    .to(retest.rimM, { opacity: 1, duration: 0.2 }, '<')
    .to(replayS, { p: 0.6, on: 0, duration: 0.4, ease: 'power2.out' }, '>-0.05')
    .to(pathS, { o: 0.16, duration: 0.6 }, '>')
    .to(daS, { o: 0, duration: 0.4 }, '<');
  fadeEl(daL.el, 0, '<', 0.3);
  ['stg', 'api', 'jen', 'bak', 'dc'].forEach((k, i) => tl.to(hosts[k].s, { fix: 1, duration: 0.35 }, `>-${i ? 0.15 : 0}`));
  finds.forEach((el) => {
    tl.to(el.querySelector('.sev'), { opacity: 0, duration: 0.2 }, '<')
      .to(el.querySelector('.ok'), { opacity: 1, duration: 0.2 }, '<')
      .to(el, { borderColor: 'rgba(54, 217, 138, 0.55)', duration: 0.2 }, '<');
  });
  tl.addLabel('p6', '>+0.3');

  // ---------- every frame: read the state above into the scene, plus the things that never stop ----------
  const c = new THREE.Color();
  const v = new THREE.Vector3();
  frames.push((t) => {
    // camera, with a slow drift and a little pointer parallax
    const th = cam.th + st.ptr.x * 0.07 + Math.sin(t * 0.13) * 0.02;
    const ph = cam.ph + st.ptr.y * 0.035;
    camera.position.set(cam.tx + cam.r * Math.sin(ph) * Math.sin(th), cam.ty + cam.r * Math.cos(ph), cam.tz + cam.r * Math.sin(ph) * Math.cos(th));
    camera.lookAt(cam.tx, cam.ty, cam.tz);

    zones.forEach((z) => { z.g.scale.y = Math.max(0.001, z.s.on); z.g.visible = z.s.on > 0.001; });
    fw.visible = fwS.on > 0.01;
    fw.scale.y = Math.max(0.001, fwS.on);
    fwMat.color.copy(c.copy(COL.ice).lerp(COL.red, fwS.breach)).multiplyScalar(0.6 + fwS.breach * 2);
    fwMat.opacity = 0.07 + fwS.breach * 0.2;
    band.position.y = 0.15 + (Math.sin(t * 0.9) * 0.5 + 0.5) * 2.3;
    bandMat.color.copy(c.copy(COL.ice).lerp(COL.red, fwS.breach)).multiplyScalar(1.6);
    scopeGeo.setDrawRange(0, Math.floor(scopePts.length * scopeS.p));

    for (const h of Object.values(hosts)) {
      const { on, hit, fix } = h.s;
      h.inner.visible = on > 0.001;
      h.inner.scale.set(1, Math.max(0.001, on), 1);
      c.copy(COL.idle).lerp(COL.red, hit).lerp(COL.green, fix);
      const k = 0.9 + hit * (1.9 + Math.sin(t * 5) * 0.25 * (1 - fix)) + fix * 1.3;
      h.cap.color.copy(c).multiplyScalar(k);
      h.led.color.copy(c).multiplyScalar(k + 0.4);
      (h.pool.material as THREE.MeshBasicMaterial).color.copy(c);
      (h.pool.material as THREE.MeshBasicMaterial).opacity = on * (0.14 + hit * 0.45 + fix * 0.3);
    }
    // blinking lights: each set flickers on its own beat
    blink.forEach((m, i) => { const on = Math.sin(t * (2.1 + i * 1.3) + i * 2) > 0.2; m.color.copy([COL.green, COL.ice, COL.amber][i]).multiplyScalar(on ? 1.9 : 0.25); });
    ghosts.forEach((g) => { g.g.visible = g.s.on > 0.01; g.xMat.opacity = g.s.x; (g.box.material as THREE.LineBasicMaterial).opacity = 0.55 * g.s.on; });

    orbit.rotation.z = t * 0.6;
    orbit.position.y = 0.3 + Math.sin(t * 1.4) * 0.08;
    beamMat.opacity = 0.25 + Math.sin(t * 2.2) * 0.1;
    ringMat.color.copy(COL.red).multiplyScalar(2.2 + Math.sin(t * 3) * 0.6);

    arcs.forEach((a) => a.sync());
    path.forEach((a) => (a.mat.opacity = pathS.o));
    heads.forEach(({ a, m }) => {
      const drawing = a.s.b > 0.002 && a.s.b < 0.998 && a.s.a < 0.001;
      m.visible = drawing;
      if (drawing) m.position.copy(a.curve.getPoint(a.s.b));
    });
    packets.forEach((p) => {
      const live = p.a.s.b >= 0.999 && pathS.o > 0.5;
      p.m.visible = live;
      if (live) p.m.position.copy(p.a.curve.getPoint((t * 0.42 + p.off) % 1));
    });

    key.visible = keyS.on > 0.01;
    if (key.visible) { key.position.copy(path[0].curve.getPoint(1 - keyS.p)).add(v.set(0, 0.25, 0)); key.rotation.y = t * 3; key.scale.setScalar(keyS.on); }
    replay.visible = replayS.on > 0.01;
    if (replay.visible) { replay.position.copy(path[0].curve.getPoint(replayS.p)); replay.scale.setScalar(replayS.on); }

    da.visible = daS.o > 0.01;
    daMat.opacity = daS.o * (0.3 + Math.sin(t * 2.4) * 0.06);
    da.scale.y = Math.max(0.01, daS.o);
    da.position.y = topOf('dc').y + 3.5 * daS.o;
    // the shields breathe once they are up
    [...helds.map((h) => h.sh), retest].forEach((s) => { s.g.quaternion.copy(camera.quaternion); s.m.opacity = s.g.scale.x > 0.05 ? 0.3 + Math.sin(t * 2.6) * 0.07 : 0; });
  });

  return tl;
}
