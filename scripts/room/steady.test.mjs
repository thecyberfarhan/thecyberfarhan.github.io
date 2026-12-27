// clean edges: the sums behind the average of the last pictures
import { test } from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
const { PLACES, share, wayBack } = await import('../../src/room/steady.ts'); const { ART, tex } = await import('../../src/room/layout.ts');

test('the places cover the dot evenly and their middle is its middle, so the picture does not shift', () => {
  for (const k of [0, 1]) { assert.ok(Math.abs(PLACES.reduce((s, q) => s + q[k], 0)) < 1e-9); for (const q of PLACES) assert.ok(Math.abs(q[k]) <= 0.53); }
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const n = PLACES.filter((q) => (q[0] >= 0) === !!x && (q[1] >= 0) === !!y).length; assert.ok(n >= 3 && n <= 5, `quarter ${x} ${y}: ${n}`); }
});
test('after a cut the first picture counts fully, then they are averaged, then the newest keeps a small part', () => { assert.equal(share(0, 0.07), 1); assert.equal(share(1, 0.07), 0.5); assert.equal(share(3, 0.07), 0.25); assert.equal(share(500, 0.07), 0.07); });
test('a place in the room is found again on the picture before, wherever the camera has gone', () => {
  const cam = (p, l) => { const c = new THREE.PerspectiveCamera(42, 1.6, 0.03, 40); c.position.set(...p); c.lookAt(...l); c.updateMatrixWorld(); return c; }, a = cam([0, 1.1, 0.4], [0, 1, -1]), b = cam([0.12, 1.16, 0.7], [0.05, 0.98, -1]);
  const before = new THREE.Matrix4().multiplyMatrices(a.projectionMatrix, a.matrixWorldInverse), M = wayBack(new THREE.Matrix4(), before, b.matrixWorld), e = b.projectionMatrix.elements;
  for (const w of [[-0.7, 0.8, -1.1], [0.3, 1.3, -1.3], [0.46, 0.9, -0.74]]) { const now = new THREE.Vector3(...w).project(b), z = -new THREE.Vector3(...w).applyMatrix4(b.matrixWorldInverse).z, q = new THREE.Vector4((now.x / e[0]) * z, (now.y / e[5]) * z, -z, 1).applyMatrix4(M), was = new THREE.Vector3(...w).project(a); assert.ok(Math.hypot(q.x / q.w - was.x, q.y / q.w - was.y) < 1e-6); }
});
test('no drawing is looked up up to its very edge, where the empty paper begins', () => { for (const k of Object.keys(ART)) { const [x, y, w, h] = ART[k], [u0, v0, u1, v1] = tex(k); assert.ok(u0 * 2048 > x + 1 && u1 * 2048 < x + w - 1 && (1 - v1) * 2688 > y + 1 && (1 - v0) * 2688 < y + h - 1, k); } });
