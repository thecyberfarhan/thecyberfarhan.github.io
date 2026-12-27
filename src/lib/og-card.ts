// Build-time Open Graph card generator. Each writeup/project page gets its own
// 1200x630 card so link previews are distinct and READABLE at the small size
// LinkedIn shows for organic link posts. Writeups render as an attack chain: a
// kicker (name / platform / difficulty) and a vertical timeline of 3-4 big
// steps, foothold to root, the final node in the difficulty colour. Pages with
// no chain (projects, anything new) fall back to one big editorial line. No
// website URL: it reads at a glance, nothing small. The cards of /minimal/ are in og-card-minimal.ts. Rendered with
// resvg from vendored Inter, supersampled 2x and flattened to JPEG (no alpha,
// which LinkedIn rejects). Automatic for every page.
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import { join } from 'node:path';

const FONT_FILES = [
  join(process.cwd(), 'src/assets/og-fonts/Inter-Regular.ttf'),
  join(process.cwd(), 'src/assets/og-fonts/Inter-Bold.ttf'),
];

export const esc = (s: string) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const deDash = (s: string) => String(s).replace(/\s*—\s*/g, ', ').replace(/\s+,/g, ',');

// Every line of the text, none longer than `max` characters. Nothing is ever cut: long text gets smaller type instead.
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  for (const w of String(text).trim().split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${w}`.length <= max) lines[lines.length - 1] = `${last} ${w}`;
    else lines.push(w);
  }
  return lines;
}

export interface OgCardInput {
  platform: string;    // "TryHackMe", "Hack The Box", "Open source · Fork"
  title: string;       // box / tool name, shown in the kicker
  tag: string;         // difficulty or language, shown in the kicker
  tagColor: string;    // kicker accent for the tag and the final chain node
  chain?: string[];    // attack-chain steps; when 2+ present, chain layout
  focus?: string;      // one editorial line, used when there is no chain
}

// The kicker: NAME · PLATFORM · TAG, the tag in the accent colour. A long one gets smaller type, so it never runs off the card.
function kickerSvg(name: string, platform: string, tag: string, tagColor: string): string {
  // a long name leaves no room for the middle part
  const parts = [name, name.length > 24 ? '' : platform, tag].filter(Boolean).map((p) => p.toUpperCase());
  const fs = Math.min(33, Math.floor((985 / parts.join(' · ').length - 3) / 0.68));
  const sep = '<tspan fill="#5a6472">&#160;&#183;&#160;</tspan>';
  const text = parts.map((p, i) => (tag && i === parts.length - 1 ? `<tspan fill="${tagColor}">${esc(p)}</tspan>` : esc(p))).join(sep);
  return `<text x="110" y="112" font-family="Inter" font-weight="700" font-size="${fs}" letter-spacing="3" fill="#9aa4b2">${text}</text>`;
}

// Vertical attack-chain timeline. Font scales with step count, then shrinks
// further if any step would overflow the width, so every line stays on one row.
function chainSvg(steps: string[], accent: string): string {
  const n = steps.length;
  const byCount = n <= 3 ? 62 : n === 4 ? 54 : 48;
  const longest = Math.max(...steps.map((s) => s.length));
  const byWidth = Math.floor(1000 / (longest * 0.56));
  const fs = Math.max(34, Math.min(byCount, byWidth));
  const areaTop = 192, areaBottom = 558;
  const gap = (areaBottom - areaTop) / (n - 1);
  const xDot = 118, xText = 170;
  const ys = steps.map((_, i) => Math.round(areaTop + i * gap));
  const line = `<rect x="${xDot - 3}" y="${ys[0]}" width="6" height="${ys[n - 1] - ys[0]}" fill="#2b3340"/>`;
  const nodes = steps
    .map((s, i) => {
      const last = i === n - 1;
      const col = last ? accent : '#6b7482';
      const dot = `<circle cx="${xDot}" cy="${ys[i]}" r="${last ? 13 : 10}" fill="${col}"/>`;
      const txt = `<text x="${xText}" y="${ys[i] + fs * 0.34}" font-family="Inter" font-weight="700" font-size="${fs}" fill="${last ? '#ffffff' : '#eef2f7'}">${esc(s)}</text>`;
      return dot + txt;
    })
    .join('');
  return line + nodes;
}

// One big editorial line, left-aligned and vertically centred, with a short
// accent rule above it. Used for projects and any page without a chain.
function editorialSvg(focus: string, accent: string): string {
  focus = deDash(focus);
  // the biggest type that fits: three lines, or four once it gets smaller
  const fit = [76, 68, 60, 54, 48, 42].map((size) => ({ size, lines: wrap(focus, Math.floor(990 / (size * 0.55))) }));
  const { size: ff, lines } = fit.find((f) => f.lines.length <= (f.size > 60 ? 3 : 4)) ?? fit.at(-1)!;
  const lh = ff * 1.14;
  const mid = (192 + 558) / 2;
  const top = Math.round(mid - ((lines.length - 1) * lh) / 2 + ff * 0.32);
  const rule = `<rect x="112" y="${Math.round(top - ff * 0.92 - 34)}" width="72" height="8" rx="4" fill="${accent}"/>`;
  const body = lines
    .map((l, i) => `<text x="110" y="${top + i * lh}" font-family="Inter" font-weight="700" font-size="${ff}" fill="#eef2f7">${esc(l)}</text>`)
    .join('');
  return rule + body;
}

export async function ogCardImage({ platform, title, tag, tagColor, chain, focus }: OgCardInput): Promise<Buffer> {
  const name = deDash(title);
  const steps = (chain ?? []).filter((s) => s && s.trim());
  const body = steps.length >= 2 ? chainSvg(steps, tagColor) : editorialSvg(focus || name, tagColor);

  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#141b29"/><stop offset="55%" stop-color="#0f1420"/><stop offset="100%" stop-color="#0a0e16"/></linearGradient>
    <radialGradient id="warm" cx="28%" cy="16%" r="82%"><stop offset="0%" stop-color="#e5534b" stop-opacity="0.16"/><stop offset="100%" stop-color="#e5534b" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#warm)"/>
  ${kickerSvg(name, platform, tag, tagColor)}
  ${body}
</svg>`;

  return toJpeg(svg, FONT_FILES);
}

// Supersample: render at 2x, downscale with lanczos3 for crisp edges, then
// flatten to high-quality mozjpeg (no alpha).
export async function toJpeg(svg: string, fontFiles: string[]): Promise<Buffer> {
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: 2400 },
    font: { fontFiles, loadSystemFonts: false },
  })
    .render()
    .asPng();
  return sharp(png)
    .resize(1200, 630, { kernel: 'lanczos3' })
    .flatten({ background: '#0d1117' })
    .jpeg({ quality: 92, chromaSubsampling: '4:4:4', mozjpeg: true })
    .toBuffer();
}
