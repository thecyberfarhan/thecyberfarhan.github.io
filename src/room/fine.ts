// What a surface shows from half a metre away: the pores of the wood, the grains of the cork, the threads of the cloth, the fibres and creases of paper.
// From across the room none of it can be seen, so none of it is made until somebody comes closer. Then one small repeating picture is worked out
// in the browser, by a worker beside the page (no picture is downloaded), and the detail fades in with the distance. Up to then a surface looks as always.
import * as THREE from 'three';

// shared by every material of the room. on: 0 until the picture is there
export const fine = { map: { value: null as THREE.Texture | null }, on: { value: 0 } };

// null when the browser gives no worker: then the surfaces stay as they are from afar
export const fineTexture = (n: number) => new Promise<THREE.DataTexture | null>((done) => {
  let w: Worker; try { w = new Worker(new URL('./fine.worker.ts', import.meta.url), { type: 'module' }); } catch { done(null); return; }
  w.onerror = () => { w.terminate(); done(null); };
  w.onmessage = (e: MessageEvent<Uint8Array<ArrayBuffer>>) => { w.terminate(); const t = new THREE.DataTexture(e.data, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; done(t); };
  w.postMessage(n);
});

// goes into the shader of the room after the colour (col) is known. m is the kind of surface (MAT in geo.ts); high is how far its relief stands out, in metres
export const FINE = /* glsl */ `
  float close = uFineOn > 0.0 ? uFineOn * (1.0 - smoothstep(0.6, 1.75, length(cameraPosition - vW))) : 0.0;
  if (close > 0.0) {
    float hh = 0.5, high = 0.0;
    if (m == 1) { hh = texture2D(uFine, vUv * vec2(1.7, 4.4)).r; float w = texture2D(uFine, vUv * vec2(0.6, 1.3) + 0.31).r; col *= mix(1.0, (0.55 + 0.95 * hh) * (0.72 + 0.6 * w), close); high = 0.00022; }
    else if (m == 2) { hh = texture2D(uFine, vUv * 2.6).a * 0.6 + texture2D(uFine, vUv * 9.0).a * 0.4; col *= 1.0 + close * 0.16 * (hh - 0.5); high = 0.0005; }
    else if (m == 3) { vec2 q = vUv * 204.8, w = fwidth(q) * 3.0; float over = step(0.0, sin(q.x * 3.14159) * sin(q.y * 3.14159)), th = over > 0.5 ? sin(q.x * 18.85) * (1.0 - smoothstep(0.5, 1.6, w.x)) : sin(q.y * 18.85) * (1.0 - smoothstep(0.5, 1.6, w.y)); float fz = texture2D(uFine, vUv * 4.7).a; hh = 0.5 + 0.22 * th + 0.5 * (fz - 0.5); col *= mix(1.0, 0.84 + 0.32 * hh + 0.10 * (over - 0.5), close); high = 0.00035; }
    else if (m == 4) { vec2 q = vUv * vec2(1.884, 2.473); hh = texture2D(uFine, q * 1.3).b * 0.4 + texture2D(uFine, q * 7.0).a * 0.6; col *= 1.0 + close * 0.17 * (hh - 0.45); high = 0.00016; }
    else if (m == 7) { float g = texture2D(uFine, vW.xy * 8.6).g, g2 = texture2D(uFine, vW.xy * 3.1 + 0.4).g; hh = g; float f = texture2D(uFine, vW.xy * 11.0).a; vec3 c = mix(vec3(0.17, 0.075, 0.028), vec3(0.44, 0.245, 0.105), smoothstep(0.10, 0.80, g)) * (0.82 + 0.36 * f); c = mix(c, vec3(0.115, 0.048, 0.02), smoothstep(0.66, 0.74, g2) * 0.8); col = mix(col, c, close * 0.88); high = 0.0011; }
    else if (m == 8) { vec3 w = abs(normalize(cross(dFdx(vP), dFdy(vP)))); w = w * w * w; w /= w.x + w.y + w.z; vec3 q = vP * vec3(1.0, 1.13, 0.91) + 0.17; hh = dot(sides(uFine, q * 3.0, w), vec3(0.7)) + dot(sides(uFine, q * 7.1, w), vec3(0.3)); col *= 1.0 + close * 0.22 * (hh - 0.45); high = 0.017; }
    else if (m == 9) { float l = texture2D(uFine, vec2(vUv.x * 5.5, vUv.y * 0.13)).a, l2 = texture2D(uFine, vec2(vUv.x * 17.0 + 0.2, vUv.y * 0.05)).a; hh = l * 0.5 + l2 * 0.5; col *= mix(1.0, 0.42 + 1.12 * hh, close); high = 0.0004; }
    else if (m == 10) { vec2 q = vec2(vW.x + vW.z, vW.y) * 1500.0, w = fwidth(q); float th = sin(q.x) * sin(q.y) * (1.0 - smoothstep(0.9, 2.4, max(w.x, w.y))); hh = 0.5 + 0.3 * th + 0.5 * (texture2D(uFine, vec2(vW.x + vW.z, vW.y) * 6.0).a - 0.5); col *= mix(1.0, 0.86 + 0.28 * hh, close); high = 0.00026; }
    else if (m == 0) { hh = texture2D(uFine, vUv * 6.5).a; col *= 1.0 + close * 0.05 * (hh - 0.5); high = 0.00005; }
    // the light was worked out for a smooth surface. What stands out from it is brighter on the side of the lamps, which hang above and in front of everything
    if (high > 0.0) { vec3 px = dFdx(vW), py = dFdy(vW), a = cross(py, N), b = cross(N, px); float k = dot(px, a); vec3 g = (dFdx(hh) * a + dFdy(hh) * b) * sign(k) / max(abs(k), 1e-12) * high; float s = length(g); g *= min(1.0, 0.7 / max(s, 1e-5)); Nf = normalize(N - g * close); L *= 1.0 + clamp(dot(Nf - N, vec3(0.12, 0.76, 0.64)) * 1.15, -0.55, 0.7); }
  }`;
