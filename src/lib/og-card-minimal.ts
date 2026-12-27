// The link previews of /minimal/, drawn at build time in its own look: black, white, one marker yellow.
// A writeup shows its way in as a few big steps, the last one marked. A project shows its name marked and one line below,
// the same picture as the section cards from scripts/minimal/look.py.
import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { esc, toJpeg } from './og-card';

const FONTS = ['DepartureMono-Regular', 'IBMPlexSans-Regular', 'IBMPlexSans-Bold'].map((f) => join(process.cwd(), `src/assets/og-fonts/${f}.ttf`));
const MARK = '#ffe14d', INK = '#f2f2f0', DIM = '#a0a09c';
const GLYPH = 7 / 11; // the width of every Departure Mono letter, as a part of the type size
const X = 72, ROOM = 1056;

// Departure Mono is drawn on a grid of 11, so only its multiples stay sharp
const pixelSize = (text: string, sizes: number[]) => sizes.find((s) => text.length * s * GLYPH <= ROOM) ?? sizes.at(-1)!;
const pixel = (text: string, y: number, size: number, fill: string) => `<text x="${X}" y="${y}" font-family="Departure Mono" font-size="${size}" fill="${fill}">${esc(text)}</text>`;
const band = (text: string, y: number, size: number) =>
  `<rect x="0" y="${Math.round(y - size * 0.64 - size * 0.32)}" width="${Math.min(1200, Math.round(X + text.length * size * GLYPH + 26))}" height="${Math.round(size * 1.28)}" fill="${MARK}"/>${pixel(text, y, size, '#000')}`;
const sheet = (body: string) => toJpeg(`<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#000"/>${body}</svg>`, FONTS);

export function minimalSteps(top: string, steps: string[]) {
  // the steps are in the text face: pixel letters are twice as wide and too small to read in a chat or a feed
  const last = steps.length - 1, first = last ? 240 : 400, gap = Math.min(150, (552 - first) / Math.max(1, last));
  const size = Math.min(76, Math.floor(gap / 1.6), Math.floor(ROOM / (Math.max(...steps.map((s) => s.length)) * 0.55)));
  const line = (t: string, y: number, fill: string) => `<text x="${X}" y="${y}" font-family="IBM Plex Sans" font-weight="700" font-size="${size}" fill="${fill}">${esc(t)}</text>`;
  const wide = (t: string) => new Resvg(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">${line(t, 300, '#000')}</svg>`, { font: { fontFiles: FONTS, loadSystemFonts: false } }).getBBox()?.width ?? ROOM;
  const marked = (t: string, y: number) => `<rect x="0" y="${Math.round(y - size * 1.02)}" width="${Math.round(X + wide(t) + 26)}" height="${Math.round(size * 1.4)}" fill="${MARK}"/>${line(t, y, '#000')}`;
  return sheet(pixel(top, 128, pixelSize(top, [44, 33, 22]), DIM) + steps.map((s, i) => (i === last ? marked(s, Math.round(first + i * gap)) : line(s, Math.round(first + i * gap), INK))).join(''));
}

export function minimalName(name: string, line: string) {
  const size = pixelSize(name, [198, 176, 154, 132, 110, 88, 66, 55, 44]);
  const text = Math.min(46, Math.floor(ROOM / (line.length * 0.5)));
  return sheet(pixel('Farhan Hussain', 150, 66, INK) + band(name, 400, size) + `<text x="${X}" y="548" font-family="IBM Plex Sans" font-size="${text}" fill="${INK}">${esc(line)}</text>`);
}
