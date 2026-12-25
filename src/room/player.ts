// The cassette player. The songs come from Spotify's own web player (its documented iFrame API): sound only, a small card with the cover, no
// video. Visitors who are not signed in to Spotify hear its 30 second previews, and signed in ones hear what their account allows.
// A song that is already loaded starts at once, so the first song of every tape on the desk waits ready, and so does the one after the one
// that is playing. A song that does not play is skipped; when none does, the computer's own tapes (audio.ts) take over.
import { h, store } from './ui';
import { CASSETTES, type Song } from './tapes';
import { play as ownTape, deck, sound, mix, vol, onDeck } from './audio';

interface Controller { play(): void; pause(): void; resume(): void; restart(): void; destroy(): void; addListener(e: string, f: (d: { data: { isPaused: boolean; duration: number; position: number } }) => void): void }
interface Api { createController(el: HTMLElement, o: { uri: string; width: string; height: string }, f: (c: Controller) => void): void }
interface Card { id: string; el: HTMLElement; c: Controller | null; ready: boolean; going: boolean; over: boolean; far: number; dead: boolean }
const SRC = 'https://open.spotify.com/embed/iframe-api/v1', KEEP = 7;
const subs = new Set<() => void>(), told = () => subs.forEach((f) => f());
const saver = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
let api: Promise<Api> | null = null, host: HTMLElement | null = null, cards: Card[] = [], wait = 0, bad = 0, playing: Card | null = null;

export const tape = {
  n: -1, song: 0, on: false, note: '',
  get list() { return CASSETTES.filter((c, i) => !c.hidden || tape.owned || i === tape.n); }, get owned() { return store.get('tape-found') === '1'; }, get cassette() { return CASSETTES[tape.n]; }, get now(): Song | undefined { return CASSETTES[tape.n]?.songs[tape.song]; },
  watch(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  // where the cards live, for as long as the page is open: that is why a song goes on when its window is put away
  home(el: HTMLElement) { host = el; },
  // put a tape in
  open(n: number, song = 0) { tape.n = n; tape.song = song; tape.note = ''; bad = 0; if (CASSETTES[n].hidden) store.set('tape-found', '1'); start(); },
  go(d: number) { const S = CASSETTES[tape.n]?.songs; if (!S) return; tape.song = (tape.song + d + S.length) % S.length; tape.note = ''; start(); },
  toggle() { if (tape.n < 0) return; if (!playing) { start(); return; } if (tape.on) { playing.c?.pause(); tape.on = false; } else { voice(); playing.c?.resume(); tape.on = true; } told(); },
  stop() { hush(); tape.n = -1; tape.on = false; tape.note = ''; told(); },
  // have the first song of every tape ready, silent, before anybody asks for one
  warm() { if (!host || saver()) return; CASSETTES.forEach((c) => { if (!c.hidden) card(c.songs[0]); }); },
  pause() { if (tape.on) tape.toggle(); },
};
const getApi = () => (api ??= new Promise<Api>((ok, no) => {
  (window as unknown as { onSpotifyIframeApiReady: (a: Api) => void }).onSpotifyIframeApiReady = ok;
  const s = h('script', { src: SRC, async: true }) as HTMLScriptElement; s.onerror = () => { api = null; s.remove(); no(new Error('Spotify did not load')); }; document.head.append(s);
}));
function drop(k: Card) { k.dead = true; if (playing === k) playing = null; try { k.c?.destroy(); } catch { /* already gone */ } k.el.remove(); cards = cards.filter((x) => x !== k); }
function hush() { clearTimeout(wait); if (playing) { playing.c?.pause(); playing = null; } }
function voice() { if (deck.on) ownTape(false); if (!sound.on) sound.set(true); }
// the card of a song, loaded when it is not there yet. The ones used longest ago make room
function card(s: Song): Card {
  const had = cards.find((k) => k.id === s.id); if (had) return had;
  const k: Card = { id: s.id, el: h('div.song', null, h('div')), c: null, ready: false, going: false, over: false, far: 0, dead: false }; cards.push(k); host!.append(k.el);
  for (const old of cards.filter((x) => x !== k && x !== playing && !CASSETTES.some((c) => !c.hidden && c.songs[0].id === x.id))) { if (cards.length <= KEEP) break; drop(old); }
  getApi().then((a) => { if (k.dead) return; a.createController(k.el.firstElementChild as HTMLElement, { uri: `spotify:track:${s.id}`, width: '100%', height: '100%' }, (c) => {
    if (k.dead) { c.destroy(); return; } k.c = c; k.el.querySelector('iframe')?.setAttribute('title', `${s.title}, ${s.by} (Spotify)`);
    c.addListener('ready', () => { k.ready = true; if (playing === k && tape.on) c.play(); });
    c.addListener('playback_update', ({ data: d }) => update(k, d));
  }); }).catch(() => { if (playing === k) fail(true); });
  return k;
}
function start() {
  const s = tape.now; if (!s || !host) { told(); return; } hush(); voice(); const k = card(s); playing = k; k.far = 0; k.going = false; tape.on = true; cards.forEach((x) => x.el.classList.toggle('on', x === k));
  if (k.ready) { if (k.over) k.c!.restart(); else k.c!.play(); } k.over = false;
  // nothing heard: Spotify never came, or the browser wants a press in the card itself. A song that is still loading gets more time
  const look = (again: boolean) => { if (playing !== k || !tape.on || k.far) return; if ((k.going || !k.ready) && again) { wait = window.setTimeout(look, 12000, false); return; } if (k.going || !k.ready) { fail(); return; } tape.on = false; tape.note = 'Your browser waits for you: press play on the card.'; told(); };
  wait = window.setTimeout(look, 7000, true); told();
}
function update(k: Card, d: { isPaused: boolean; duration: number; position: number }) {
  if (k !== playing) { if (!d.isPaused && tape.n >= 0 && d.position > 0) k.c?.pause(); return; }
  // the end of a preview is reported as a last position, not as a pause
  if (k.far > 1500 && d.duration > 0 && d.position >= d.duration - 200) { k.over = true; tape.go(1); return; }
  if (!d.isPaused) k.going = true;
  if (!d.isPaused && d.position > 0) { if (!k.far) { bad = 0; clearTimeout(wait); tape.note = ''; const S = tape.cassette.songs; if (!saver()) card(S[(tape.song + 1) % S.length]); } k.far = Math.max(k.far, d.position); if (!tape.on) { tape.on = true; } told(); return; }
  if (!d.isPaused || !k.far) return;
  if (d.position === 0 || (d.duration > 0 && d.position >= d.duration - 600)) { k.over = true; tape.go(1); return; } // the song is over
  if (tape.on) { tape.on = false; told(); } // paused on the card
}
// this one does not play here: the next one, and in the end the computer's own tape
function fail(all = false) {
  const S = CASSETTES[tape.n]?.songs; if (!S) return; if (!all && ++bad < Math.min(3, S.length)) { const was = tape.now!.title; tape.song = (tape.song + 1) % S.length; start(); tape.note = `${was} does not play here, so this is the next one.`; told(); return; }
  hush(); tape.n = -1; tape.on = false; tape.note = 'That tape does not play here. This one is made by your browser instead.'; ownTape(true, 0); told();
}
// Spotify's card has no volume control for other pages, but silence is silence
const quiet = () => { if (tape.on && (!sound.on || vol.get() * mix.v.tape === 0)) tape.pause(); }; mix.on(quiet); onDeck(quiet);
