// The cassette player. A song with a file (tapes.ts) plays from this site: whole, at once, with the volume of the computer. A tape without
// files plays the room's own music, which the browser writes while it plays (audio.ts), and its songs are links to the real thing.
import { CASSETTES, type Song } from './tapes';
import { play as ownTape, deck, sound, mix, vol, onDeck, TAPES } from './audio';

const subs = new Set<() => void>(), told = () => subs.forEach((f) => f());
const el = new Audio(); el.preload = 'auto'; let from = '';

export const tape = {
  n: -1, song: 0, on: false, note: '',
  // the tape from the drawer is never listed: it only plays from the drawer
  get list() { return CASSETTES.filter((c) => !c.hidden); }, get cassette() { return CASSETTES[tape.n]; }, get now(): Song | undefined { return CASSETTES[tape.n]?.songs[tape.song]; },
  // is a real song on, or the room's own music?
  get real() { return !!tape.now?.file; },
  watch(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  // put a tape in. Without a song: its first one that has a file
  open(n: number, song?: number) { tape.n = n; tape.song = song ?? Math.max(0, CASSETTES[n].songs.findIndex((s) => s.file)); start(); },
  go(d: number) {
    const S = CASSETTES[tape.n]?.songs; if (!S) return;
    if (!S.some((s) => s.file)) { const L = tape.list, i = L.indexOf(CASSETTES[tape.n]); tape.open(CASSETTES.indexOf(L[(i + d + L.length) % L.length])); return; }
    do tape.song = (tape.song + d + S.length) % S.length; while (!S[tape.song].file); start();
  },
  toggle() { if (tape.n < 0) return; if (tape.on) { tape.on = false; if (tape.real) el.pause(); else ownTape(false); told(); } else start(true); },
  stop() { el.pause(); if (tape.n >= 0 && !tape.real && deck.on) ownTape(false); tape.n = -1; tape.on = false; tape.note = ''; told(); },
  pause() { if (tape.on) tape.toggle(); },
};
const loud = () => { el.volume = Math.min(1, vol.get() * mix.v.tape); };
function start(goOn = false) {
  const s = tape.now; if (!s) return; tape.note = ''; tape.on = true; if (!sound.on) sound.set(true);
  if (!s.file) { el.pause(); ownTape(true, tape.n % TAPES.length); tape.on = true; told(); return; }
  if (deck.on) ownTape(false); tape.on = true; if (from !== s.file) { from = s.file; el.src = s.start ? `${s.file}#t=${s.start}` : s.file; } else if (!goOn) el.currentTime = s.start ?? 0;
  loud(); el.play().catch((e: Error) => { if (e.name === 'AbortError') return; tape.on = false; tape.note = 'This song does not load right now.'; told(); }); told();
}
el.addEventListener('ended', () => tape.go(1));
const follow = () => { loud(); if (tape.on && tape.real && !sound.on) tape.pause(); }; mix.on(follow);
onDeck(() => { follow(); if (tape.n >= 0 && !tape.real && tape.on !== deck.on) { tape.on = deck.on; told(); } });
