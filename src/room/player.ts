// The cassette player. The songs come from Spotify's own web player: one small card per song, sound and cover, no video and no login needed.
// Visitors who are not signed in to Spotify hear its 30 second previews; signed in ones hear what their account allows.
// Spotify's helper script is left out on purpose: it needs eval, which this site's policy forbids. The card is spoken to directly with the
// same few messages, so none of their code runs in this page. A card that is already loaded starts at once: the first song of every tape is
// fetched while the room is idle, and the next song while one plays. A song that does not play is skipped; when none does, the
// room's own music (audio.ts) takes over.
import { h } from './ui';
import { CASSETTES, type Song } from './tapes';
import { play as ownTape, deck, sound, mix, vol, onDeck } from './audio';

interface Card { id: string; el: HTMLElement; f: HTMLIFrameElement; ready: boolean; going: boolean; over: boolean; far: number }
interface State { isPaused: boolean; duration: number; position: number }
const HOST = 'https://open.spotify.com', KEEP = 6;
const subs = new Set<() => void>(), told = () => subs.forEach((f) => f()), clocks = new Set<(k: number) => void>();
const saver = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
// Brave asks the visitor to install a DRM add-on as soon as a page may use one. The previews do not need it, so there it is not allowed to
const ALLOW = 'brave' in navigator ? 'autoplay' : 'autoplay; encrypted-media';
let host: HTMLElement | null = null, cards: Card[] = [], wait = 0, slow = 0, bad = 0, playing: Card | null = null;

export const tape = {
  n: -1, song: 0, on: false, note: '',
  // the tape from the drawer is never listed: it only plays from the drawer
  get list() { return CASSETTES.filter((c) => !c.hidden); }, get cassette() { return CASSETTES[tape.n]; }, get now(): Song | undefined { return CASSETTES[tape.n]?.songs[tape.song]; },
  watch(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  // where the cards live for as long as the page is open: that is why a song goes on when its window is made small
  mount(el: HTMLElement) { host = el; },
  // put a tape in
  open(n: number, song = 0) { tape.n = n; tape.song = song; tape.note = ''; bad = 0; start(); },
  go(d: number) { const S = CASSETTES[tape.n]?.songs; if (!S) return; tape.song = (tape.song + d + S.length) % S.length; tape.note = ''; start(); },
  toggle() {
    if (tape.n < 0) return; if (!playing) { start(); return; }
    if (tape.on) { tape.on = false; say(playing, 'pause'); } else { voice(); tape.on = true; say(playing, playing.over ? 'play_from_start' : 'resume'); playing.over = false; } told();
  },
  stop() { hush(); tape.n = -1; tape.on = false; tape.note = ''; told(); },
  pause() { if (tape.on) tape.toggle(); },
  // the stop key: the tape stays in, and starts from the top next time
  halt() { tape.pause(); if (playing) playing.over = true; clocks.forEach((f) => f(0)); },
};
// where the song is, in milliseconds: what Spotify last said, and the time since then. -1 while nothing is heard (loading, paused, over)
let said = 0, saidAt = 0, runs = false; export const place = (now = performance.now()) => (tape.on && runs && playing?.far && now - saidAt < 4000 ? said + now - saidAt : -1);
// how far the song is, 0 to 1
export const onTime = (f: (k: number) => void) => { clocks.add(f); };
// have the first song of every tape ready, silent, before anybody asks for one
// One after the other: four at once get in each other's way and all of them are late
let queue: Song[] | null = null; const more = () => { const s = queue?.shift(); if (s) { if (cards.some((k) => k.id === s.id)) more(); else card(s); } };
export const dial = () => { if (queue || !host || saver()) return; queue = CASSETTES.filter((c) => !c.hidden).map((c) => c.songs[0]); more(); };

const say = (k: Card, command: 'play' | 'play_from_start' | 'pause' | 'resume' | 'load_complete_ack') => k.f.contentWindow?.postMessage({ command }, HOST);
function hush() { clearTimeout(wait); if (playing) { say(playing, 'pause'); playing = null; } }
function voice() { if (deck.on) ownTape(false); if (!sound.on) sound.set(true); }
// the card of a song, loaded when it is not there yet. The ones used longest ago make room
function card(s: Song): Card {
  const had = cards.find((k) => k.id === s.id); if (had) return had;
  const f = h('iframe', { src: `${HOST}/embed/track/${s.id}?utm_source=iframe-api`, title: `${s.title}, ${s.by} (Spotify)`, allow: ALLOW }) as HTMLIFrameElement;
  const k: Card = { id: s.id, el: h('div.song', null, f), f, ready: false, going: false, over: false, far: 0 }; cards.push(k); host!.append(k.el);
  for (const old of cards.filter((x) => x !== k && x !== playing && !CASSETTES.some((c) => !c.hidden && c.songs[0].id === x.id))) { if (cards.length <= KEEP) break; old.el.remove(); cards = cards.filter((x) => x !== old); }
  return k;
}
function start() {
  const s = tape.now; if (!s || !host) { told(); return; } hush(); voice(); const k = card(s); playing = k; runs = false; k.far = 0; k.going = false; tape.on = true; cards.forEach((x) => x.el.classList.toggle('on', x === k)); clocks.forEach((f) => f(0));
  if (k.ready) say(k, k.over ? 'play_from_start' : 'play'); k.over = false;
  // a slow connection should look like one
  clearTimeout(slow); slow = window.setTimeout(() => { if (playing === k && tape.on && !k.far && !tape.note) { tape.note = 'Loading the song…'; told(); } }, 900);
  // nothing heard: Spotify never came, or the browser wants a press in the card itself. A song that is still loading gets more time
  const look = (again: boolean) => { if (playing !== k || !tape.on || k.far) return; if ((k.going || !k.ready) && again) { wait = window.setTimeout(look, 12000, false); return; } if (k.going || !k.ready) { fail(); return; } tape.on = false; tape.note = 'Your browser waits for you: press play on the card.'; told(); };
  wait = window.setTimeout(look, 7000, true); told();
}
function update(k: Card, d: State) {
  if (k !== playing) { if (!d.isPaused && tape.n >= 0 && d.position > 0) say(k, 'pause'); return; }
  { const now = performance.now(), guess = place(now), off = d.position - guess; said = guess >= 0 && !d.isPaused && Math.abs(off) < 250 ? guess + off * 0.25 : d.position; saidAt = now; runs = !d.isPaused; } // a message that was a little late does not make the beat stumble
  // the end of a preview is reported as a last position, not as a pause
  if (k.far > 1500 && d.duration > 0 && d.position >= d.duration - 200) { k.over = true; tape.go(1); return; }
  if (!d.isPaused) k.going = true; if (d.duration > 0 && tape.on) clocks.forEach((f) => f(d.position / d.duration));
  if (!d.isPaused && d.position > 0) { if (!k.far) { bad = 0; clearTimeout(wait); tape.note = ''; const S = tape.cassette.songs; if (!saver()) card(S[(tape.song + 1) % S.length]); told(); } k.far = Math.max(k.far, d.position); if (!tape.on && !k.over) { tape.on = true; told(); } return; }
  if (!d.isPaused || !k.far || k.over) return;
  if (tape.on && (d.position === 0 || (d.duration > 0 && d.position >= d.duration - 600))) { k.over = true; tape.go(1); return; } // the song is over
  if (tape.on) { tape.on = false; told(); } // paused on the card
}
addEventListener('message', (e) => {
  if (e.origin !== HOST) return; const k = cards.find((x) => x.f.contentWindow === e.source), m = e.data as { type?: string; payload?: State } | null; if (!k || !m || typeof m !== 'object') return;
  if (m.type === 'ready') { say(k, 'load_complete_ack'); if (!k.ready) { k.ready = true; if (playing === k && tape.on) say(k, 'play'); more(); } } else if (m.type === 'playback_update' && m.payload) update(k, m.payload);
});
// this one does not play here: the next one, and in the end the room's own music
function fail() {
  const S = CASSETTES[tape.n]?.songs; if (!S) return; if (++bad < Math.min(3, S.length)) { const was = tape.now!.title; tape.song = (tape.song + 1) % S.length; start(); tape.note = `${was} does not play here, so this is the next one.`; told(); return; }
  hush(); tape.n = -1; tape.on = false; tape.note = 'Spotify does not play here, so the room plays its own music.'; ownTape(true, 0); told();
}
// Spotify's card has no volume control for other pages, but silence is silence
const quiet = () => { if (tape.on && (!sound.on || vol.get() * mix.v.tape === 0)) tape.pause(); }; mix.on(quiet); onDeck(quiet);
