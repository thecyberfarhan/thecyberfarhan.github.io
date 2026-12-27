// Shared numbers: where things are, and where each drawing sits in the art atlas (pixels, from the top left).
import type { P3 } from './geo.ts';

export const ATLAS = 2048, ATLAS_H = 2688;       // art atlas (posters, papers, labels), drawn in the browser by art.ts: width and height
export const LM = 2048;          // lightmap atlas
export const ART = {
  poster: [0, 0, 500, 700], cert: [510, 0, 640, 460], stitch: [1160, 0, 420, 420], resume: [1590, 0, 420, 594],
  report: [1590, 604, 420, 594], card0: [510, 470, 256, 180], card1: [776, 470, 256, 180], card2: [1042, 470, 256, 180],
  card3: [510, 660, 256, 180], card4: [776, 660, 256, 180], card5: [1042, 660, 256, 180], note0: [1308, 470, 128, 128], note1: [1446, 470, 128, 128], note2: [1308, 608, 128, 128],
  radio: [0, 710, 500, 220], plaque: [0, 940, 256, 64], label0: [266, 940, 128, 64], label1: [404, 940, 128, 64], phone: [1252, 850, 160, 160],
  rug: [0, 1090, 1100, 700], tower: [1420, 740, 160, 300], cork: [0, 1800, 640, 240],
  now: [1110, 1210, 768, 512], scarf: [1110, 1728, 700, 68], pda: [1885, 1210, 100, 160], notebook: [1885, 1374, 120, 160], floppy0: [1885, 1538, 96, 96], floppy1: [1885, 1638, 96, 96],
  tape0: [650, 1804, 200, 126], tape1: [856, 1804, 200, 126], tape2: [1062, 1804, 200, 126], tape3: [1268, 1804, 200, 126], tape4: [1474, 1804, 200, 126], ball: [1700, 1804, 256, 128],
  brand: [1480, 1938, 180, 42], keys: [1170, 1938, 300, 50], listing: [650, 1936, 300, 108], panel: [956, 1936, 200, 50], prize: [956, 1990, 140, 54],
  game1: [0, 2060, 440, 600], game2: [450, 2060, 800, 600], game3: [1260, 2060, 440, 600], cheats: [1714, 2066, 320, 400],
} as const;
export type ArtKey = keyof typeof ART;
// a little inside the drawing, so that the empty paper between the drawings never shows as a light line round a dark one
export const tex = (k: ArtKey): [number, number, number, number] => { const [x, y, w, h] = ART[k], e = 1.5; return [(x + e) / ATLAS, 1 - (y + h - e) / ATLAS_H, (x + w - e) / ATLAS, 1 - (y + e) / ATLAS_H]; };

export const ROOM = { x0: -2.05, x1: 2.15, z0: -1.35, z1: 2.7, h: 2.65 };
export const WIN = { x: -2.05, y0: 0.98, y1: 2.16, z0: -0.98, z1: 0.3 };
export const DESK = { x0: -1.12, x1: 0.98, y: 0.75, z0: -1.349, z1: -0.52 };
export const MON = { pos: [-0.1, 0.75, -0.93] as P3, yaw: 0.1, scr: [0.372, 0.279] as [number, number], cy: 0.292, cz: 0.196 };
// the tube: how far the glass bulges, and the picture on it (half width, half height, corner), as seen from straight in front. Both the
// 3D glass and the real desktop use these numbers, so one can take the place of the other without anything moving
export const TUBE = { bulge: (x: number, y: number) => 0.2 - 0.026 * ((x / MON.scr[0]) ** 2 + (y / MON.scr[1]) ** 2), hw: 0.1804, hh: 0.1353, r: 0.0046, bow: 0.004 };
// the moulded lip round the glass, from the back (0) to the front (1): width, height, corner, depth. scene.ts builds the monitor from it
export const LIP = (t: number) => ({ w: MON.scr[0] - 0.002 + 0.03 * t, h: MON.scr[1] - 0.002 + 0.03 * t, r: 0.014 + 0.006 * t, z: 0.186 + 0.023 * t });
// a folded piece of paper, half under the right end of the keyboard: measured from the keyboard's own middle
export const NOTE = { at: [-0.13, 0.754, -0.655] as P3, yaw: 0.06, off: [0.237, 0.0005, -0.056] as P3, tilt: 0.16, w: 0.088, h: 0.11 };
export const SHELF = { x0: 0.72, x1: 1.98, y: [1.27, 1.61, 1.95], depth: 0.23, bx0: 0.8, bx1: 1.9, row: 0.94 }; // row: how far the books reach, for the light
// how far each drawer slides out, and which way
export const PULL = { desk: [0, 0, 0.25] as P3, cabinet: [-0.0108, 0, 0.27] as P3 };
// the lamp's shade: where its top sits and how it leans (towards whoever sits at the desk). The bulb hangs on its axis, well inside the metal,
// so all the light leaves through the opening
export const SHADE = { p: [-0.51, 1.307, -0.89] as P3, r: [-0.24, 0.5, 0] as P3, bulb: 0.054 };
const along = (d: number): P3 => { const [rx, ry] = SHADE.r, y = -Math.cos(rx) * d, z = -Math.sin(rx) * d; return [SHADE.p[0] + z * Math.sin(ry), SHADE.p[1] + y, SHADE.p[2] + z * Math.cos(ry)]; };
export const BULB: P3 = along(SHADE.bulb);
export const NECK: P3 = along(-0.04);
// the chair stands at the desk, on the rug, turned the way somebody left it. Both desk drawers can be opened past it
export const CHAIR = { p: [0.02, 0.0085, 0.16] as P3, yaw: 1.1 };
// its backrest: a cushion, a little narrower at the top, leaning back and curved round whoever sits in it (measured from the chair's own middle)
export const BACK = { y0: 0.6, y1: 0.96, t: 0.022, w: (y: number) => { const v = Math.max(0, Math.min(1, (y - 0.6) / 0.36)); return 0.22 * (1 - 0.12 * v * v); }, z: (x: number, y: number) => { const v = Math.max(-0.2, Math.min(1.1, (y - 0.6) / 0.36)), k = Math.min(1.3, Math.abs(x) / 0.21); return -0.24 - 0.05 * v + 0.045 * k * k; } };
export const SUN_DIR: P3 = [0.905, -0.2, -0.375];   // the way the light travels
export const DOOR = { x0: 0.25, x1: 1.2, h: 2.05 };   // behind the visitor: the light from the hall
// the string of small bulbs along the back wall: hooks, and a slack stretch between each pair
const HOOKS: [number, number][] = [[-1.98, 2.3], [-1.28, 2.36], [-0.58, 2.31], [0.1, 2.37], [0.74, 2.31], [1.42, 2.36], [2.1, 2.29]];
const swag = (i: number, t: number): P3 => { const [a, b] = [HOOKS[i], HOOKS[i + 1]]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.085 * 4 * t * (1 - t), ROOM.z0 + 0.035]; };
export const STRING: P3[] = Array.from({ length: 6 * 8 + 1 }, (_, k) => swag(Math.min(5, Math.floor(k / 8)), k === 48 ? 1 : (k % 8) / 8));
export const BULBS: P3[] = Array.from({ length: 24 }, (_, k) => { const [x, y, z] = swag(Math.floor(k / 4), ((k % 4) + 0.5) / 4); return [x, y - 0.024, z + 0.004]; });
