// The cassette player. The songs come from YouTube's own embedded player, which has to stay visible and uncovered while it plays, so there is
// one place for it at a time: a small window by the radio, or Media Player on the computer. The player is fetched once, a moment after the room
// opens, and then only changes songs, so a tape starts at once; it plays nothing before somebody presses play. A song that does not play here is skipped; when none does, the computer's own tapes (audio.ts) take over.
import { h, store } from './ui';
import { CASSETTES, type Song } from './tapes';
import { play as ownTape, deck, sound, mix, vol } from './audio';

const HOST = 'https://www.youtube-nocookie.com', subs = new Set<() => void>(), told = () => subs.forEach((f) => f());
let cued = ''; // the song the waiting player already has in it
let frame: HTMLIFrameElement | null = null, host: HTMLElement | null = null, at = 0, wait = 0, hello = 0, heard = false, bad = 0;
export const tape = {
  n: -1, song: 0, on: false, note: '',
  get list() { return CASSETTES.filter((c, i) => !c.hidden || tape.owned || i === tape.n); }, get owned() { return store.get('tape-found') === '1'; }, get cassette() { return CASSETTES[tape.n]; }, get now(): Song | undefined { return CASSETTES[tape.n]?.songs[tape.song]; },
  watch(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  // put a tape in. host is where the picture goes; without one it waits until somebody gives it a place
  open(n: number, song = 0, to: HTMLElement | null = host) { tape.n = n; tape.song = song; tape.note = ''; at = 0; bad = 0; if (CASSETTES[n].hidden) store.set('tape-found', '1'); host = to; start(); },
  go(d: number) { const S = CASSETTES[tape.n]?.songs; if (!S) return; tape.song = (tape.song + d + S.length) % S.length; at = 0; start(); },
  toggle() { if (tape.n < 0) return; if (!frame) { start(); return; } say(tape.on ? 'pauseVideo' : 'playVideo'); },
  // keep: the window only closes, so the player stays in it for the next tape
  stop(keep = false) { if (keep && frame && heard) { clearTimeout(wait); clearTimeout(ask); say('stopVideo'); cued = ''; } else drop(); tape.n = -1; tape.on = false; tape.note = ''; told(); },
  // the player moves house: the same song goes on in the new place, a moment later
  move(to: HTMLElement | null) { const on = tape.on; drop(); host = to; if (to && tape.n >= 0) { if (on) start(); else { tape.on = false; told(); } } },
  // have the player ready in this place, silent, before anybody asks for it
  warm(to: HTMLElement) { if (tape.n >= 0 || (frame && host === to) || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return; drop(); host = to; at = 0; load(CASSETTES[0].songs[0], false); },
  pause() { if (frame && tape.on) say('pauseVideo'); },
};
const say = (func: string, args: unknown[] = []) => frame?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args, id: 1, channel: 'widget' }), HOST);
// the volume control reaches the songs too
const loud = () => say('setVolume', [Math.round(Math.min(1, vol.get() * 1.5) * mix.v.tape * 100)]); mix.on(loud);
let ask = 0; function drop() { clearTimeout(wait); clearTimeout(ask); clearInterval(hello); frame?.remove(); frame = null; heard = false; cued = ''; }
function load(s: Song, play: boolean) {
  frame = h('iframe', { src: `${HOST}/embed/${s.id}?autoplay=${play ? 1 : 0}&enablejsapi=1&playsinline=1&rel=0&start=${Math.floor(at)}&origin=${encodeURIComponent(location.origin)}`, title: `${s.title}, ${s.by} (YouTube)`, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin' });
  cued = s.id; host!.replaceChildren(frame); const f = frame; f.addEventListener('load', () => { let n = 0; clearInterval(hello); hello = window.setInterval(() => { if (heard || ++n > 40) { clearInterval(hello); return; } f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), HOST); }, 250); });
}
// play the song in the player that is already there
function put(s: Song) { if (cued === s.id && !at) say('playVideo'); else say('loadVideoById', [s.id, Math.floor(at)]); cued = ''; frame!.title = `${s.title}, ${s.by} (YouTube)`; loud(); nudge(); }
// the browser may want a press in the picture itself
function nudge() { const f = frame; clearTimeout(ask); ask = window.setTimeout(() => { if (f === frame && !ran && tape.on) { tape.on = false; tape.note = 'Your browser waits for you: press play in the picture.'; told(); } }, 5000); }
function start() {
  const s = tape.now; if (!s || !host) { drop(); told(); return; } if (deck.on) ownTape(false); if (!sound.on) sound.set(true); tape.on = true; ran = false; last = -9; clearTimeout(wait);
  if (frame && frame.parentElement === host && frame.isConnected) { if (heard) put(s); else cued ||= '?'; } else { drop(); load(s, true); cued = ''; }
  if (!heard) wait = window.setTimeout(() => { if (!heard) fail(true); }, 14000); told();
}
// this one does not play here (not available in this country, taken down, or no connection): the next one, and in the end the computer's own tape
function fail(all = false) {
  const S = CASSETTES[tape.n]?.songs; if (!S) return; if (!all && ++bad < S.length) { const was = tape.now!.title; tape.song = (tape.song + 1) % S.length; at = 0; start(); tape.note = `${was} does not play here, so this is the next one.`; told(); return; }
  drop(); tape.n = -1; tape.on = false; tape.note = 'That tape does not play here. This one is made by your browser instead.'; ownTape(true, 0); told();
}
addEventListener('message', (e) => {
  if (e.origin !== HOST || e.source !== frame?.contentWindow || typeof e.data !== 'string') return; let d: { event?: string; info?: unknown }; try { d = JSON.parse(e.data) as typeof d; } catch { return; }
  // asked for while the player was still on its way: a waiting player starts now, one that was loaded to play does so by itself
  if (!heard) { heard = true; for (const k of ['onStateChange', 'onError']) say('addEventListener', [k]); loud(); if (tape.n >= 0 && tape.now) { if (cued) put(tape.now); else nudge(); } }
  const i = d.info as { currentTime?: number; playerState?: number } | number | null; if (d.event === 'onError') { cued = ''; if (tape.n >= 0) fail(); return; } if (tape.n < 0) return;
  if (d.event === 'infoDelivery' && i && typeof i === 'object') { if (typeof i.currentTime === 'number') at = i.currentTime; if (typeof i.playerState === 'number') state(i.playerState); } if (d.event === 'onStateChange' && typeof i === 'number') state(i);
});
let last = -9, ran = false; function state(s: number) { if (s === 1 || s === 3) { ran = true; if (tape.note.startsWith('Your browser waits')) tape.note = ''; } if (s === last && s !== 0) return; last = s; if (s === 0) { if (ran) { bad = 0; tape.go(1); } return; } if (s === 1) bad = 0; const on = s === 1 || s === 3; if (on !== tape.on && s !== -1 && s !== 5) { tape.on = on; told(); } }
