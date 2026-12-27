// Which preview picture belongs to which page, and what is on it. The pages ask here for an address, and the files in
// src/pages/og/ draw the pictures. The address ends in a short code made from the text on the card: WhatsApp, Facebook
// and LinkedIn keep a picture for as long as its address stays the same, so a changed card needs a changed address.
import { createHash } from 'node:crypto';
import { writeups, syncedProjects, type Writeup, type SyncedProject } from '../data/site';
import { WRITEUP_FOCUS, WRITEUP_CHAIN } from '../data/og-focus';
import { projectCard, isFork } from '../data/project-seo';
import { ROOMS } from '../data/rooms';
import type { OgCardInput } from './og-card';

// brighter difficulty accents, legible on the dark card
const TONE: Record<string, string> = {
  'Very Easy': '#7aa0b5', Easy: '#5b8fb8', Medium: '#d08a3a',
  Hard: '#e05b52', Insane: '#d64b63', Challenge: '#c2a84e',
};
const KIND: Record<string, string> = { Original: 'Tool', Fork: 'Fork', 'Field note': 'Note', Personal: 'Personal' };

const waiting = writeups.filter((w) => !WRITEUP_CHAIN[w.slug]).map((w) => w.slug);
if (waiting.length) console.warn(`[og-cards] no steps for the preview picture yet in src/data/og-focus.ts: ${waiting.join(', ')}`);

const LOOK = 2; // raise this when the drawing itself changes, not the text
const at = (path: string, card: object) => `/og/${path}.jpg?v=${createHash('sha1').update(JSON.stringify([LOOK, card])).digest('hex').slice(0, 8)}`;

export const writeupCard = (w: Writeup): OgCardInput => ({
  platform: w.platform ?? 'TryHackMe', title: w.title, tag: w.difficulty ?? '', tagColor: TONE[w.difficulty ?? ''] ?? '#8b94a3',
  chain: WRITEUP_CHAIN[w.slug] ?? [], focus: WRITEUP_FOCUS[w.slug] ?? '',
});
export const toolCard = (p: SyncedProject): OgCardInput => ({
  platform: `Open source · ${p.kind === 'Fork' && !isFork(p) ? 'Tool' : KIND[p.kind] ?? 'Project'}`, title: p.name,
  tag: p.language ? p.language.split(/[,(]/)[0].trim() : 'OSS', tagColor: '#e05b52', focus: projectCard(p),
});
const me = 'Farhan Hussain';
// a new room gets the first sentence of its own text until a line is written here
const ROOM_LINES: Record<string, string> = {
  'break-in': 'Never hacked anything? Start here.', 'backup-blues': 'You get the route, not the commands', 'ghost-in-the-shell': 'No hints. Five strikes. Four minutes.',
};
export const PAGE_CARDS: Record<string, OgCardInput> = {
  projects: { title: me, platform: 'Projects', tag: '', tagColor: '#e05b52', focus: 'Security tools I build, and open source I fix' },
  writeups: { title: me, platform: 'Writeups', tag: '', tagColor: '#e05b52', chain: ['Scan everything', 'Find the way in', 'Get to root'] },
  ai: { title: me, platform: 'AI workbench', tag: '', tagColor: '#d08a3a', focus: 'AI models for security work, on my own graphics card' },
  lab: { title: me, platform: 'The lab', tag: 'Free', tagColor: '#5b8fb8', focus: 'Hack three made-up companies in your browser' },
  ...Object.fromEntries(ROOMS.map((r) => [`lab-${r.slug}`, { title: r.name, platform: 'The lab', tag: r.level, tagColor: TONE[r.level], focus: ROOM_LINES[r.slug] ?? r.blurb.split(/(?<=[.?!])\s/)[0] }])),
};

const minimalWriteup = (w: Writeup) => ({ top: `${w.title} on ${w.platform}${w.difficulty ? `, ${w.difficulty}` : ''}`, steps: WRITEUP_CHAIN[w.slug] ?? [WRITEUP_FOCUS[w.slug] ?? w.title] });
const minimalProject = (p: SyncedProject) => ({ name: p.name, line: projectCard(p) });

export const ogWriteup = (w: Writeup) => at(`writeups/${w.slug}`, writeupCard(w));
export const ogProject = (p: SyncedProject) => at(`projects/${p.slug}`, toolCard(p));
export const ogPage = (name: string) => at(`pages/${name}`, PAGE_CARDS[name]);
export const ogMinimalWriteup = (w: Writeup) => at(`minimal/writeups/${w.slug}`, minimalWriteup(w));
export const ogMinimalProject = (p: SyncedProject) => at(`minimal/projects/${p.slug}`, minimalProject(p));

// for getStaticPaths in src/pages/og/
export const paths = {
  writeups: () => writeups.map((w) => ({ params: { slug: w.slug }, props: writeupCard(w) })),
  projects: () => syncedProjects.map((p) => ({ params: { slug: p.slug }, props: toolCard(p) })),
  pages: () => Object.entries(PAGE_CARDS).map(([slug, card]) => ({ params: { slug }, props: card })),
  minimalWriteups: () => writeups.map((w) => ({ params: { slug: w.slug }, props: minimalWriteup(w) })),
  minimalProjects: () => syncedProjects.map((p) => ({ params: { slug: p.slug }, props: minimalProject(p) })),
};
export const jpeg = (picture: Buffer) => new Response(new Uint8Array(picture), { headers: { 'Content-Type': 'image/jpeg' } });
