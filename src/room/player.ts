// The cassette player. A song plays as its official 30 second clip, straight from Apple Music (tapes.ts), or whole when it has a file of its own.
// A tape without either plays the room's own music, which the browser writes while it plays (audio.ts).
import { CASSETTES, songSrc, type Song } from './tapes';
import { play as ownTape, deck, sound, mix, vol, onDeck, TAPES } from './audio';

const subs = new Set<() => void>(), told = () => subs.forEach((f) => f());
const el = new Audio(); el.preload = 'none'; let from = '';

export const tape = {
  n: -1, song: 0, on: false, note: '',
  // the tape from the drawer is never listed: it only plays from the drawer
  get list() { return CASSETTES.filter((c) => !c.hidden); }, get cassette() { return CASSETTES[tape.n]; }, get now(): Song | undefined { return CASSETTES[tape.n]?.songs[tape.song]; },
  // is a real song on, or the room's own music?
  get real() { return !!songSrc(tape.now); },
  watch(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  // put a tape in. Without a song: its first one that has a file
  open(n: number, song?: number) { tape.n = n; tape.song = song ?? Math.max(0, CASSETTES[n].songs.findIndex((s) => songSrc(s))); start(); },
  go(d: number) {
    const S = CASSETTES[tape.n]?.songs; if (!S) return;
    if (!S.some((s) => songSrc(s))) { const L = tape.list, i = L.indexOf(CASSETTES[tape.n]); tape.open(CASSETTES.indexOf(L[(i + d + L.length) % L.length])); return; }
    do tape.song = (tape.song + d + S.length) % S.length; while (!songSrc(S[tape.song])); start();
  },
  toggle() { if (tape.n < 0) return; if (tape.on) { tape.on = false; if (tape.real) el.pause(); else ownTape(false); told(); } else start(true); },
  stop() { el.pause(); if (tape.n >= 0 && !tape.real && deck.on) ownTape(false); tape.n = -1; tape.on = false; tape.note = ''; told(); },
  pause() { if (tape.on) tape.toggle(); },
};
const loud = () => { el.volume = Math.min(1, vol.get() * mix.v.tape); };
function start(goOn = false) {
  const s = tape.now, src = songSrc(s); if (!s) return; tape.note = ''; tape.on = true; dial(); if (!sound.on) sound.set(true);
  if (!src) { el.pause(); ownTape(true, tape.n % TAPES.length); tape.on = true; told(); return; }
  if (deck.on) ownTape(false); tape.on = true; if (from !== src) { from = src; el.src = s.start ? `${src}#t=${s.start}` : src; } else if (!goOn) el.currentTime = s.start ?? 0;
  loud(); el.play().catch((e: Error) => { if (e.name === 'AbortError') return; tape.on = false; tape.note = 'This song does not load right now.'; told(); }); told();
}
el.addEventListener('ended', () => tape.go(1));
// open the connection to Apple before the first press, so a song starts sooner
let dialled = false; export const dial = () => { if (dialled) return; dialled = true; for (const o of ['https://audio-ssl.itunes.apple.com', 'https://is1-ssl.mzstatic.com']) { const l = document.createElement('link'); l.rel = 'preconnect'; l.href = o; document.head.append(l); } };
// how far the song is, 0 to 1
export const onTime = (f: (k: number) => void) => el.addEventListener('timeupdate', () => f(el.duration ? el.currentTime / el.duration : 0));
const follow = () => { loud(); if (tape.on && tape.real && !sound.on) tape.pause(); }; mix.on(follow);
onDeck(() => { follow(); if (tape.n >= 0 && !tape.real && tape.on !== deck.on) { tape.on = deck.on; told(); } });
