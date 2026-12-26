// The drawings in the journey, in the same hand as the map in How I work: flat shapes, an ink outline, card inside, short
// slots for text and one colour. The only depth is 2.5D: nearer layers slide a little further than the ones behind them.
export type RGB = [number, number, number];
export type Tones = { ink: RGB; card: RGB; rule: RGB; tone: RGB };
type Look = 'card' | 'back' | 'tone' | 'wash' | 'line' | 'ink' | 'mark';
type Hand = {
  z(depth: number, f: () => void): void; turn(r: number, x: number, y: number, f: () => void): void; clip(d: string, f: () => void): void;
  box(x: number, y: number, w: number, h: number, r: number, s: Look): void; dot(x: number, y: number, r: number, s: Look, ry?: number): void; path(d: string, s: Look, w?: number): void; word(t: string, x: number, y: number, px: number): void;
};
export type Drawing = (h: Hand, a: number) => void; // a: 0 to 1 while its text is on stage

const { PI, sin, cos, min, max } = Math, clamp = (x: number) => min(1, max(0, x)), ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const slots = (h: Hand, x: number, y: number, w: number[], gap = 18, k = 1) => w.forEach((n, i) => { const q = clamp(k * w.length - i); if (q > 0) h.path(`M${x} ${y + i * gap} h${n * q}`, 'line'); });

export const DRAWINGS: Record<string, Drawing> = {
  // school: three books, put down one after the other
  books: (h, a) => [[-112, 50, 224, 42], [-88, 6, 190, 42], [-104, -38, 172, 42]].forEach(([x, y, w, t], i) => { const k = ease(a * 5 - i * 0.6 + 0.4); h.z(i * 0.5, () => { const Y = y - (1 - k) * 46; h.box(x, Y, w, t, 7, 'card'); h.path(`M${x + 24} ${Y} v${t} M${x + 38} ${Y} v${t}`, 'line'); h.box(x + w - 46, Y + 15, 26, 12, 3, i === 1 ? 'tone' : 'back'); }); }),
  // computer science: a screen that types
  computer: (h, a) => { h.path('M-22 46 L-30 74 H30 L22 46 Z', 'card'); h.box(-112, 74, 224, 24, 8, 'card'); h.path('M-96 86 h18 M-68 86 h18 M-40 86 h70 M40 86 h18 M68 86 h28', 'line'); h.box(-100, -98, 200, 146, 14, 'card'); h.z(0.6, () => { h.box(-84, -82, 168, 106, 8, 'back'); slots(h, -68, -60, [84, 112, 58, 96], 20, a * 2.4); const n = min(3, Math.floor(a * 2.4 * 4)); h.box(-68 + [88, 116, 62, 100][n], -67 + n * 20, 9, 14, 2, 'tone'); }); h.dot(84, 36, 3.4, 'tone'); },
  // five kinds of work: a hand of five cards, the last one marked
  fan: (h, a) => [0, 1, 2, 3, 4].forEach((i) => h.z(i * 0.35, () => h.turn((i - 2) * 0.3 * ease(a * 4 + 0.1), 0, 150, () => { h.box(-38, -84, 76, 112, 10, 'card'); h.box(-38, -84, 76, 9, 4, i === 4 ? 'tone' : 'back'); h.path('M-22 -56 h34 M-22 -40 h44', 'line'); }))),
  // front-end: a page whose parts sit at different depths, and a pointer that finds the button
  page: (h, a) => { h.box(-142, -102, 284, 204, 12, 'card'); h.path('M-142 -72 H142', 'ink'); [0, 1, 2].forEach((i) => h.dot(-124 + i * 16, -87, 4.5, i ? 'back' : 'tone')); h.box(-78, -94, 190, 14, 7, 'back'); h.z(0.7, () => { h.box(-122, -52, 122, 98, 8, 'back'); h.clip('M-122 -52 h122 v98 h-122 Z', () => { h.path('M-122 46 L-86 -10 L-60 20 L-34 -26 L0 34 V46 Z', 'wash'); h.dot(-96, -30, 8, 'tone'); }); }); h.z(1.1, () => slots(h, 22, -44, [96, 80, 90, 52], 20, a * 3 + 0.4)); h.z(1.7, () => h.box(22, 48, 74, 30, 15, 'tone')); h.box(-122, 62, 122, 10, 5, 'back'); h.z(2.4, () => { const k = ease(a * 1.8 - 0.1), x = mix(120, 70, k), y = mix(96, 62, k); h.path(`M${x} ${y} l0 30 l8 -7 l6 13 l7 -3 l-6 -13 l11 -1 Z`, 'card'); }); },
  // marketing: a megaphone, and the sound leaving it
  megaphone: (h, a) => { h.path('M-66 20 L-52 82 H-24 L-30 28 Z', 'card'); h.path('M-116 -20 q-10 20 0 40 L-70 28 L44 78 V-78 L-70 -28 Z', 'card'); h.path('M-70 -28 V28', 'ink'); h.z(0.6, () => { h.box(38, -88, 16, 176, 8, 'tone'); h.path('M-44 -20 L14 -46', 'line'); }); h.z(1.4, () => [0, 1, 2].forEach((i) => { const q = (a * 2.2 + i / 3) % 1, r = 26 + q * 62; h.path(`M${66 + q * 34} ${-r} q${18 + q * 20} ${r} 0 ${2 * r}`, 'mark', 4.5 * (1 - q) + 0.3); })); },
  // video: a clapperboard, open, then shut
  clapper: (h, a) => {
    const bar = (y: number, d: number) => { h.box(-128, y, 256, 32, 6, 'card'); h.clip(`M-127 ${y + 1} h254 v30 h-254 Z`, () => [0, 1, 2, 3, 4].forEach((i) => h.path(`M${-112 + i * 56} ${y + 32} l${d * 22} -32 h24 l${-d * 22} 32 Z`, 'tone'))); };
    h.box(-128, -22, 256, 122, 10, 'card'); h.path('M-128 18 H128 M-40 18 V100', 'line'); slots(h, -112, 38, [52, 40, 48], 20); h.z(0.8, () => h.path('M24 38 v44 l38 -22 Z', 'tone')); bar(-34, 1); h.z(0.4, () => h.turn(-0.42 * (1 - ease((a - 0.25) * 10)), -122, -38, () => bar(-70, -1)));
  },
  // design: a curve pulled into shape by its handles
  curve: (h, a) => { const k = ease(a * 1.7), y1 = mix(60, -84, k), y2 = mix(-60, 84, k); h.box(-138, -100, 276, 200, 12, 'card'); h.path('M-69 -100 V100 M0 -100 V100 M69 -100 V100 M-138 -50 H138 M-138 0 H138 M-138 50 H138', 'back'); h.z(0.6, () => h.path(`M-104 58 C-70 ${y1} 40 ${y2} 104 -58`, 'mark', 5)); h.z(1.1, () => { h.path(`M-104 58 L-70 ${y1} M104 -58 L40 ${y2}`, 'ink'); h.box(-112, 50, 16, 16, 3, 'card'); h.box(96, -66, 16, 16, 3, 'card'); h.dot(-70, y1, 8, 'tone'); h.dot(40, y2, 8, 'tone'); }); },
  // games: a square that hops across the blocks
  blocks: (h, a) => { const H = [0, 0, 1, 2, 0], q = min(3, a * 4), i = min(2, Math.floor(q)), f = q - i, S = 52, X = -5 * S / 2, x = X + (i + f) * S + S / 2, y = 48 - (mix(H[i], H[i + 1], ease(f)) * S) - 21 - sin(f * PI) * 34; h.path('M-150 101 H150', 'line'); H.forEach((n, c) => { for (let j = 0; j <= n; j++) { h.box(X + c * S + 2, 50 - j * S, S - 4, S - 4, 8, 'card'); if (j === n) h.path(`M${X + c * S + 14} ${64 - j * S} h18`, 'line'); } }); h.z(1, () => { h.turn(f * PI / 2, x, y, () => { h.box(x - 19, y - 19, 38, 38, 8, 'tone'); }); [0, 1].forEach((c) => h.dot(X + 4 * S + S / 2, 4 - c * 34, 10, 'back')); }); },
  // hacking: a padlock that gives up
  padlock: (h, a) => { const k = ease((a - 0.3) * 6); h.turn(-0.32 * k, -40, 0, () => { const d = `M-40 ${10 - k * 14} V${-46 - k * 14} a40 40 0 0 1 80 0 V${k > 0.02 ? -20 - k * 14 : 10}`; h.path(d, 'ink', 25); h.path(d, 'back', 20); }); h.box(-70, -4, 140, 104, 16, 'card'); h.path('M-52 82 h30 M-52 14 h16', 'line'); h.z(0.8, () => { h.dot(0, 38, 12, 'tone'); h.path('M-5 42 h10 l5 30 h-20 Z', 'tone'); }); },
  // the job: a shield, and the check that goes onto it
  shield: (h, a) => { h.path('M0 -106 C34 -84 62 -78 92 -76 V-8 C92 52 50 86 0 108 C-50 86 -92 52 -92 -8 V-76 C-62 -78 -34 -84 0 -106 Z', 'card'); h.z(0.5, () => h.path('M0 -80 C26 -64 46 -58 70 -56 V-8 C70 38 38 64 0 82 C-38 64 -70 38 -70 -8 V-56 C-46 -58 -26 -64 0 -80 Z', 'wash')); h.z(1.1, () => { const n = clamp(a * 5 - 0.8) * 2, p = n <= 1 ? `L${mix(-34, -8, n)} ${mix(4, 30, n)}` : `L-8 30 L${mix(-8, 40, n - 1)} ${mix(30, -28, n - 1)}`; if (n > 0) h.path(`M-34 4 ${p}`, 'mark', 9); }); },
  certificate: (h, a) => { h.box(-130, -88, 260, 176, 10, 'card'); h.path('M-114 -72 h228 v144 h-228 Z', 'back'); slots(h, -86, -40, [92, 150, 128, 104], 22, a * 4 + 0.4); h.z(1.1, () => { const r = ease(a * 5 - 0.6); if (r <= 0) return; h.path(`M62 44 l-8 ${54 * r} l20 -13 l20 13 l-8 ${-54 * r} Z`, 'card'); h.dot(74, 38, 26 * r, 'tone'); h.dot(74, 38, 15 * r, 'card'); }); },
  trophy: (h) => { h.path('M-60 -76 h-24 q-14 0 -12 18 q6 40 46 44 M60 -76 h24 q14 0 12 18 q-6 40 -46 44', 'ink'); h.path('M-9 22 h18 v38 h-18 Z', 'card'); h.box(-48, 58, 96, 34, 7, 'card'); h.path('M-28 75 h56', 'line'); h.path('M-64 -96 H64 V-46 C64 4 34 26 0 30 C-34 26 -64 4 -64 -46 Z', 'card'); h.z(0.8, () => h.word('1', 0, -34, 82)); },
  // a web contest: the same globe that stands for the internet in How I work, turning
  globe: (h, a) => { h.dot(0, 0, 96, 'card'); h.path('M-96 0 H96 M-84 -46 H84 M-84 46 H84', 'line'); [0, 1, 2].forEach((i) => h.dot(0, 0, 96 * Math.abs(cos(a * 2.2 + (i * PI) / 3)), 'line', 96)); h.dot(0, 0, 96, 'ink'); h.z(1.2, () => { const t = a * 5 - 0.6; h.dot(cos(t) * 62, sin(t * 1.3) * 46, 9, 'tone'); }); },
  // what comes next: a graduation cap, and a door that opens
  cap: (h, a) => { h.path('M-68 -4 V46 C-68 76 68 76 68 46 V-4 Z', 'card'); h.z(0.7, () => { h.path('M0 -78 L134 -26 L0 26 L-134 -26 Z', 'card'); h.dot(0, -26, 5, 'ink'); }); h.z(1.2, () => { const s = sin(a * 11) * 7 * (1 - a); h.path(`M0 -26 L92 2 Q${96 + s} 30 ${92 + s} 58`, 'mark', 4); h.box(84 + s, 56, 16, 28, 5, 'tone'); }); },
  door: (h, a) => { const k = ease(a * 2.4 - 0.2), x = mix(56, -14, k), d = 13 * k; h.path('M-104 102 H104', 'line'); h.box(-72, -104, 144, 206, 9, 'card'); h.path('M-56 -88 H56 V102 H-56 Z', 'wash'); h.z(0.5, () => { h.path(`M-56 -88 L${x} ${-88 - d} V${102 + d} L-56 102 Z`, 'card'); const m = (x + 56) / 112, p = (y: number, t: number) => `M${-56 + 112 * m * 0.2} ${y} H${-56 + 112 * m * 0.8} V${y + t} H${-56 + 112 * m * 0.2} Z`; h.path(p(-66, 58) + p(16, 62), 'back'); h.dot(x - 14 * m, 6, 5.5, 'tone', 5.5); }); },
};

// size: pixels for 100 units of a drawing. lean: how far the layers slide, from -1 to 1 each way. drawn: how much of every outline is done
export function drawing(g: CanvasRenderingContext2D, d: Drawing, a: number, o: { x: number; y: number; size: number; lean: [number, number]; drawn: number } & Tones) {
  const css = (c: RGB, k = 1) => `rgba(${c.join(',')},${k})`, full = clamp(o.drawn * 1.7 - 0.6);
  const put = (p: Path2D, s: Look, w?: number) => {
    if (s === 'card' || s === 'tone' || s === 'wash') { g.fillStyle = css(s === 'card' ? o.card : o.tone, full * (s === 'wash' ? 0.2 : 1)); g.fill(p); }
    if (s === 'tone' || s === 'wash' || o.drawn <= 0) return;
    g.strokeStyle = css(s === 'mark' ? o.tone : s === 'line' || s === 'back' ? o.rule : o.ink, s === 'back' && !w ? 0.75 : 1);
    if (s === 'back' && w) g.strokeStyle = css(o.card);
    g.lineWidth = w ?? (s === 'back' ? 1.8 : s === 'line' ? 2.6 : 2.8); g.setLineDash(o.drawn < 1 ? [900 * o.drawn, 900] : []); g.stroke(p);
  };
  const hand: Hand = {
    z(k, f) { g.save(); g.translate(k * o.lean[0] * 9, k * o.lean[1] * 7); f(); g.restore(); },
    turn(r, x, y, f) { g.save(); g.translate(x, y); g.rotate(r); g.translate(-x, -y); f(); g.restore(); },
    clip(p, f) { g.save(); g.clip(new Path2D(p)); f(); g.restore(); },
    box(x, y, w, h, r, s) { const p = new Path2D(); p.roundRect(x, y, w, h, r); put(p, s); },
    dot(x, y, r, s, ry = r) { const p = new Path2D(); p.ellipse(x, y, max(0.1, r), max(0.1, ry), 0, 0, PI * 2); put(p, s); },
    path(p, s, w) { put(new Path2D(p), s, w); },
    word(t, x, y, px) { g.fillStyle = css(o.tone, full); g.font = `400 ${px}px "Instrument Serif", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); },
  };
  g.save(); g.translate(o.x, o.y); g.scale(o.size / 100, o.size / 100); g.lineJoin = g.lineCap = 'round'; d(hand, a); g.restore();
}
