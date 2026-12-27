// Clean edges. Every picture is drawn a part of a dot to the side of the one before it, and what comes out is the average of the last ones. That is
// worth many more edge samples than a graphics card could draw at once, and it costs one step over the finished picture.
// Because the visitor moves, each dot first looks up where its piece of the room was a moment ago. For that the room's picture carries, beside its
// colour, how far away everything is (the fourth number of each dot, see engine.ts and materials.ts)
import * as THREE from 'three';

const part = (i: number, base: number) => { let f = 1, r = 0; while (i > 0) { f /= base; r += f * (i % base); i = Math.floor(i / base); } return r; };
/** where in its dot picture number n looks: 16 places that cover it evenly, from -0.5 to 0.5, with their middle in the middle */
export const PLACES: [number, number][] = (() => { const L = Array.from({ length: 16 }, (_, i) => [part(i + 1, 2), part(i + 1, 3)] as [number, number]), m = [0, 1].map((k) => L.reduce((s, q) => s + q[k], 0) / L.length); return L.map(([x, y]) => [x - m[0], y - m[1]]); })();
/** how much of the new picture goes in: all of it after a cut, an even average while the first ones come in, then a small part */
export const share = (age: number, least: number) => Math.max(1 / (age + 1), least);
/** from a place as the camera sees it now to the place on the picture before */
export const wayBack = (to: THREE.Matrix4, before: THREE.Matrix4, world: THREE.Matrix4) => to.multiplyMatrices(before, world);

const FS = `uniform sampler2D t, old; uniform vec2 size, out1, lean, tan2; uniform mat4 back; uniform float part, moving; varying vec2 u;
  // the picture before, looked up so that it does not get softer every time it is moved by less than a dot
  vec3 before(vec2 p){ vec2 q = p / out1, c = floor(q - 0.5) + 0.5, f = q - c, w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w = w1 + w2, a = (c - 1.0) * out1, m = (c + w2 / w) * out1, z = (c + 2.0) * out1;
    float k1 = w.x * w0.y, k2 = w0.x * w.y, k3 = w.x * w.y, k4 = w3.x * w.y, k5 = w.x * w3.y; return max((texture2D(old, vec2(m.x, a.y)).rgb * k1 + texture2D(old, vec2(a.x, m.y)).rgb * k2 + texture2D(old, m).rgb * k3 + texture2D(old, vec2(z.x, m.y)).rgb * k4 + texture2D(old, vec2(m.x, z.y)).rgb * k5) / (k1 + k2 + k3 + k4 + k5), 0.0); }
  void main(){
    vec2 at = u * size + lean, c = floor(at) + 0.5; vec3 sum = vec3(0.0), m1 = vec3(0.0), m2 = vec3(0.0), lo = vec3(1e3), hi = vec3(-1e3); float all = 0.0, best = 0.0, z = 1e3; vec2 fine = min(1.0 / (size * out1), 1.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 p = c + vec2(x, y), d = (p - at) * fine; vec4 s = texture2D(t, p / size); float w = exp(-5.0 * dot(d, d)); sum += s.rgb * w; all += w; best = max(best, w); m1 += s.rgb; m2 += s.rgb * s.rgb; lo = min(lo, s.rgb); hi = max(hi, s.rgb); z = min(z, s.a < 0.01 ? 40.0 : s.a); }
    vec3 now = sum / all; if (part > 0.999) { gl_FragColor = vec4(now, 1.0); return; }
    vec4 q = back * vec4((u * 2.0 - 1.0) * tan2 * z, -z, 1.0); vec2 p = q.xy / q.w * 0.5 + 0.5;
    if (q.w <= 0.0 || p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) { gl_FragColor = vec4(now, 1.0); return; }
    // what was there may be hidden by now, or have changed. So it may only be as different from the new picture as the dots around it are
    float way = length((p - u) / out1), quick = max(moving, smoothstep(0.3, 6.0, way)); m1 /= 9.0; vec3 dev = sqrt(max(m2 / 9.0 - m1 * m1, 0.0)) * mix(1.9, 1.0, quick), a = max(lo, m1 - dev), b = min(hi, m1 + dev);
    vec3 then = clamp(before(p), min(a, now), max(b, now)); gl_FragColor = vec4(mix(then, now, max(part, 0.14 * quick) * mix(best, 1.0, quick)), 1.0);
  }`;

export function createSteady(renderer: THREE.WebGLRenderer, blit: (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget) => void, vertexShader: string) {
  const make = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }); let a = make(), b = make();
  const u = { t: { value: null as THREE.Texture | null }, old: { value: null as THREE.Texture | null }, size: { value: new THREE.Vector2(1, 1) }, out1: { value: new THREE.Vector2(1, 1) }, lean: { value: new THREE.Vector2() }, tan2: { value: new THREE.Vector2() }, back: { value: new THREE.Matrix4() }, part: { value: 1 }, moving: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ vertexShader, fragmentShader: FS, uniforms: u, depthTest: false, depthWrite: false }), last = new THREE.Matrix4(), plain = new THREE.Matrix4(); let n = 0, age = 0;
  return {
    mat, get age() { return age; }, cut() { age = 0; },
    resize(w: number, h: number) { if (a.width === w && a.height === h) return; a.setSize(w, h); b.setSize(w, h); u.out1.value.set(1 / w, 1 / h); age = 0; },
    /** moves the camera's picture by a part of a dot; done() puts it back and gives the average */
    lean(camera: THREE.PerspectiveCamera, w: number, h: number) { const [x, y] = PLACES[n = (n + 1) % PLACES.length], e = camera.projectionMatrix.elements; plain.copy(camera.projectionMatrix); u.size.value.set(w, h); u.lean.value.set(x, y); e[8] -= (2 * x) / w; e[9] -= (2 * y) / h; },
    done(camera: THREE.PerspectiveCamera, from: THREE.Texture, moving: boolean) {
      camera.projectionMatrix.copy(plain); const e = plain.elements; u.tan2.value.set(1 / e[0], 1 / e[5]); wayBack(u.back.value, last, camera.matrixWorld);
      u.t.value = from; u.old.value = a.texture; u.part.value = share(age, 0.07); u.moving.value = moving ? 1 : 0; blit(mat, b); [a, b] = [b, a]; age++; last.multiplyMatrices(plain, camera.matrixWorldInverse); return a.texture;
    },
  };
}
