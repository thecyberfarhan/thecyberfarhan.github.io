// quick look at the scene's size: node scripts/room/check.mjs
import { buildRoom } from '../../src/room/scene.ts';
import { pack } from '../../src/room/geo.ts';
import { LM } from '../../src/room/layout.ts';
const b = buildRoom(); let t = 0, a = 0;
for (const p of b.parts) { t += p.idx.length / 3; }
for (const c of b.charts) a += c.w * c.h;
console.log('parts', b.parts.length, 'tris', t, 'charts', b.charts.length, 'texels', a, (100 * a / LM / LM).toFixed(1) + '%');
const big = b.parts.map((p, i) => [p.id, p.idx.length / 3, b.charts.filter((c) => c.part === i).reduce((s, c) => s + c.w * c.h, 0)]).sort((x, y) => y[2] - x[2]).slice(0, 14); console.log(big.map((x) => x.join(' ')).join('\n'));
try { pack(b.charts, LM); console.log('packs'); } catch (e) { console.log(e.message); }
if (b.parts.some((p) => p.pos.some(Number.isNaN) || p.nor.some(Number.isNaN))) console.log('NaN in', b.parts.filter((p) => p.pos.some(Number.isNaN) || p.nor.some(Number.isNaN)).map((p) => p.id));
