// All sound is made here with Web Audio; there are no sound files. Silent until the visitor turns something on.
import { store } from './ui';
let ctx: AudioContext | null = null, master: GainNode, tape: GainNode, meter: AnalyserNode, noiseBuf: AudioBuffer;
// remembered from the last visit. A browser stays silent until the first click or key, so nothing is started before that
let muted = store.get('sound') !== '1'; const allowed = () => navigator.userActivation?.hasBeenActive ?? true; const heard = new Uint8Array(32);
export const TAPES = [
  { name: 'Night shift', bpm: 72, chords: [[50, 57, 60, 64, 65], [43, 53, 57, 59, 64], [48, 55, 59, 62, 64], [45, 52, 55, 60, 64]], lead: [76, 74, 72, 69, 67, 72, 74, 79], swing: 0.16 },
  { name: 'Canal road', bpm: 84, chords: [[45, 55, 60, 64, 71], [41, 53, 57, 60, 67], [48, 55, 60, 64, 67], [43, 50, 59, 62, 69]], lead: [72, 71, 67, 64, 69, 67, 64, 62], swing: 0.1 },
  { name: 'First monsoon', bpm: 64, chords: [[53, 57, 60, 64, 67], [52, 55, 59, 62, 67], [50, 57, 60, 65, 69], [48, 55, 59, 64, 67]], lead: [79, 76, 72, 74, 71, 69, 72, 67], swing: 0.2 },
];
export const deck = { on: false, tape: 0 }; let next = 0, beat = 0, timer = 0, crackle: AudioBufferSourceNode | null = null; const subs = new Set<() => void>();
export const onDeck = (f: () => void) => { subs.add(f); return () => subs.delete(f); }; const told = () => subs.forEach((f) => f());
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
function up() {
  if (ctx) { void ctx.resume(); return ctx; }
  ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = vol.v; const lim = ctx.createDynamicsCompressor(); master.connect(lim).connect(ctx.destination);
  tape = ctx.createGain(); tape.gain.value = 0.5; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3400; meter = ctx.createAnalyser(); meter.fftSize = 64; tape.connect(lp).connect(meter).connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return ctx;
}
function tone(f: number, t: number, len: number, vol: number, o: { type?: OscillatorType; to?: AudioNode; attack?: number; slide?: number; cut?: number } = {}) {
  const c = ctx!, a = c.createOscillator(), g = c.createGain(); a.type = o.type ?? 'sine'; a.frequency.setValueAtTime(f, t); if (o.slide) a.frequency.exponentialRampToValueAtTime(o.slide, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (o.attack ?? 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  if (o.cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = o.cut; a.connect(q).connect(g); } else a.connect(g); g.connect(o.to ?? master); a.start(t); a.stop(t + len + 0.05);
}
function hiss(t: number, len: number, vol: number, freq: number, type: BiquadFilterType, to: AudioNode, q = 0.8) { const c = ctx!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(g).connect(to); s.start(t, Math.random()); s.stop(t + len + 0.02); }

type Sfx = 'menu' | 'nav' | 'ding' | 'warn' | 'balloon' | 'logon' | 'logoff' | 'recycle' | 'mini' | 'restore' | 'bump' | 'flip' | 'bell' | 'card' | 'click' | 'open' | 'close' | 'key' | 'quack' | 'lamp' | 'ring' | 'pin' | 'drop' | 'win' | 'lose' | 'paper' | 'drawer' | 'boot' | 'error' | 'eat';
export function sfx(n: Sfx) {
  if (muted || !allowed()) return; const c = up(), t = c.currentTime + 0.005;
  switch (n) {
    case 'click': hiss(t, 0.03, 0.18, 2600, 'bandpass', master, 2); break; case 'key': hiss(t, 0.035, 0.16, 1700 + Math.random() * 900, 'bandpass', master, 1.6); tone(170, t, 0.03, 0.06); break;
    case 'open': tone(330, t, 0.12, 0.07, { type: 'triangle' }); tone(494, t + 0.05, 0.16, 0.07, { type: 'triangle' }); break; case 'close': tone(440, t, 0.1, 0.06, { type: 'triangle' }); tone(294, t + 0.05, 0.14, 0.06, { type: 'triangle' }); break;
    case 'lamp': hiss(t, 0.025, 0.3, 1500, 'bandpass', master, 3); tone(1100, t, 0.02, 0.08, { type: 'square' }); break; case 'paper': hiss(t, 0.22, 0.12, 3200, 'highpass', master); break;
    case 'quack': for (const [d, f] of [[0, 520], [0.13, 480]]) { tone(f, t + d, 0.11, 0.16, { type: 'sawtooth', slide: f * 0.62, cut: 1500 }); } break;
    case 'ring': for (let i = 0; i < 12; i++) tone(i % 2 ? 1320 : 1660, t + i * 0.045, 0.06, 0.07, { type: 'triangle' }); break;
    case 'pin': hiss(t, 0.02, 0.35, 3800, 'bandpass', master, 5); tone(2100, t, 0.05, 0.05); break; case 'drop': tone(420, t, 0.12, 0.09, { type: 'square', slide: 130, cut: 1200 }); break;
    case 'win': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.09, 0.3, 0.1, { type: 'triangle' })); break; case 'lose': [330, 262, 196].forEach((f, i) => tone(f, t + i * 0.13, 0.28, 0.1, { type: 'triangle' })); break;
    case 'drawer': hiss(t, 0.35, 0.16, 500, 'lowpass', master); break; case 'error': tone(220, t, 0.16, 0.1, { type: 'square', cut: 900 }); break; case 'eat': tone(660, t, 0.07, 0.08, { type: 'square', slide: 990, cut: 2500 }); break;
    case 'menu': hiss(t, 0.02, 0.07, 3200, 'bandpass', master, 2); break; case 'nav': hiss(t, 0.03, 0.2, 2200, 'bandpass', master, 3); hiss(t + 0.045, 0.02, 0.1, 2900, 'bandpass', master, 3); break;
    case 'ding': tone(988, t, 0.5, 0.09); tone(1976, t, 0.25, 0.03); break; case 'warn': tone(587, t, 0.22, 0.09, { type: 'triangle' }); tone(440, t + 0.12, 0.4, 0.09, { type: 'triangle' }); break; case 'balloon': tone(1175, t, 0.09, 0.05); tone(1568, t + 0.07, 0.18, 0.05); break;
    case 'logon': [392, 523.3, 659.3, 784, 1046.5].forEach((f, i) => { tone(f, t + i * 0.11, 1.1, 0.06, { type: 'triangle', attack: 0.02 }); tone(f / 2, t + i * 0.11, 1.4, 0.04); }); break; case 'logoff': [784, 659.3, 523.3, 392].forEach((f, i) => tone(f, t + i * 0.13, 0.9, 0.06, { type: 'triangle', attack: 0.02 })); break;
    case 'recycle': for (let i = 0; i < 6; i++) hiss(t + i * 0.045 + Math.random() * 0.02, 0.09, 0.14, 1500 + Math.random() * 2600, 'bandpass', master, 1.2); break; case 'mini': tone(660, t, 0.12, 0.04, { slide: 330 }); break; case 'restore': tone(330, t, 0.12, 0.04, { slide: 660 }); break;
    case 'bump': tone(520 + Math.random() * 160, t, 0.09, 0.1, { type: 'square', cut: 2400 }); hiss(t, 0.04, 0.1, 2400, 'bandpass', master); break; case 'flip': hiss(t, 0.03, 0.22, 900, 'bandpass', master, 2); tone(150, t, 0.05, 0.1); break; case 'bell': tone(1318, t, 0.35, 0.09); tone(2637, t, 0.2, 0.04); break; case 'card': hiss(t, 0.05, 0.13, 4200, 'highpass', master); break;
    case 'boot': hiss(t, 0.5, 0.05, 300, 'lowpass', master); [293.7, 440, 554.4, 740].forEach((f, i) => tone(f, t + 0.12 + i * 0.14, 1.3, 0.07, { type: 'triangle', attack: 0.03 })); break;
  }
}
// ---- the tape deck: soft chords, bass, brushed drums and a sparse tune, written bar by bar as it plays
function bar() {
  const c = ctx!; const T = TAPES[deck.tape], s = 60 / T.bpm; while (next < c.currentTime + 0.35) {
    const b = beat % 4, ch = T.chords[Math.floor(beat / 4) % T.chords.length], t = next, w = () => (Math.random() - 0.5) * 0.02;
    if (b === 0) { ch.forEach((n, i) => { const at = t + i * 0.018 + 0.01; tone(hz(n), at, s * 4.2, 0.075, { attack: 0.03, to: tape }); tone(hz(n), at, s * 3.2, 0.028, { type: 'triangle', attack: 0.02, to: tape, cut: 1100 }); tone(hz(n) * 2.003, at, s * 1.6, 0.012, { to: tape }); }); }
    if (b === 0 || (b === 2 && Math.random() < 0.7)) tone(hz(ch[0] - 12), t, s * 1.5, 0.2, { type: 'triangle', attack: 0.012, to: tape, cut: 420 });
    if (b === 0 || b === 2) tone(118, t, 0.2, 0.32, { slide: 44, to: tape }); if (b === 1 || b === 3) hiss(t + w(), 0.16, 0.12, 1700, 'bandpass', tape, 0.7);
    for (const o of [0, 0.5 + T.swing]) hiss(t + o * s, 0.045, o ? 0.035 : 0.055, 7500, 'highpass', tape); if (Math.random() < 0.34) { const n = T.lead[Math.floor(Math.random() * T.lead.length)]; tone(hz(n), t + (Math.random() < 0.5 ? 0 : 0.5 + T.swing) * s, s * 1.7, 0.055, { type: 'triangle', attack: 0.015, to: tape, cut: 1800 }); }
    beat++; next += s;
  }
}
// chords go through the tape filter too
export function play(on: boolean, which = deck.tape) {
  deck.tape = (which + TAPES.length) % TAPES.length; clearInterval(timer); if (crackle) { crackle.stop(); crackle = null; } deck.on = on; store.set('tape', `${deck.tape},${on ? 1 : 0}`);
  if (on) { muted = false; store.set('sound', '1'); const c = up(); next = c.currentTime + 0.08; beat = 0; crackle = c.createBufferSource(); const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() - 0.5) * 0.012 + (Math.random() < 0.00016 ? (Math.random() - 0.5) * 0.6 : 0); crackle.buffer = b; crackle.loop = true; crackle.connect(tape); crackle.start(); timer = window.setInterval(bar, 120); bar(); }
  told();
}
export const sound = { get on() { return !muted; }, set(on: boolean) { muted = !on; store.set('sound', on ? '1' : '0'); if (on) { up(); sfx('click'); } else if (deck.on) play(false); told(); } };
export function levels() { if (!deck.on || !ctx) return null; meter.getByteFrequencyData(heard); return heard; }
export const vol = { v: Math.max(0, Math.min(1, Number(store.get('vol') ?? 0.55) || 0)), get() { return vol.v; }, set(x: number) { vol.v = x; store.set('vol', String(x)); if (ctx) master.gain.value = x; } };
export const level = () => { const l = levels(); if (!l) return 0; let s = 0; for (let i = 1; i < 12; i++) s += l[i]; return 0.15 + s / 11 / 255; };
// a tape that was playing when the visitor left goes on with their first click
{ const [i, on] = (store.get('tape') ?? '0,0').split(',').map(Number); deck.tape = i >= 0 && i < TAPES.length ? i : 0; if (on && !muted) { const go = () => { removeEventListener('pointerup', go, true); removeEventListener('keyup', go, true); if (!deck.on && !muted) play(true); }; addEventListener('pointerup', go, true); addEventListener('keyup', go, true); } }
