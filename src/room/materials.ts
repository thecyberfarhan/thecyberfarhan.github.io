// Shaders for the room. Nothing is lit in the browser: the light was worked out beforehand (scripts/room/bake.mjs),
// one picture per light source, and the shader adds up whichever lights are on.
import * as THREE from 'three';
import bake from './bake.json';
import { TUBE, WIN, SUN_DIR } from './layout';
import { TOWN } from './town';
import { fine, FINE } from './fine';

// one small tiling texture holds every surface detail: r wood grain, g plaster, b cloth, a fine speckle
export function detailTexture(n = 512) {
  const d = new Uint8Array(n * n * 4); let s = 9;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lattice = (cx: number, cy: number) => { const g = Float32Array.from({ length: cx * cy }, rnd); const X0 = new Uint16Array(n), X1 = new Uint16Array(n), A = new Float64Array(n); for (let x = 0; x < n; x++) { const f = (x / n) * cx, i = Math.floor(f), t = f - i; X0[x] = i % cx; X1[x] = (i + 1) % cx; A[x] = t * t * (3 - 2 * t); }
    let row = -1, r0 = 0, r1 = 0, b = 0; return (x: number, y: number) => { if (y !== row) { row = y; const f = (y / n) * cy, i = Math.floor(f), t = f - i; r0 = (i % cy) * cx; r1 = ((i + 1) % cy) * cx; b = t * t * (3 - 2 * t); } const a = A[x], i0 = X0[x], i1 = X1[x]; return (g[r0 + i0] * (1 - a) + g[r0 + i1] * a) * (1 - b) + (g[r1 + i0] * (1 - a) + g[r1 + i1] * a) * b; }; };
  const w1 = lattice(3, 40), w2 = lattice(8, 150), w3 = lattice(4, 9), p1 = lattice(12, 12), p2 = lattice(48, 48), p3 = lattice(140, 140);
  const wave = Float64Array.from({ length: n }, (_, x) => Math.sin((x / n) * 128 * Math.PI));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4, bend = w3(x, y) * 26;
    const ring = 0.5 + 0.5 * Math.sin(((y + bend) / n) * Math.PI * 2 * 14);
    d[i] = 255 * Math.min(1, 0.3 * ring + 0.4 * w1(x, y) + 0.3 * w2(x, y));
    d[i + 1] = 255 * (0.4 * p1(x, y) + 0.35 * p2(x, y) + 0.25 * p3(x, y));
    d[i + 2] = 255 * (0.5 + 0.32 * wave[x] * wave[y] * 1 + 0.18 * (rnd() - 0.5) * 2);
    d[i + 3] = 255 * rnd();
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// Bright things are squeezed into 0..1 before the graphics card averages the edge samples, and opened up again afterwards (SQUEEZE, OPEN).
// Without this, an edge next to a lamp or the window stays a staircase, however many samples it has. Off while drawing the reflections
export const squeeze = { value: 1 }, SQUEEZE = 'vec3 sq(vec3 c){ return c / (1.0 + max(c.r, max(c.g, c.b)) * uSq); }', OPEN = 'vec3 op(vec3 c){ return c / max(1.0 - max(c.r, max(c.g, c.b)), 0.012); }';

export interface Lights { sun: THREE.Color; sky: THREE.Color; strip: THREE.Color; crt: THREE.Color; door: THREE.Color; lamp: THREE.Color }
export const lights: Lights = { sun: new THREE.Color(), sky: new THREE.Color(), strip: new THREE.Color(), crt: new THREE.Color(), door: new THREE.Color(), lamp: new THREE.Color() };

// maps: sun, sky, strip, crt in the four channels of the first, door and the lamp's colour in the second (engine.ts puts them there)
export function roomMaterial(maps: { a: THREE.Texture; b: THREE.Texture }) {
  const S = bake.scale;
  return new THREE.ShaderMaterial({
    defines: {} as Record<string, number>, // CLOSE is added once somebody comes near (engine.ts), so that the page does not wait for that part of the program
    uniforms: {
      mA: { value: maps.a }, mB: { value: maps.b },
      cSun: { value: lights.sun }, cSky: { value: lights.sky }, cStrip: { value: lights.strip }, cCrt: { value: lights.crt }, cDoor: { value: lights.door }, cLamp: { value: lights.lamp },
      uDetail: { value: null }, uArt: { value: null }, uEnv: { value: null }, uEnvOn: { value: 0 }, uHover: { value: 0 }, uPick: { value: -1 }, uGone: { value: -1 }, uBoost: { value: 0 }, uMode: { value: 0 }, uTk: { value: 0 }, uTp: { value: new THREE.Vector3() }, uTd: { value: new THREE.Vector3(0, 0, -1) }, uSq: squeeze, uFine: fine.map, uFineOn: fine.on,
    },
    vertexShader: /* glsl */ `
      attribute vec2 lm; attribute vec4 mat; attribute vec3 tint; attribute float book; uniform float uPick, uGone; varying vec2 vUv, vLm; varying vec3 vN, vW, vC; varying vec4 vM; varying float vPick; varying vec3 vP;
      // only the shelf has books in it: for everything else both numbers are -1 and nothing happens. One program for the whole room
      void main(){
        vec3 p = position; vP = p; vPick = 1.0 - step(0.5, abs(book - uPick)); p.z += vPick * 0.035;
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; vLm = lm; vC = tint; vM = vec4(floor(mat.x * 255.0 + 0.5), mat.yzw);
        gl_Position = projectionMatrix * viewMatrix * w;
        if (abs(book - uGone) < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D mA, mB, uDetail, uArt, uFine; uniform float uFineOn; uniform samplerCube uEnv; uniform vec3 cSun, cSky, cStrip, cCrt, cDoor, cLamp; uniform float uEnvOn, uHover, uSq, uBoost, uMode, uTk; uniform vec3 uTp, uTd; ${SQUEEZE}
      varying vec2 vUv, vLm; varying vec3 vN, vW, vC; varying vec4 vM; varying float vPick; varying vec3 vP;
      #ifdef CLOSE
      vec3 sides(sampler2D t, vec3 p, vec3 w){ return vec3(texture2D(t, p.zy).b, texture2D(t, p.xz).b, texture2D(t, p.xy).b) * w; }
      #endif
      void main(){
        vec4 la = texture2D(mA, vLm), lb = texture2D(mB, vLm); float a = la.r, b = la.g, c = la.b, d = la.a, f = lb.r; vec3 e = lb.gba;
        vec3 L = a * a * ${S.sun.toFixed(5)} * cSun + b * b * ${S.sky.toFixed(5)} * cSky + c * c * ${S.strip.toFixed(5)} * cStrip + d * d * ${S.crt.toFixed(5)} * cCrt + f * f * ${S.door.toFixed(5)} * cDoor + e * e * ${S.lamp.toFixed(5)} * cLamp;
        L += uBoost * vec3(0.30, 0.255, 0.20);
        int m = int(vM.x + 0.5); float gloss = vM.y, metal = vM.z; vec3 col = vC; vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N, V) < 0.0) N = -N;
        float h = 0.5;
        if (m == 4 || m == 7 || m == 10) { col = texture2D(uArt, vUv, -0.6).rgb; }
        else if (m == 1) { vec4 t = texture2D(uDetail, vUv * vec2(0.9, 2.6)); float t2 = texture2D(uDetail, vUv * vec2(0.23, 0.7) + 0.37).r; h = t.r * 0.65 + t2 * 0.35; col *= mix(0.52, 1.42, h); col *= 0.96 + 0.08 * t.a; gloss *= 0.75 + 0.5 * t.r; }
        else if (m == 2) { vec4 t = texture2D(uDetail, vUv * 0.55), t1 = texture2D(uDetail, vUv * 2.7); h = t1.g; col *= 0.90 + 0.12 * t.g + 0.08 * t1.g; }
        else if (m == 3) { vec4 t = texture2D(uDetail, vUv * 3.2); float t2 = texture2D(uDetail, vUv * 0.8).g; h = t.b; col *= (0.72 + 0.5 * t.b) * (0.85 + 0.3 * t2); }
        else { vec4 t = texture2D(uDetail, vUv * 1.7); h = t.g; col *= 0.985 + 0.03 * t.g; }
vec3 Nf = N;
        #ifdef CLOSE
${FINE}
        #endif
        // tiny bumps bend the reflections (not the baked light)
        vec3 Nb = normalize(N + 0.35 * (dFdx(h) * dFdx(vW) + dFdy(h) * dFdy(vW)) * -60.0 * (1.0 - metal * 0.7) + (Nf - N) * 0.8);
        // the torch from the drawer: a bright middle, a soft edge, the ring that cheap reflectors throw
        if (uTk > 0.001) { vec3 q = vW - uTp; float d2 = dot(q, q); q /= sqrt(d2); float c = dot(q, uTd), beam = smoothstep(0.905, 0.985, c) * 0.42 + smoothstep(0.978, 0.996, c) + 0.22 * smoothstep(0.012, 0.0, abs(c - 0.957)); L += vec3(1.0, 0.9, 0.72) * uTk * beam * (0.12 + 0.88 * max(dot(N, -q), 0.0)) / (0.25 + d2); }
        vec3 outc = col * L * (1.0 - 0.85 * metal);
        if (uEnvOn > 0.5) {
          vec3 r = reflect(-V, Nb); float rough = 1.0 - gloss, nv = max(dot(Nb, V), 0.0);
          vec3 F0 = mix(vec3(0.04), col, metal), F = F0 + (max(vec3(gloss * gloss), F0) - F0) * pow(1.0 - nv, 5.0);
          vec3 sp = textureLod(uEnv, r, 0.6 + rough * 5.4).rgb;
          float seen = clamp(dot(L, vec3(0.4)) * 5.0 + 0.12, 0.0, 1.0);
          outc += sp * F * seen * mix(0.55 + 0.45 * gloss, 1.35, metal);
        }
        if (vM.w > 0.0) { float on = m == 6 ? 1.0 : 0.0; vec3 g = vC * vM.w; outc = vC.g > 0.9 && vM.w > 0.9 ? cLamp * 60.0 + 0.02 : vC.g > 0.9 && vM.w < 0.7 ? cStrip * 0.55 + vec3(0.05, 0.035, 0.02) : vC.g > 0.9 ? cStrip * 0.02 + 0.01 : g * 1.6; }
        // the 3D glasses: only the light on plain clay, or only the lines the room is built from
        if (uMode > 0.5) { if (uMode < 1.5) outc = vec3(0.62) * L + (vM.w > 0.0 ? cLamp * 4.0 * step(0.9, vC.g) : vec3(0.0)); else { float k = 0.35 + 0.65 * abs(dot(N, V)); outc = mix(vec3(0.02, 0.16, 0.42), vec3(0.35, 0.95, 1.5), k) * (0.55 + 0.45 * smoothstep(5.0, 0.5, length(cameraPosition - vW))); } }
        float hov = max(uHover, vPick);
        if (hov > 0.0) { float rim = pow(1.0 - max(dot(N, V), 0.0), 2.0); outc += hov * (col * 0.10 + vec3(1.0, 0.72, 0.5) * (0.035 + 0.30 * rim)); }
        gl_FragColor = vec4(sq(outc), 1.0 / gl_FragCoord.w);
      }`,
    side: THREE.DoubleSide,
  });
}

// ---------------------------------------------------------------- the view outside: sky, sun or moon, clouds, the neighbourhood (town.ts)
// Nothing here depends on where the pane is, only on the direction somebody looks in and where they stand. The far band is 60 metres away,
// the roofs across the street 11: so they shift against each other, and there is no edge to be seen from anywhere
const sunTo = (() => { const [x, y, z] = SUN_DIR, l = Math.hypot(x, y, z); return `vec3(${(-x / l).toFixed(4)}, ${(-y / l).toFixed(4)}, ${(-z / l).toFixed(4)})`; })();
export const skyUniforms = { uLow: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHigh: { value: new THREE.Color() }, uFar: { value: new THREE.Color() }, uNear: { value: new THREE.Color() }, uTone: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uLit: { value: 0 }, uStars: { value: 0 }, uTown: { value: null as THREE.Texture | null }, uLamps: { value: null as THREE.Texture | null }, uTime: { value: 0 }, uRain: { value: 0 }, uSq: squeeze };
export const skyMaterial = () => new THREE.ShaderMaterial({
  uniforms: skyUniforms, depthWrite: false,
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform vec3 uLow, uMid, uHigh, uFar, uNear, uTone, uSun; uniform float uLit, uStars, uTime, uRain, uSq; ${SQUEEZE} uniform sampler2D uTown, uLamps; varying vec3 vW;
    float hs(vec2 p){ p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
    float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
    float fb(vec2 p){ return ns(p) * 0.5 + ns(p * 2.03 + 7.0) * 0.27 + ns(p * 4.1 + 3.0) * 0.15 + ns(p * 8.3) * 0.08; }
    // where the line of sight meets a round wall of that radius about the window: angle to the right, and height over distance
    vec2 meet(vec3 d, float R){ vec2 o = cameraPosition.xz - vec2(${WIN.x.toFixed(3)}, ${((WIN.z0 + WIN.z1) / 2).toFixed(3)}); float a = dot(d.xz, d.xz), b = dot(o, d.xz), t = (-b + sqrt(max(b * b - a * (dot(o, o) - R * R), 0.0))) / a; vec2 p = o + d.xz * t; return vec2(atan(-p.y, -p.x), (cameraPosition.y - 1.5 + d.y * t) / R); }
    vec2 put(vec2 m, float horizon, float lo, float hi){ return vec2((m.x * 57.29578 + ${TOWN.left}.0) / 140.0, 1.0 - clamp(horizon - m.y * ${TOWN.k}, lo, hi) / ${TOWN.h}.0); }
    void main(){
      vec3 d = normalize(vW - cameraPosition); float up = d.y / length(d.xz), az = atan(-d.z, -d.x), y = clamp((up + 0.015) / 0.27, 0.0, 1.0);
      vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.42, y)); c = mix(c, uHigh, smoothstep(0.3, 1.0, y));
      float s = max(dot(d, ${sunTo}), 0.0); c += uSun * (0.28 * pow(s, 9.0) + 0.5 * pow(s, 160.0)) * (1.0 - uStars * 0.75);
      { vec2 g = vec2(az * 26.0, up * 26.0), id = floor(g); float r1 = hs(id + 11.0); if (r1 > 0.72) { float r = length(fract(g) - 0.5 - (vec2(hs(id + 3.0), hs(id + 7.0)) - 0.5) * 0.7); c += uStars * smoothstep(0.045, 0.0, r) * (0.55 + 0.45 * sin(uTime * 1.3 + r1 * 900.0)) * smoothstep(0.05, 0.4, y) * 1.4; } }
      // the sun itself, or at night the moon, exactly where the light on the wall comes from
      { float disc = smoothstep(0.99988, 0.99993, s); vec3 m = mix(uSun * 3.0 + 0.4, vec3(1.0, 0.97, 0.86) * (0.72 + 0.28 * ns(d.zy * 90.0)), uStars); c = mix(c, m, disc); }
      { vec2 p = vec2(az * 3.2 + uTime * 0.0016, up * 15.0); float n = fb(p + fb(p * 0.7) * 0.8), k = smoothstep(0.5, 0.74, n) * smoothstep(0.02, 0.16, y); vec3 lit = mix(uLow, uSun + uLow * 0.4, 0.22 + 0.3 * s) * (1.08 - 0.35 * smoothstep(0.6, 0.85, n)); c = mix(c, lit, k * (0.62 - 0.45 * uStars)); }
      vec2 a = put(meet(d, 60.0), ${TOWN.far.top}.0, 1.0, ${TOWN.far.h - 1}.0), b = put(meet(d, 11.0), ${TOWN.near.top}.0, ${TOWN.far.h + 10}.0, ${TOWN.h - 5}.0);
      vec4 f = texture2D(uTown, a), n = texture2D(uTown, b); vec3 lf = texture2D(uLamps, a).rgb, ln = texture2D(uLamps, b).rgb;
      const mat3 LAMP = mat3(1.7, 1.02, 0.42, 0.95, 1.25, 1.4, 0.18, 1.25, 0.5);
      c = c * (1.0 - f.a) + mix(f.rgb * uTone, uFar * f.a, 0.36) + LAMP * lf * uLit;
      c = c * (1.0 - n.a) + mix(n.rgb * uTone, uNear * n.a, 0.24) + LAMP * ln * uLit * 0.85;
      // rain: a greyer sky, and two sheets of thin falling lines
      if (uRain > 0.001) { float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, mix(c * 0.5, vec3(g * 0.42, g * 0.46, g * 0.54), 0.75), uRain); for (int i = 0; i < 2; i++) { float z = i == 0 ? 1.0 : 1.7; vec2 q = vec2(az * 150.0, up * 5.0) * z; q.x += up * 18.0 * z; float col = floor(q.x), r1 = hs(vec2(col, 3.0 + z)); q.y += uTime * (6.5 + 3.0 * r1) * z + r1 * 17.0; float cell = hs(vec2(col, floor(q.y))), h = fract(q.y); c += uRain * step(0.62, cell) * smoothstep(0.0, 0.25, h) * smoothstep(0.62, 0.3, h) * smoothstep(0.5, 0.1, abs(fract(q.x) - 0.5)) * (0.06 + g * 0.5) / z; } }
      gl_FragColor = vec4(sq(c), 1.0 / gl_FragCoord.w);
    }`,
});

// ---------------------------------------------------------------- the monitor glass
// The picture is laid out as seen from the chair (eye: that distance), so the real desktop can take its place without anything moving.
// Round it is bare dark glass, and the lip of the monitor covers the rest
export const crtMaterial = (map: THREE.Texture) => new THREE.ShaderMaterial({
  uniforms: { uMap: { value: map }, uRaw: { value: 0 }, uLow: { value: 0 }, uTime: { value: 0 }, uOn: { value: 1 }, uGain: { value: 1 }, uEnv: { value: null }, uCalm: { value: 0 }, uEye: { value: 0.5 }, uSq: squeeze, uNear: { value: 0 }, uExpo: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) } },
  vertexShader: `varying vec3 vL, vW, vN; void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform sampler2D uMap; uniform float uRaw, uLow, uTime, uOn, uGain, uCalm, uEye, uSq, uNear, uExpo; uniform vec2 uRes; ${SQUEEZE} varying vec3 vL, vW, vN; uniform samplerCube uEnv;
    // Close up, the picture has to be exactly the desktop that is about to take its place. So this works out which light comes out of the
    // camera's last step (exposure, dark corners, film curve, colour: see fin in engine.ts) as the colour that is wanted, by doing it backwards
    const mat3 IN = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), OUT = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
    vec3 before(vec3 c){ float l = dot(c, vec3(0.3, 0.59, 0.11)); c = max(l + (c - l) / 1.06, 0.0); vec3 y = clamp(inverse(OUT) * c, 0.0, 0.985), A = 1.0 - y * 0.983729, B = 0.0245786 - y * 0.4329510, C = 0.000090537 + y * 0.238081; vec3 x = (-B + sqrt(max(B * B + 4.0 * A * C, 0.0))) / (2.0 * A);
      vec2 u = gl_FragCoord.xy / uRes, q = (u - 0.5) * vec2(min(uRes.x / uRes.y, 1.6) * 0.75, 1.0); return max(inverse(IN) * x * 0.6, 0.0) / (uExpo * (1.0 - 0.62 * smoothstep(0.12, 0.95, dot(q, q) * 1.7))); }
    void main(){
      vec2 E = vec2(0.0, uLow), s = E + (vL.xy - E) * uEye / (uEye - vL.z), hs = vec2(${TUBE.hw}, ${TUBE.hh}), n = s / hs; vec2 uv = n * 0.5 + 0.5, q = uv - 0.5;
      vec2 edge = hs * (1.0 - ${TUBE.bow} * n.yx * n.yx), k = abs(s) - edge + ${TUBE.r}; float d = length(max(k, 0.0)) + min(max(k.x, k.y), 0.0) - ${TUBE.r}, aa = max(fwidth(d), 1e-5), on = 1.0 - smoothstep(-aa, aa * 0.2, d);
      vec3 c = texture2D(uMap, clamp(uv, 0.001, 0.999)).rgb; if (uRaw > 0.5) c = mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); vec3 same = before(c) * on; float line = 0.9 + 0.1 * sin(uv.y * 480.0 * 3.14159) * (1.0 - smoothstep(0.25, 0.6, fwidth(uv.y) * 480.0)); float roll = 1.0 + (1.0 - uCalm) * 0.035 * smoothstep(0.12, 0.0, abs(fract(uv.y + uTime * 0.09) - 0.5));
      c *= line * roll * (1.0 - 0.35 * dot(q, q)) * on; c += vec3(0.03, 0.05, 0.08) * (1.0 - on) * exp(-max(d, 0.0) * 900.0);
      vec3 V = normalize(cameraPosition - vW), N = normalize(vN), r = reflect(-V, N); vec3 sp = textureLod(uEnv, r, 1.2).rgb;
      vec3 lit = c * uGain * 1.25 + vec3(0.004) / max(uOn, 0.02) + sp * (0.045 + 0.4 * pow(1.0 - max(dot(N, V), 0.0), 5.0)) / max(uOn, 0.02); gl_FragColor = vec4(sq(mix(lit, mix(lit, same, on), uNear) * uOn), 1.0 / gl_FragCoord.w);
    }`,
});
